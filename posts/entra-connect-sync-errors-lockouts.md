# Entra Connect Sync Errors and Lockout Spikes: Root-Causing Hybrid Identity Problems

Hybrid identity means two directories that are supposed to agree: on-prem Active Directory and Entra ID, kept in sync by Entra Connect. When they don't agree, users feel it first. Someone can't sign in to Teams, a new hire has no mailbox, or the service desk gets a wave of "my account keeps locking."

These are the patterns I've learned to recognize, and how to trace them to the root cause instead of fixing one ticket at a time.

---

## How the sync actually works

- Entra Connect runs a **delta sync every 30 minutes** by default.
- Objects are matched by a **source anchor**. On modern installs that's `ms-DS-ConsistencyGuid`, populated from `objectGUID`.
- If no anchor match exists, Entra tries a **soft match** on `userPrincipalName` or primary SMTP address.
- Errors show up in the **Synchronization Service Manager**, in Entra Connect Health, and in the sync errors report in the Entra admin center.

Useful commands on the sync server:

```powershell
Get-ADSyncScheduler                          # schedule, staging mode, next run
Start-ADSyncSyncCycle -PolicyType Delta      # force a delta sync
Get-ADSyncConnectorRunStatus                 # is a run in progress?
```

---

## The sync errors I see most

| Error | What it means | Usual fix |
|---|---|---|
| **AttributeValueMustBeUnique** | Two objects share a `proxyAddresses` or UPN value | Find the duplicate on-prem (often a disabled leaver or contact) and clean it |
| **InvalidSoftMatch** | A soft match target is already linked to another object | Check for a cloud-only account created with the same UPN; decide which wins |
| **ObjectTypeMismatch** | Soft match found a different object type (user vs contact/group) | Fix or remove the conflicting object |
| **LargeObject** | Too many values (e.g. proxyAddresses, userCertificate) | Clean up the attribute |
| **DataValidationFailed** | Invalid characters or formats | Run IdFix and correct |

Run **IdFix** before onboarding new OUs. It finds most of these before they become errors.

Finding a duplicate proxy address on-prem:

```powershell
Get-ADObject -LDAPFilter "(proxyAddresses=smtp:jane.doe@contoso.com)" -Properties proxyAddresses
```

---

## Things that cause mass problems

### The export deletion threshold
By default, Entra Connect refuses to export more than **500 deletions** in one run. If someone moves an OU out of sync scope, you'll hit the threshold, and that's a good thing. Don't just disable the threshold to "unblock" sync. Find out why 500 objects are about to be deleted first.

### Staging server drift
A staging server should have identical configuration to the active one. If they drift and you fail over, you can get unexpected changes. Compare configurations before switching.

### Filtering changes
Changing OU filtering or attribute-based filtering triggers a full sync and can remove objects from scope. Change it with a plan and a preview.

---

## Account lockout spikes

Lockouts are a hybrid problem because the lockout can come from either side:

- **On-prem AD lockout** (Event **4740** on the PDC emulator) applies to everything that authenticates against AD.
- **Entra Smart Lockout** blocks cloud sign-ins from unfamiliar locations after repeated failures, but it's designed to not lock out the real user from familiar locations.
- With **pass-through authentication (PTA)**, cloud sign-ins validate against on-prem AD, so bad cloud attempts can count toward on-prem lockouts. With **password hash sync (PHS)**, cloud failures don't affect the AD lockout counter.

### Tracing a lockout

1. On the PDC emulator, find 4740 for the account. The **Caller Computer Name** field shows where it came from.
2. On that computer, look for 4625 failures to see which process or service.
3. Usual suspects:
   - A phone with an old password in its mail profile
   - A mapped drive or scheduled task with saved credentials
   - A service running as the user's account (please don't)
   - A password spray, if many accounts lock at the same time

```spl
index=wineventlog EventCode=4740
| stats count values(Caller_Computer_Name) as callers by Target_Account_Name
| sort -count
```

If dozens of accounts lock out within minutes from the same caller or from external IPs, treat it as an attack, not a helpdesk problem.

### Reducing noise
- Sign-in logs in Entra show the failure reason (`50126` invalid credentials, `50053` locked). Correlate them with on-prem 4740s.
- Consider moving from PTA to PHS (with PTA or federation as backup if you need it). Leaked credential detection in Entra ID Protection also needs PHS.

---

## Health monitoring

- Turn on **Entra Connect Health** alerts and route them to someone who will act.
- Alert when the last successful sync is older than 2 hours.
- Watch for the sync account (the `MSOL_` / `Sync_` account) signing in anywhere unexpected. It has powerful permissions in both directories and is a known attack target.

Hybrid identity problems feel random until you look at both directories together. Most of the "random" is a duplicate attribute or one stale password on a phone.
