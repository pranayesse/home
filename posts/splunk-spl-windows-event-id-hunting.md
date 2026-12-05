# The Windows Event IDs Every Identity Threat Hunter Should Know (with SPL)

Windows Security events are still the backbone of on-prem identity hunting. Fancy tools build on them, but when something weird is happening in AD, I usually end up in Splunk looking at raw event codes.

This is my reference list of event IDs that matter for identity attacks, each with an SPL query and what to look for.

> Field names below follow the Splunk Add-on for Windows. Adjust them for your environment.

---

## Logons: 4624 and 4625

**4624** = successful logon. The **Logon Type** tells you how:

| Type | Meaning |
|---|---|
| 2 | Interactive (at the keyboard) |
| 3 | Network (SMB, most remote access) |
| 4 / 5 | Batch / service |
| 7 | Unlock |
| 9 | NewCredentials (`runas /netonly`, pass-the-hash tools use this) |
| 10 | RemoteInteractive (RDP) |

**Privileged accounts logging on interactively to workstations** is a classic finding:

```spl
index=wineventlog EventCode=4624 Logon_Type IN (2,10)
    [| inputlookup privileged_accounts.csv | fields Account_Name]
| search NOT host IN (pam-*, jump-*)
| stats count values(host) as hosts by Account_Name, Source_Network_Address
```

**4625** = failed logon. The `Sub_Status` code tells you why: `0xC000006A` wrong password, `0xC0000064` user doesn't exist, `0xC0000234` account locked, `0xC0000072` account disabled.

Many `0xC0000064` (no such user) from one source looks like username enumeration or a spray with a bad user list.

---

## Account lockouts: 4740

```spl
index=wineventlog EventCode=4740
| bin _time span=15m
| stats dc(Target_Account_Name) as locked values(Caller_Computer_Name) as callers by _time
| where locked > 10
```

Ten or more lockouts in 15 minutes is a spray or a broken service. Either way, look.

---

## Kerberos: 4768, 4769, 4771

- **4768**: TGT requested (logon). `Pre_Authentication_Type=0` means no preauth, which signals **AS-REP roasting** if the account has "don't require preauth" set.
- **4769**: service ticket requested. `Ticket_Encryption_Type=0x17` (RC4) for service accounts in a modern domain is a strong **Kerberoasting** signal.
- **4771**: Kerberos preauth failed. Kerberos-based password spray shows up here instead of 4625.

Kerberoasting hunt:

```spl
index=wineventlog EventCode=4769 Ticket_Encryption_Type=0x17
    Service_Name!="krbtgt" Service_Name!="*$"
| stats dc(Service_Name) as spns values(Service_Name) as services by Account_Name, Client_Address
| where spns > 5
```

One user requesting RC4 tickets for many SPNs in a short time is someone collecting hashes to crack offline.

---

## Account and group changes

| Event | What |
|---|---|
| 4720 | User account created |
| 4722 / 4725 | Account enabled / disabled |
| 4724 | Password reset by someone else |
| 4738 | User account changed (watch `userAccountControl` changes) |
| 4728 / 4732 / 4756 | Member added to global / local / universal security group |
| 4767 | Account unlocked |

Additions to privileged groups:

```spl
index=wineventlog EventCode IN (4728,4732,4756)
    Group_Name IN ("Domain Admins","Enterprise Admins","Schema Admins","Administrators","Account Operators","Backup Operators")
| table _time, host, Subject_Account_Name, Member_Name, Group_Name
```

Every one of these should match a change ticket. If not, investigate.

---

## Special privileges: 4672

Logged when an account with admin-equivalent privileges logs on. Useful to build a baseline of where privileged sessions happen, and to spot new hosts.

---

## DCSync: 4662

A DCSync attack asks a DC to replicate password data. On DCs (with directory service access auditing on), look for **4662** with the replication extended rights GUIDs:

- `1131f6aa-9c07-11d1-f79f-00c04fc2dcd2` (DS-Replication-Get-Changes)
- `1131f6ad-9c07-11d1-f79f-00c04fc2dcd2` (DS-Replication-Get-Changes-All)

```spl
index=wineventlog EventCode=4662
    (Properties="*1131f6aa-9c07-11d1-f79f-00c04fc2dcd2*" OR Properties="*1131f6ad-9c07-11d1-f79f-00c04fc2dcd2*")
| search NOT Account_Name="*$"
| stats count by Account_Name, host
```

DCs replicate with computer accounts (ending in `$`). A **user account** with these rights is either Entra Connect's sync account (document it) or an attacker.

---

## Anti-forensics: 1102

**1102** = the Security log was cleared. Outside a documented maintenance task, it's almost always bad.

```spl
index=wineventlog EventCode=1102
| table _time, host, Account_Name
```

---

## Putting it together

Single events are clues. Sequences are stories:

1. 4625 burst → 4624 success from the same IP (spray worked)
2. 4624 type 3 with NTLM → 4672 → 4728 group add (lateral movement, then privilege)
3. 4769 RC4 burst → days later, 4624 with that service account from a new host (cracked and reused)

Write these as correlation searches, map them to MITRE ATT&CK, and you've turned raw event codes into real detections.
