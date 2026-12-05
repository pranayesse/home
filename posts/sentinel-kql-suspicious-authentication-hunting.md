# Hunting Suspicious Authentication in Microsoft Sentinel with KQL

Most intrusions today start with an identity, not an exploit. A phished password, a stolen token, a sprayed account. That makes sign-in logs the best hunting ground you have, and KQL in Microsoft Sentinel is a great way to dig through them.

These are the hunts and analytics I use for suspicious authentication and anomalous account behavior. Each one starts with a hypothesis, then a query, then what to do with the results.

---

## The tables

| Table | What's in it |
|---|---|
| `SigninLogs` | Interactive Entra ID sign-ins |
| `AADNonInteractiveUserSignInLogs` | Token refreshes and background sign-ins (high volume, very useful) |
| `AADServicePrincipalSignInLogs` | App / service principal sign-ins |
| `AuditLogs` | Directory changes: MFA registration, role changes, app consent |
| `AADUserRiskEvents` | Entra ID Protection risk detections |
| `IdentityLogonEvents` | On-prem AD logons via Defender for Identity |

Useful `ResultType` codes: `0` success, `50126` invalid username or password, `50053` account locked, `50057` account disabled, `50074` strong auth required, `500121` strong auth failed.

---

## Hunt 1: Password spray

**Hypothesis:** an attacker is trying a few common passwords against many accounts from a small set of IPs.

```kql
SigninLogs
| where TimeGenerated > ago(1d)
| where ResultType == "50126"
| summarize FailedUsers = dcount(UserPrincipalName), Attempts = count(),
            SampleUsers = make_set(UserPrincipalName, 10)
          by IPAddress, bin(TimeGenerated, 1h)
| where FailedUsers > 15
| order by FailedUsers desc
```

Then check for **any success** from those IPs. A spray that succeeded once is an incident:

```kql
let sprayIPs = SigninLogs
| where TimeGenerated > ago(1d) and ResultType == "50126"
| summarize dcount(UserPrincipalName) by IPAddress
| where dcount_UserPrincipalName > 15
| project IPAddress;
SigninLogs
| where TimeGenerated > ago(1d) and ResultType == "0"
| where IPAddress in (sprayIPs)
| project TimeGenerated, UserPrincipalName, IPAddress, AppDisplayName, Location
```

---

## Hunt 2: MFA fatigue

**Hypothesis:** an attacker with a valid password is spamming MFA prompts until the user approves.

```kql
SigninLogs
| where TimeGenerated > ago(1d)
| where ResultType in ("500121", "50074")
| summarize MfaFailures = count(), IPs = make_set(IPAddress) by UserPrincipalName, bin(TimeGenerated, 30m)
| where MfaFailures >= 5
| join kind=inner (
    SigninLogs | where TimeGenerated > ago(1d) and ResultType == "0"
    | project SuccessTime = TimeGenerated, UserPrincipalName, SuccessIP = IPAddress
  ) on UserPrincipalName
| where SuccessTime between (TimeGenerated .. (TimeGenerated + 1h))
```

Many MFA failures followed by a success is worth a call to the user. Number matching makes this attack harder, but it still happens.

---

## Hunt 3: Impossible or unusual travel

Entra ID Protection does this already, but your own version lets you tune it:

```kql
SigninLogs
| where TimeGenerated > ago(7d) and ResultType == "0"
| extend Country = tostring(LocationDetails.countryOrRegion)
| summarize Countries = make_set(Country), CountryCount = dcount(Country) by UserPrincipalName, bin(TimeGenerated, 4h)
| where CountryCount > 1
```

Filter out known VPN egress points and corporate proxies first, or you'll drown in false positives.

---

## Hunt 4: First-time country for a user

```kql
let lookback = SigninLogs
| where TimeGenerated between (ago(30d) .. ago(1d)) and ResultType == "0"
| summarize KnownCountries = make_set(tostring(LocationDetails.countryOrRegion)) by UserPrincipalName;
SigninLogs
| where TimeGenerated > ago(1d) and ResultType == "0"
| extend Country = tostring(LocationDetails.countryOrRegion)
| join kind=inner lookback on UserPrincipalName
| where not(set_has_element(KnownCountries, Country))
| project TimeGenerated, UserPrincipalName, Country, IPAddress, AppDisplayName
```

---

## Hunt 5: Legacy authentication still getting through

```kql
SigninLogs
| where TimeGenerated > ago(7d)
| where ClientAppUsed in ("Exchange ActiveSync", "IMAP4", "POP3", "Authenticated SMTP", "Other clients")
| summarize count() by UserPrincipalName, ClientAppUsed, ResultType
```

If you see successes here, your "block legacy auth" Conditional Access policy has a gap.

---

## Hunt 6: Persistence after a suspicious sign-in

**Hypothesis:** after getting in, the attacker registers their own MFA method or creates an inbox rule.

```kql
let risky = AADUserRiskEvents
| where TimeGenerated > ago(3d)
| distinct UserPrincipalName;
AuditLogs
| where TimeGenerated > ago(3d)
| where OperationName in ("User registered security info", "Update user", "Consent to application")
| extend Target = tostring(TargetResources[0].userPrincipalName)
| where Target in (risky)
| project TimeGenerated, OperationName, Target, InitiatedBy
```

---

## From hunt to detection

A hunt that finds something real once should become a scheduled analytics rule:

1. **Tune the thresholds** on 30 days of data.
2. **Add entity mapping** (Account, IP) so incidents link together.
3. **Map to MITRE ATT&CK**: password spray is T1110.003, MFA fatigue is T1621, valid accounts is T1078.
4. **Write the triage steps** into the rule description.
5. **Automate enrichment** (IP reputation, user's manager, recent risk) with a playbook.

Hunting finds the unknown. Detections make sure you never have to find it by hand again.
