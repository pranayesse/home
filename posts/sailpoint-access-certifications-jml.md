# Access Certifications That Actually Remove Access: Lessons from Running SailPoint Campaigns

Access certification campaigns have a reputation problem. Reviewers get a list of 400 entitlements, click "approve all," and the compliance box gets ticked. Nothing gets safer.

I've run certification campaigns across Active Directory groups and application entitlements, and managed joiner-mover-leaver (JML) processes in SailPoint IdentityIQ and Identity Security Cloud. Here's what turns certifications into an actual security control.

---

## Why certifications matter (beyond audit)

Access accumulates. People move teams and keep old rights. Projects end and their groups stay. Service accounts outlive the people who created them. Every leftover permission is something an attacker can use after compromising that account.

Certifications are how you catch **privilege creep**, the access that JML automation missed.

---

## Campaign types and when to use them

| Type | Reviewer | Good for |
|---|---|---|
| **Manager** | Each user's manager | Broad coverage of "does my person still need this?" |
| **Entitlement owner** | Owner of the group / role / app permission | Sensitive entitlements, where managers can't judge |
| **Targeted** | Security / app owner | High-risk entitlements: admin groups, prod access, PAM Safes |
| **Event-based** | Triggered by a mover event | Review access right after someone changes role |

Manager reviews alone don't work well for technical entitlements. A manager can't tell you whether `APP-PRD-DBA-RW` is appropriate. Send those to entitlement owners.

---

## Fighting rubber-stamping

Things that helped:

- **Smaller, focused campaigns.** Privileged and high-risk entitlements in their own campaign. Fewer items means real attention.
- **Readable entitlement descriptions.** `GRP_0042_X` means nothing. Make owners write a one-line description of what each entitlement grants. SailPoint shows it to reviewers.
- **Risk scores and "last used" data** shown in the review, so reviewers can spot stale access.
- **Reviewer delegation rules** so reviews go to someone who actually knows.
- **Measuring revoke rates.** A reviewer approving 100% of 500 items in 4 minutes is a signal. Follow up.
- **Chasing to closure.** Reminders, escalation to the reviewer's manager, and a clear deadline. Unreviewed items are the real failure.

---

## Revocation: close the loop

A revoke decision isn't the end. Verify that access was actually removed:

- For connected apps, SailPoint provisions the removal. Check that it succeeded.
- For disconnected apps, a ticket goes to the app team. Track it until closed.
- Re-run aggregation and confirm the entitlement is gone.

Every audit I've seen that failed a certification control failed on revocations that were decided but never fulfilled.

---

## Joiner-mover-leaver

Certifications clean up what JML misses, so make JML miss less:

- **HR as the authoritative source.** Hire, transfer and termination events drive identity changes, not helpdesk tickets.
- **Birthright access** through roles, based on department and job code.
- **Mover handling**: remove old role access automatically (or after a short overlap) when someone changes department. This is where most privilege creep comes from.
- **Leaver**: disable accounts on the termination date, not "when someone remembers." Coordinate with Entra ID and the PAM vault.

---

## Separation of duties (SoD)

Define toxic combinations: "create vendor" + "approve payment," or "developer" + "prod deploy approver." SailPoint can:

- Detect existing violations
- Block or flag new requests that would create one
- Include violations in certifications so they get a decision

---

## Service accounts: the forgotten identities

Service accounts are often the most privileged and least governed identities. What I push for:

- **Every service account has a human owner** (and a backup owner).
- **Owners certify their service accounts** on a schedule: still needed? Still needs these rights?
- **Ownership transfers** when the owner leaves (as part of the leaver process).
- **Privileged service accounts onboarded to PAM** with rotation where the app supports it.
- **No interactive logon** for service accounts. Detect it if it happens.

---

## Metrics that matter

- Campaign completion rate (on time)
- Revoke rate by campaign and reviewer
- Time from revoke decision to actual removal
- Number of orphaned accounts (no owner, no active identity)
- SoD violations open vs closed

Done well, identity governance shrinks the blast radius of every compromised account. The work is less about the tool and more about good descriptions, clear ownership and chasing every review to the end.
