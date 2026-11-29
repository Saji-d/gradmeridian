"""Reviewed exact URLs. Policy changes require a new human approval."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Approval:
    target: str
    terms: str
    terms_hash: str
    adapter: str
    theme_aliases: tuple[str, ...] = ()


APPROVALS = {
    "nuffic-nl-scholarship": Approval(
        "https://www.studyinnl.org/finances/nl-scholarship",
        "https://www.studyinnl.org/copyright",
        "71cd54b37d09f8c0e7b6187754bacd8297ab73479abb3dd2bb063006ee0eb1af",
        "nuffic-call",
    ),
    "eea-ai-programmes": Approval(
        "https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/artificial-intelligence",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eea-programmes",
    ),
    "eea-cybersecurity-programmes": Approval(
        "https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/cybersecurity-data-and-cloud-computing",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eea-programmes",
    ),
    "eacea-catalogue": Approval(
        "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eacea-catalogue",
    ),
    "educanada-listing": Approval(
        "https://www.educanada.ca/scholarships-bourses/non_can/index.aspx?lang=eng",
        "https://www.educanada.ca/notices-avis.aspx?lang=eng",
        "25a1205b0b1ec9d259395a84e31cffad511cb0c5f9c8cb2d1cd92eccdd992cc4",
        "educanada-listing",
    ),
    "erasmus-plus": Approval(
        "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "erasmus-mundus",
    ),
    "eea-engineering-programmes": Approval(
        "https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/engineering-and-industrial-innovation",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eea-programmes",
    ),
    "eea-economics-programmes": Approval(
        "https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/economics-and-global-markets",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eea-programmes",
    ),
    "eea-smart-cities-programmes": Approval(
        "https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/designing-smart-and-safe-cities",
        "https://commission.europa.eu/legal-notice_en",
        "9c5ae21d7e00004d4f7ac0963194d795db1276642c0db64273ede8b48d5edbbc",
        "eea-programmes",
        ("smaccs", "norisk", "imfse"),
    ),
}
