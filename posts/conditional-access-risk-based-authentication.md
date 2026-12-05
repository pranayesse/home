# Conditional Access and Risk-Based Authentication That Doesn't Lock Everyone Out

Conditional Access is the policy engine in Entra ID: *if* this user, app, device, location or risk, *then* allow, block or require something. Done well, it's the most effective identity control you have. Done badly, it locks out the CEO on a Saturday, or worse, it locks out every admin including you.

This is the baseline I build, the order I deploy it in, and the mistakes I avoid.

---

## Ground rules before any policy

1. **Two break-glass accounts.** Cloud-only, excluded from every CA policy, long random passwords (or FIDO2 keys) kept in a safe, and monitored: *any* sign-in triggers an alert.
2. **Report-only mode first.** Every new policy runs in report-only for at least a week. Check the impact in the sign-in logs and the Conditional Access insights workbook.
3. **Use the What If tool** to test specific users and scenarios before enforcing.
4. **Name policies clearly**: `CA001-AllUsers-AllApps-RequireMFA`, not "MFA policy new (2)".

---

## The baseline policy set

| # | Policy | Why |
|---|---|---|
| 1 | Block legacy authentication (all users) | Legacy protocols can't do MFA, so they're a favorite for password spray |
| 2 | Require MFA for all users, all apps | The foundation |
| 3 | Require phishing-resistant MFA (authentication strength) for admin roles | Admins are the main target |
| 4 | Require compliant or hybrid-joined device for admin portals | Admin actions only from managed devices |
| 5 | Sign-in risk medium+ → require MFA | Stop risky sign-ins in the moment |
| 6 | User risk high → require secure password change | Remediate compromised accounts |
| 7 | Block access from countries you never operate in | Cuts noise and some attacks |
| 8 | Require MFA to register security info | Stops attackers registering their own MFA after phishing a password |

Exclude the break-glass accounts from all of them. Be careful with service accounts and workload identities: user CA policies don't fit them well, so use workload identity CA policies or restrict them separately.

---

## Risk-based policies (Entra ID Protection)

Entra ID Protection calculates two kinds of risk:

- **Sign-in risk**: is *this sign-in* suspicious? Examples: anonymous IP address (Tor/VPN), atypical travel, unfamiliar sign-in properties, password spray, malicious IP.
- **User risk**: is *this account* probably compromised? Examples: leaked credentials found online, risky sign-ins that weren't remediated, threat intel matches.

Microsoft now recommends configuring risk policies **in Conditional Access** instead of the legacy ID Protection policy pages. That gives you all the CA features (report-only, exclusions, authentication strength).

My usual settings:

- **Sign-in risk: medium and high** → require MFA. Real users pass, attackers with only a password don't.
- **User risk: high** → require a secure password change (with MFA). This "self-remediates" the risk.

For self-remediation to work, users must already be registered for MFA. Push registration before turning on risk policies.

---

## Investigating risky sign-ins

In the Risky sign-ins and Risk detections reports, I look at:

- **Detection type and timing**: real-time or offline
- **IP, ASN and location**: a hosting provider ASN at 3 a.m. local time is very different from a hotel Wi-Fi
- **Was MFA satisfied?** If an anonymous-IP sign-in passed MFA, find out how. MFA fatigue or token theft?
- **What happened next**: new inbox rules, MFA method changes, OAuth app consent

Useful KQL in Sentinel:

```kql
AADUserRiskEvents
| where TimeGenerated > ago(7d)
| summarize detections=count(), types=make_set(RiskEventType) by UserPrincipalName, RiskLevel
| order by detections desc
```

---

## Common mistakes

- **Excluding too much.** Every exclusion is a gap. Review exclusion groups monthly.
- **"All cloud apps" but excluding critical ones** "temporarily".
- **Trusting named locations too much.** Office IP ranges skip MFA in many setups, so one compromised office device skips it too.
- **Forgetting guests.** External users need policies too (see cross-tenant access settings for trusting their MFA).
- **No monitoring of CA changes.** Alert on any create/update/delete of a CA policy in the audit log.

```kql
AuditLogs
| where OperationName has "conditional access policy"
| project TimeGenerated, OperationName, InitiatedBy, TargetResources
```

---

## Where to go next

- **Authentication strengths**: require phishing-resistant methods (FIDO2, Windows Hello for Business, certificate-based) for sensitive apps.
- **Token protection** to bind sign-in tokens to the device and make token theft harder.
- **Continuous access evaluation** to revoke sessions quickly when risk changes.

Conditional Access works best as a small set of clear, well-tested policies. Keep the set small, test every change, and monitor all of them.
