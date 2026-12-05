# Enforcing LDAP Signing and Channel Binding Without Breaking Everything

Unsigned LDAP is one of those settings that stays insecure for years because "something might break." The risk is real, though: unsigned simple binds send passwords in clear text, and unsigned SASL binds can be relayed. NTLM relay to LDAP is a classic path from a regular user to domain admin.

The fix is two settings. The hard part is finding everything that will break first. Here's the rollout I use.

---

## What the two controls do

- **LDAP signing** makes sure LDAP traffic over port 389 is integrity-protected, so it can't be tampered with or relayed. It's enforced with the GPO **Domain controller: LDAP server signing requirements = Require signing**.
- **LDAP channel binding** ties an LDAPS (636) session to the TLS channel it runs on, which stops relays over LDAPS. It's controlled by **Domain controller: LDAP server channel binding token requirements** (registry `LdapEnforceChannelBinding`: 0 = never, 1 = when supported, 2 = always).

Newer Windows Server releases default to requiring signing. Most real environments still have older DCs, appliances and apps that haven't caught up.

---

## Phase 1: Find the unsigned clients

DCs already log a daily summary, **Event ID 2887**, in the Directory Service log, showing how many unsigned and clear-text binds happened in the last 24 hours. That tells you whether you have a problem.

To find *who*, turn on diagnostic logging on each DC:

```powershell
reg add "HKLM\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics" /v "16 LDAP Interface Events" /t REG_DWORD /d 2 /f
```

Now every unsigned bind logs **Event ID 2889** with the client IP and the account used. Forward these to your SIEM and summarize:

```spl
index=wineventlog source="WinEventLog:Directory Service" EventCode=2889
| rex field=Message "Client IP address:\s+(?<client_ip>[\d\.]+):\d+"
| rex field=Message "Identity the client attempted to authenticate as:\s+(?<bind_account>\S+)"
| stats count dc(host) as dcs by client_ip, bind_account
| sort -count
```

For channel binding, set `LdapEnforceChannelBinding` to **1** first and watch **Event ID 3039**, which logs clients that would fail under full enforcement.

---

## Phase 2: Fix the offenders

What I usually find:

| Offender | Fix |
|---|---|
| Printers / scanners doing LDAP lookups | Switch to LDAPS or replace the scan-to-email lookup |
| Linux / Java apps using simple bind on 389 | Move to LDAPS (636) or StartTLS |
| Old network appliances (VPNs, firewalls, NAC) | Firmware update, LDAPS, or RADIUS instead |
| Custom scripts with `DirectoryEntry` and no secure flags | Add `AuthenticationTypes.Sealing | Signing` |
| Monitoring tools using a service account | Update the connector settings |

Keep a tracker: client IP, owner, app, fix, date. Most 2889 volume usually comes from a handful of sources, so the first few fixes clear most of it.

---

## Phase 3: Enforce in rings

1. **Pilot DC**: set *Require signing* on one DC in a low-traffic site and watch for 2889s and helpdesk tickets for a week.
2. **One site at a time**: roll the GPO by OU or site.
3. **Channel binding**: move from 1 to 2 once 3039 events are gone.
4. **Clients**: also set **Network security: LDAP client signing requirements = Require signing** on members, so Windows clients won't fall back.

Have a rollback plan ready: a separate GPO you can unlink, plus the registry values written down.

---

## Phase 4: Keep it enforced

Settings drift. Add detection:

- Alert if `LDAPServerIntegrity` on any DC changes from 2.
- Alert on any new 2889 / 3039 after enforcement. That's either a new unsupported system or an attacker trying a downgrade.
- Include LDAP signing in your AD security assessments (Purple Knight and PingCastle both flag it).

---

## Why this matters for detection people

Relay attacks like the ones automated by `ntlmrelayx` rely on LDAP accepting unsigned binds. Turning on signing and channel binding removes a whole technique from the attacker's playbook. Preventing it is better than detecting it every time.

Unsigned LDAP lingers because nobody owns finding the clients. Turn on 2889 logging today. Your SIEM will give you the list.
