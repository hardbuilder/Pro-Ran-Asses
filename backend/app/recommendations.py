"""Improvement knowledge base: for each item, three upgrade steps (0->1, 1->2, 2->3).

Each step is (action text, effort) where effort 1 = days, 2 = weeks, 3 = months.
`ref` points to the closest CIS Controls v8 safeguard(s).
"""

LEVELS = ["Absent", "Partial", "Implemented", "Implemented and verified"]
EFFORT = {1: "Days", 2: "Weeks", 3: "Months"}

ITEM_KB = {
    "Q1.1": ("CIS 11.4", [
        ("Copy critical data to a separate backup target that is not joined to your main domain", 1),
        ("Make backups immutable (object lock / WORM) or rotate copies offline", 2),
        ("Prove each quarter that backups cannot be altered or deleted with admin credentials", 2)]),
    "Q1.2": ("CIS 11.2", [
        ("Back up the most critical systems on a documented manual cadence", 1),
        ("Automate scheduled backups for every critical system, with failure alerts", 2),
        ("Set a recovery-point objective per system and check job reports against it monthly", 1)]),
    "Q1.3": ("CIS 11.5", [
        ("Restore one file or VM from backup to prove the data is readable", 1),
        ("Restore one full critical system in isolation and record how long it takes", 2),
        ("Run an annual full-restoration exercise against agreed recovery-time targets and fix the gaps", 3)]),
    "Q2.1": ("CIS 6.4, 6.5", [
        ("Turn on MFA for administrator accounts and email", 1),
        ("Enforce MFA on all remote access and every privileged account, with no exceptions", 2),
        ("Move admins to phishing-resistant MFA (FIDO2 / passkeys) and review bypasses quarterly", 3)]),
    "Q2.2": ("CIS 5.4", [
        ("Give IT staff separate admin accounts so daily work never runs with admin rights", 1),
        ("Remove local admin from standard users; admins sign in only from dedicated admin workstations", 2),
        ("Adopt just-in-time privileged access with session logging and a monthly review", 3)]),
    "Q2.3": ("CIS 6.1, 6.2", [
        ("Disable leavers' accounts through an HR-triggered offboarding checklist", 1),
        ("Schedule a recurring access review for critical systems with owner sign-off", 2),
        ("Automate joiner / mover / leaver changes and keep evidence of every review cycle", 3)]),
    "Q3.1": ("CIS 10.1, 10.7", [
        ("Deploy anti-malware on every server and endpoint you can reach", 1),
        ("Cover all critical servers and endpoints with centrally managed, auto-updating protection", 2),
        ("Move to behaviour-based EDR and test it with a simulated ransomware behaviour drill", 3)]),
    "Q3.2": ("CIS 13.1", [
        ("Route endpoint alerts to a shared mailbox that someone checks every day", 1),
        ("Name an owner and a response time for endpoint alerts, including out of hours", 2),
        ("Measure time-to-triage and drill the alert path every quarter", 2)]),
    "Q4.1": ("CIS 7.1, 7.5", [
        ("Inventory assets and run an authenticated vulnerability scan of internet-facing systems", 2),
        ("Scan all critical systems monthly and rank findings by exploitability and exposure", 2),
        ("Track findings to closure, treat known-exploited vulnerabilities first, and report the trend", 2)]),
    "Q4.2": ("CIS 7.3, 7.4", [
        ("Patch internet-facing systems and known-exploited vulnerabilities first", 1),
        ("Set a patch deadline for critical issues (for example 14 days) and automate deployment", 2),
        ("Report deadline compliance monthly and escalate every overdue critical patch", 2)]),
    "Q5.1": ("CIS 12.2", [
        ("Put critical servers and backups in their own VLAN behind a firewall", 2),
        ("Enforce default-deny rules between user networks and critical systems", 3),
        ("Test the separation with an internal scan or penetration test and close any leaks", 2)]),
    "Q5.2": ("CIS 4.4, 13.4", [
        ("Block SMB and RDP between workstations with host firewall rules", 1),
        ("Limit server-to-server and workstation-to-server traffic to documented, required flows", 3),
        ("Review firewall rules twice a year, remove unused paths, and verify by simulation", 2)]),
    "Q6.1": ("CIS 8.2, 8.9", [
        ("Enable audit logging on domain controllers, firewalls and critical servers", 1),
        ("Centralise logs from critical systems and network devices with 90+ days of retention", 2),
        ("Check log-source coverage monthly and alert when a source goes silent", 2)]),
    "Q6.2": ("CIS 8.11, 13.1", [
        ("Review security logs weekly for failed sign-ins and newly created admin accounts", 1),
        ("Alert on ransomware precursors (mass file changes, disabled security tools, new admins) and review daily", 2),
        ("Run 24x7 monitoring, in-house or managed, and test detection with periodic attack exercises", 3)]),
    "Q7.1": ("CIS 17.4", [
        ("Write a short ransomware playbook: who decides, who is called, how systems are isolated", 1),
        ("Expand the playbook into a full incident response plan with roles, contacts, legal / insurer / regulator steps and an offline copy", 2),
        ("Have leadership approve the incident response plan and update it after every exercise or incident", 1)]),
    "Q7.2": ("CIS 17.7", [
        ("Walk through the playbook in a one-hour tabletop with IT staff", 1),
        ("Run an annual tabletop that includes leadership and communications", 2),
        ("Run technical exercises (isolate, restore, communicate) twice a year and track fixes to closure", 3)]),
    "Q7.3": ("NIST CSF RC.RP", [
        ("List the critical business processes and the systems each one depends on", 1),
        ("Document recovery priorities, manual workarounds and maximum tolerable downtime", 2),
        ("Test the continuity plan against a ransomware scenario and update it", 3)]),
    "Q8.1": ("CIS 14.1", [
        ("Run a one-off security briefing for all staff", 1),
        ("Provide onboarding training and at least annual refreshers for everyone", 1),
        ("Make training role-based, track completion, and refresh content as threats change", 2)]),
    "Q8.2": ("CIS 14.2, 14.6", [
        ("Give staff one obvious way to report a suspicious email", 1),
        ("Cover ransomware delivery (phishing, malicious attachments, fake updates) in training", 1),
        ("Run phishing simulations, measure report rates, and coach repeat clickers", 2)]),
}

DIM_WHY = {
    "backup": "Backups decide whether you can recover without paying. Attackers routinely hunt for and destroy backups first, so isolation and tested restores matter more than backup frequency.",
    "iam": "Stolen or over-privileged credentials are the most common route from a single compromised laptop to domain-wide encryption.",
    "endpoint": "Endpoint protection is the last automated barrier before encryption starts; it only helps if alerts are watched and acted on.",
    "patch": "Unpatched, internet-facing systems are a primary entry point. Speed of patching known-exploited flaws is the control that counts.",
    "network": "Segmentation limits how far an intruder can spread, turning an organisation-wide outage into a contained incident.",
    "monitoring": "Ransomware operators typically spend days inside a network before encrypting. Logs and monitoring are the window to catch them.",
    "irbc": "A rehearsed plan removes hours of confusion at the worst moment and decides how fast operations resume.",
    "awareness": "Phishing remains a leading delivery method; trained staff are both a filter and an early-warning system.",
}

# Prevent / Contain & detect / Recover grouping of the 8 dimensions
STAGES = [
    ("Prevent", "Stop the attacker getting in", ["awareness", "patch", "iam", "endpoint"]),
    ("Detect & contain", "Spot and limit the spread", ["monitoring", "network"]),
    ("Recover", "Restore operations without paying", ["backup", "irbc"]),
]
