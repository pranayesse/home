# Assessing Active Directory Security with Purple Knight (and What to Fix First)

Every Active Directory older than a few years has accumulated risky settings: an account with unconstrained delegation from a 2014 project, a GPO anyone can edit, a `krbtgt` password nobody has changed since the domain was built. You can't fix what you haven't found, and AD is too big to review by hand.

Purple Knight (a free assessment tool from Semperis) scans AD, Entra ID and Okta for these "indicators of exposure" and gives you a scored report. I use it alongside PingCastle and BloodHound. Here's how I run an assessment and, more importantly, how I decide what to fix first.

---

## Running the scan

- Run it from a domain-joined machine as a **regular domain user**. Most checks only need read access, which is also the point: anything a normal user can read, an attacker with a normal user's account can read too.
- Pick the environments (AD forest, Entra tenant) and let it run. Large forests take a while.
- You get an HTML report with an overall score, scores per category, and every failed indicator with remediation guidance.

**Treat the report as sensitive.** It's a map of your weaknesses.

---

## Categories it covers

- Account security
- AD delegation
- AD infrastructure security
- Group Policy security
- Kerberos security
- Entra ID (Azure AD) security (if you include the tenant)

---

## The findings I prioritize

Scores are useful for trends, but I prioritize by **how directly a finding leads to domain compromise**.

### Fix immediately (direct paths to tier 0)

| Finding | Why it's critical |
|---|---|
| **Unconstrained delegation** on non-DC computers | Any user/admin authenticating there leaves a TGT that can be stolen |
| **Privileged accounts with SPNs** (Kerberoastable admins) | Crack the service ticket offline → domain admin |
| **Accounts without Kerberos pre-auth** (AS-REP roastable) | Same idea, no authentication needed to request |
| **Non-admins with dangerous rights** on the domain object, AdminSDHolder or DC OU | Direct privilege escalation |
| **Users who can edit GPOs linked to DCs or tier 0 OUs** | Code execution on DCs |
| **DCSync rights** granted to non-DC accounts (other than documented sync accounts) | Dump every password hash |
| **Vulnerable certificate templates** (ESC-style) | Request a cert as a domain admin |

### Fix soon (make attacks easier)

- `krbtgt` password not changed in years (rotate it twice, with replication time between)
- Weak domain password policy, or no fine-grained policy for admins
- LDAP signing / channel binding not enforced
- NTLMv1 allowed, SMB signing not required
- Print Spooler running on DCs (coercion attacks)
- Old operating systems still joined to the domain

### Hygiene (reduce noise and attack surface)

- Stale computer and user accounts
- Privileged accounts that aren't marked "sensitive and cannot be delegated"
- Admins not in the Protected Users group
- Too many members in built-in privileged groups (Account Operators, Backup Operators, etc.)

---

## Turning the report into a plan

1. **Export failed indicators** into a tracker: finding, affected objects, owner, risk, fix, target date.
2. **Group by owner**: many findings belong to app teams (service accounts with SPNs, delegation on their servers).
3. **Fix tier 0 paths first**, even if the change is uncomfortable.
4. **Document accepted risks** with an expiry date, not "forever."
5. **Rescan monthly** and track the score. New findings often mean a new project created something risky. That's a process gap, not just a technical one.

---

## Complementary tools

| Tool | Strength |
|---|---|
| **Purple Knight** | Broad indicator-based assessment of AD, Entra and Okta, clear remediation guidance |
| **PingCastle** | AD risk scoring and health check, good for trend tracking |
| **BloodHound** | Graph of *attack paths*: shows how a normal user can chain permissions to domain admin |

Indicator tools tell you *what's* misconfigured. BloodHound shows *how* those misconfigurations connect. Use both: fix the findings that sit on the shortest paths to Domain Admins first.

---

## Detection follow-through

For anything you can't fix immediately, add a detection:

- Kerberoastable privileged account → alert on RC4 service ticket requests for it (Event 4769)
- Unconstrained delegation host you can't remove yet → alert on admin logons to it
- GPO edit rights you're still cleaning up → alert on GPO changes (Event 5136 on GPO objects)

Assessment, remediation and detection work as a loop. Scan, fix the shortest paths, detect what's left, and scan again.
