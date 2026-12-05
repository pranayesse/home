# Tuning Microsoft Defender for Identity So It Catches Attacks, Not Scanners

Microsoft Defender for Identity (MDI) watches your domain controllers and alerts on attacks against Active Directory: reconnaissance, credential theft, lateral movement, domain dominance. Out of the box it's good. After tuning, it's one of the best detection sources you have for on-prem identity attacks.

Here's how I deploy and tune it.

---

## Deployment basics

Install sensors on **every**:

- Domain controller (including read-only DCs)
- AD FS server
- AD CS (certificate authority) server
- Entra Connect server

These are all tier 0, and attacks against them are exactly what MDI looks for. A DC without a sensor is a blind spot attackers can route around.

Other prerequisites:

- A **Directory Service Account** (use a gMSA) for MDI's LDAP queries
- **Advanced audit policy** configured on DCs so the right Windows events exist (MDI checks this and reports health issues)
- Network access from sensors to the MDI cloud service

Check the **Health issues** page after deployment and fix everything on it. Missing audit settings silently disable detections.

---

## What MDI detects (the highlights)

| Stage | Examples |
|---|---|
| Reconnaissance | Account enumeration, LDAP recon, network mapping (DNS), user and group membership recon (SAMR) |
| Credential access | Suspected brute force, password spray, **Kerberoasting**, AS-REP roasting, honeytoken activity |
| Lateral movement | Pass-the-hash, pass-the-ticket, overpass-the-hash, remote code execution attempts |
| Domain dominance | **DCSync**, DCShadow, Golden Ticket, suspicious additions to sensitive groups, skeleton key |

---

## Tuning: where the noise comes from

Most false positives come from a few legitimate sources:

- **Vulnerability scanners** and asset discovery tools (they look exactly like recon)
- **Monitoring and IT management tools** querying AD constantly
- **Identity governance connectors** (SailPoint, etc.) reading groups and users at scale
- **Admin jump servers** that legitimately do remote execution
- **Entra Connect** doing what looks like replication

The fix is **exclusions per detection**, scoped as narrowly as possible:

- Exclude the scanner's IP or host from *reconnaissance* detections only, not from everything.
- Exclude the Entra Connect server from DCSync alerts (it legitimately replicates password hashes when PHS is on), but alert on DCSync from **anything else**.
- Document every exclusion: who asked, why, review date.

A broad exclusion is a hiding place. Attackers love running tools from the vulnerability scanner host.

---

## Honeytokens

MDI supports tagging accounts as **honeytokens**: accounts that should never be used. Any authentication attempt with them triggers a high-confidence alert.

Good honeytokens:

- An account named like a juicy admin (`svc-backup-admin`) with no real use
- An account with an SPN set, so it shows up in Kerberoasting enumeration
- Old "admin" accounts left in place deliberately

Cheap, almost no false positives, and great at catching recon and lateral movement.

---

## Sensitive accounts and groups

MDI treats some groups as sensitive by default (Domain Admins, Enterprise Admins, etc.). Add your own:

- Groups that grant admin on tier 0 servers
- PAM administrator groups
- Groups that control Entra Connect or AD CS

Then changes to these groups and lateral movement paths to these accounts get extra attention.

---

## Hunting with MDI data

MDI data lands in Defender XDR advanced hunting tables (`IdentityLogonEvents`, `IdentityDirectoryEvents`, `IdentityQueryEvents`). Example: on-prem password spray, many accounts failing from one source device:

```kql
IdentityLogonEvents
| where Timestamp > ago(1d)
| where ActionType == "LogonFailed"
| summarize FailedAccounts = dcount(AccountName), Attempts = count(),
            Reasons = make_set(FailureReason, 5) by DeviceName, IPAddress, bin(Timestamp, 1h)
| where FailedAccounts > 15
| order by FailedAccounts desc
```

And recent changes to sensitive groups:

```kql
IdentityDirectoryEvents
| where Timestamp > ago(7d)
| where ActionType == "Group Membership changed"
| extend Group = tostring(AdditionalFields["TO.GROUP"])
| where Group in~ ("Domain Admins", "Enterprise Admins", "Schema Admins", "Administrators")
| project Timestamp, AccountName, Group, AccountDisplayName, ReportId
```

---

## Defender for Cloud Apps alongside

Defender for Cloud Apps covers the cloud side: risky OAuth apps, impossible travel across SaaS apps, mass downloads, suspicious inbox rules. MDI + Defender for Cloud Apps + Entra ID Protection together give you identity visibility from on-prem AD through to SaaS. Correlate them in Defender XDR incidents rather than treating each as a separate queue.

---

## Checklist

- [ ] Sensors on all DCs, AD FS, AD CS and Entra Connect servers
- [ ] Health issues page clean
- [ ] Narrow, documented exclusions per detection
- [ ] Honeytoken accounts configured
- [ ] Custom sensitive groups tagged
- [ ] Alerts routed into the SIEM / XDR incident queue with triage steps

MDI is only as good as its coverage and tuning. Finish both, and AD attacks get much harder to do quietly.
