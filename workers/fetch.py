"""Bounded HTTPS fetch for an approved registry entry. Dry run by default."""

import http.client
import ipaddress
import re
import socket
import ssl
import time
from urllib.parse import urljoin

from workers.registry import https_url

AGENT = "GradMeridian"
MAX_BYTES = 512 * 1024
MAX_REDIRECTS = 3
REDIRECTS = {301, 302, 303, 307, 308}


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
        or getattr(ip, "ipv4_mapped", None) or getattr(ip, "sixtofour", None)
        or ip in ipaddress.ip_network("64:ff9b::/96")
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


def _request(url, accepted_types, deadline):
    address = _resolve(url.hostname)
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError("Fetch deadline exceeded")
    path = url.path or "/"
    if url.query:
        path += "?" + url.query
    with _PinnedHTTPS(url.hostname, address, min(5, remaining)) as connection:
        connection.request("GET", path, headers={"User-Agent": AGENT, "Accept-Encoding": "identity"})
        with connection.getresponse() as response:
            if response.status in REDIRECTS and response.getheader("Location"):
                return response.getheader("Location"), None
            if response.status != 200:
                raise ValueError(f"Source returned HTTP {response.status}")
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
                    return None, bytes(body)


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
        elif key in {"allow", "disallow"} and agents:
            rules.append((key, value))
    groups.append((agents, rules))
    selected = [rules for agents, rules in groups if AGENT.lower() in agents]
    if not selected:
        selected = [rules for agents, rules in groups if "*" in agents]
    target = (url.path or "/") + ("?" + url.query if url.query else "")
    target = re.sub(r"%([a-fA-F0-9]{2})", _normalize_escape, target)
    matches = []
    for rules in selected:
        for key, pattern in rules:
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


def fetch(source, target=None, *, dry_run=True):
    base = https_url(source.base_url)
    url = _scope(target or source.base_url, base)
    if dry_run:
        return None
    if source.permission != "allowed" or source.extraction != "html":
        raise ValueError("Source has no reviewed permission for HTML fetching")
    deadline = time.monotonic() + 20
    robots = _scope(f"https://{base.hostname}/robots.txt", base, robots=True)
    redirect, rules = _request(robots, {"text/plain"}, deadline)
    if redirect:
        raise ValueError("Redirected robots.txt requires manual review")
    for hop in range(MAX_REDIRECTS + 1):
        if not _can_fetch(rules, url):
            raise ValueError("robots.txt disallows target")
        redirect, body = _request(url, {"text/html", "application/xhtml+xml"}, deadline)
        if not redirect:
            return body
        if hop == MAX_REDIRECTS:
            raise ValueError("Too many redirects")
        url = _scope(urljoin(url.geturl(), redirect), base)
