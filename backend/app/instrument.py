"""19-item ransomware-readiness instrument (paper Tables 1 and 2)."""
from __future__ import annotations

import numpy as np

# Table 1: dimension, framework mapping, single-rater AHP weight W_j (CR = 0.0106)
DIMENSIONS = [
    {"id": "backup", "name": "Backup and Recovery", "mapping": "CIS 11; NIST Recover", "weight": 0.217},
    {"id": "iam", "name": "Identity and Access Mgmt.", "mapping": "CIS 6; NIST Protect", "weight": 0.180},
    {"id": "endpoint", "name": "Endpoint Security", "mapping": "CIS 10", "weight": 0.157},
    {"id": "patch", "name": "Patch/Vulnerability Mgmt.", "mapping": "CIS 7", "weight": 0.117},
    {"id": "network", "name": "Network Segmentation", "mapping": "CIS 12-13", "weight": 0.081},
    {"id": "monitoring", "name": "Security Monitoring", "mapping": "CIS 8/13; NIST Detect", "weight": 0.070},
    {"id": "irbc", "name": "Incident Response and BC", "mapping": "NIST Respond/Recover", "weight": 0.138},
    {"id": "awareness", "name": "Security Awareness", "mapping": "CIS 14", "weight": 0.040},
]

# Table 2: question text, grouped by dimension (order matches DIMENSIONS)
QUESTIONS = [
    ("Q1.1", "Are offline or immutable backups maintained for critical systems?"),
    ("Q1.2", "Are critical data and systems backed up on a set schedule?"),
    ("Q1.3", "Has full restoration from backup been tested in the past 12 months?"),
    ("Q2.1", "Is MFA enforced for remote access and privileged accounts?"),
    ("Q2.2", "Are privileged accounts isolated from normal user accounts?"),
    ("Q2.3", "Are access rights reviewed regularly and revoked when no longer needed?"),
    ("Q3.1", "Is endpoint protection deployed on critical servers and endpoints?"),
    ("Q3.2", "Are endpoint security alerts monitored and acted upon?"),
    ("Q4.1", "Are critical vulnerabilities identified and prioritized?"),
    ("Q4.2", "Are critical patches applied within a strict timeframe?"),
    ("Q5.1", "Are critical systems separated from general user networks?"),
    ("Q5.2", "Are unnecessary network connections and lateral movement paths restricted?"),
    ("Q6.1", "Are security logs collected from critical systems and network devices?"),
    ("Q6.2", "Are security events monitored continuously or on a regular schedule?"),
    ("Q7.1", "Do you maintain a documented, ransomware-specific incident response plan?"),
    ("Q7.2", "Are incident response procedures regularly tested or exercised?"),
    ("Q7.3", "Do you have a business continuity or recovery plan for critical operations?"),
    ("Q8.1", "Do employees receive regular security awareness training?"),
    ("Q8.2", "Are employees trained to spot phishing and other common ransomware delivery methods?"),
]

SCALE = {0: "Absent", 1: "Partial", 2: "Implemented", 3: "Implemented and tested/verified"}

N_DIMS = len(DIMENSIONS)
N_ITEMS = len(QUESTIONS)
ITEM_DIM = np.array([int(qid[1]) - 1 for qid, _ in QUESTIONS])  # dimension index per item
ITEMS_PER_DIM = np.bincount(ITEM_DIM, minlength=N_DIMS)
PAPER_WEIGHTS = np.array([d["weight"] for d in DIMENSIONS])


def instrument_payload() -> dict:
    dims = []
    for j, d in enumerate(DIMENSIONS):
        dims.append({
            **d,
            "items": [
                {"id": QUESTIONS[i][0], "text": QUESTIONS[i][1]}
                for i in range(N_ITEMS) if ITEM_DIM[i] == j
            ],
        })
    return {"dimensions": dims, "scale": SCALE, "n_items": N_ITEMS}
