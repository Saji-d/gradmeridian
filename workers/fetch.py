"""Pinned transport and robots parsing for the isolated fetch process."""

import http.client
from contextlib import closing
import ipaddress
import re
import socket
import ssl
import time
from dataclasses import dataclass
from hashlib import sha256
from email.utils import parsedate_to_datetime

from workers.registry import https_url

AGENT = "GradMeridian"
MAX_BYTES = 512 * 1024
IPV6_GLOBAL_UNICAST = ipaddress.ip_network("2000::/3")
# Block special-purpose ranges consistently on older Python versions.
SPECIAL_RANGES = tuple(map(ipaddress.ip_network, (
    "192.0.0.0/24", "192.88.99.0/24", "2001::/23", "2002::/16", "3fff::/20",
)))


def _scope(value, base, *, robots=False):
    url = https_url(value)
    path = url.path or "/"
    root = base.path.rstrip("/")
    if (url.hostname != base.hostname
            or not re.fullmatch(r"[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?", url.hostname)
            or "." not in url.hostname
            or "%" in path or "//" in path or set(path.split("/")) & {".", ".."}):
        raise ValueError("URL outside approved source scope")
    if robots:
        if path != "/robots.txt" or url.query:
            raise ValueError("Invalid robots.txt destination")
    elif root and path != root and not path.startswith(root + "/"):
        raise ValueError("URL outside approved source path")
    return url


def _resolve(host):
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError("IP literals are forbidden")
    addresses = [ipaddress.ip_address(row[4][0])
                 for row in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)]
    if not addresses or any(
        not ip.is_global or ip.is_multicast or ip.is_reserved
        or (ip.version == 6 and ip not in IPV6_GLOBAL_UNICAST)
        or any(ip in network for network in SPECIAL_RANGES)
        for ip in addresses
    ):
        raise ValueError("Source DNS returned a prohibited address")
    return str(addresses[0])


class _PinnedHTTPS(http.client.HTTPSConnection):
    def __init__(self, host, address, timeout):
        super().__init__(host, port=443, timeout=timeout, context=ssl.create_default_context())
        self.address = address

    def connect(self):
        raw = socket.create_connection((self.address, 443), timeout=self.timeout)
        try:
            self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
        except BaseException:
            raw.close()
            raise


@dataclass
class Response:
    status: int
    body: bytes = b""
    etag: str | None = None
    modified: str | None = None
    retry_seconds: int = 0


def _request(url, accepted_types, deadline, validators=None):
    address = _resolve(url.hostname)
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError("Fetch deadline exceeded")
    path = url.path or "/"
    if url.query:
        path += "?" + url.query
    with closing(_PinnedHTTPS(url.hostname, address, min(5, remaining))) as connection:
        headers = {"User-Agent": AGENT, "Accept-Encoding": "identity"}
        for name, value in (validators or {}).items():
            if name in {"If-None-Match", "If-Modified-Since"} and _safe_validator(value):
                headers[name] = value
        connection.request("GET", path, headers=headers)
        with connection.getresponse() as response:
            result = Response(response.status, retry_seconds=_retry_seconds(response.getheader("Retry-After")))
            if response.status != 200:
                return result
            result.etag = _safe_validator(response.getheader("ETag"))
            result.modified = _safe_validator(response.getheader("Last-Modified"))
            if (response.headers.get_content_type() not in accepted_types
                    or response.getheader("Content-Encoding", "identity").lower() != "identity"):
                raise ValueError("Unexpected content type or encoding")
            if response.length is not None and response.length > MAX_BYTES:
                raise ValueError("Response exceeds byte limit")
            body = bytearray()
            while True:
                if time.monotonic() >= deadline:
                    raise TimeoutError("Fetch deadline exceeded")
                chunk = response.read1(min(16384, MAX_BYTES + 1 - len(body)))
                body.extend(chunk)
                if len(body) > MAX_BYTES:
                    raise ValueError("Response exceeds byte limit")
                if not chunk:
                    result.body = bytes(body)
                    return result


def _can_fetch(body, url):
    # Honor the longest applicable path rule, preferring Allow on a tie.
    groups = []
    agents, rules = [], []
    for line in body.decode("utf-8-sig").splitlines():
        key, separator, value = line.partition("#")[0].partition(":")
        key, value = key.strip().lower(), value.strip()
        if not separator:
            continue
        if key == "user-agent":
            if rules:
                groups.append((agents, rules))
                agents, rules = [], []
            agents.append(value.lower())
        elif key in {"allow", "disallow", "crawl-delay"} and agents:
            rules.append((key, value))
    groups.append((agents, rules))
    selected = [rules for agents, rules in groups if AGENT.lower() in agents]
    if not selected:
        selected = [rules for agents, rules in groups if "*" in agents]
    if not any(agent for agents, _ in groups for agent in agents):
        raise ValueError("Unrecognized robots policy")
    target = (url.path or "/") + ("?" + url.query if url.query else "")
    target = re.sub(r"%([a-fA-F0-9]{2})", _normalize_escape, target)
    matches = []
    for rules in selected:
        for key, pattern in rules:
            if key == "crawl-delay":
                if not re.fullmatch(r"(?:0(?:\.[0-9]+)?|1(?:\.0+)?)", pattern):
                    raise ValueError("Crawl delay exceeds worker pacing")
                continue
            if not pattern:
                continue
            pattern = re.sub(r"%([a-fA-F0-9]{2})", _normalize_escape, pattern)
            end = pattern.endswith("$")
            path = pattern.removesuffix("$")
            # Search wildcards in order without a backtracking regular expression.
            if not target.startswith(path.split("*", 1)[0]):
                continue
            parts = path.split("*")
            if len(parts) == 1:
                matched = not end or target == path
            else:
                tail = target[len(parts[0]):]
                last = parts[-1]
                matched = not end or tail.endswith(last)
                if end and last:
                    tail = tail[:-len(last)]
                for part in parts[1:-1] if end else parts[1:]:
                    index = tail.find(part)
                    if index < 0:
                        matched = False
                        break
                    tail = tail[index + len(part):]
            if matched:
                matches.append((len(path.encode("utf-8")), key == "allow"))
    return max(matches, default=(0, True))[1]


def _normalize_escape(match):
    char = chr(int(match[1], 16))
    return char if re.fullmatch(r"[A-Za-z0-9._~-]", char) else "%" + match[1].upper()


def _retry_seconds(value):
    if value is None:
        return 0
    if re.fullmatch(r"[0-9]{1,10}", value):
        return max(1, int(value))
    try:
        return max(1, int(parsedate_to_datetime(value).timestamp() - time.time()))
    except (ValueError, TypeError, OSError, OverflowError):
        return 7 * 86400


def _safe_validator(value):
    if isinstance(value, str) and 0 < len(value) <= 256 and all(32 <= ord(c) < 127 for c in value):
        return value
    return None


def digest(body):
    return sha256(body).hexdigest()


def plan(source):
    return _scope(source.base_url, https_url(source.base_url))
