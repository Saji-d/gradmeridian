"""Reviewed exact URLs. Policy changes require a new human approval."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Approval:
    target: str
    terms: str
    terms_hash: str
    adapter: str


APPROVALS = {
    "erasmus-plus": Approval(
        "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters",
        "https://commission.europa.eu/legal-notice_en",
        "2effb58ab6c162827771cade618a885f1031ed7a548c88c92749602f8d4e1119",
        "erasmus-mundus",
    ),
}
