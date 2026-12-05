# Rolling Out Windows LAPS: Killing the Shared Local Admin Password

If every workstation has the same local Administrator password, one compromised laptop is a key to all of them. Attackers dump the hash, pass it to the next machine, and keep going. That's lateral movement made easy.

Windows LAPS (Local Administrator Password Solution) fixes this by giving every device a unique, rotating local admin password stored safely in Active Directory or Entra ID. It's built into Windows now (since the April 2023 updates), so there's no agent to install. Here's how I roll it out.

---

## Legacy LAPS vs Windows LAPS

| | Legacy LAPS | Windows LAPS |
|---|---|---|
| Install | MSI + CSE on every device | Built into the OS |
| Storage | AD only, clear-text attribute | AD (encrypted option) or Entra ID |
| DSRM password backup | No | Yes, for DCs |
| Post-use rotation | No | Yes (rotate after the password is used) |
| Password history | No | Yes (encrypted mode) |

If you're still on legacy LAPS, Windows LAPS can run in emulation mode during migration, but plan to move to the native attributes.

---

## Step 1: Prepare Active Directory

Extend the schema (needs Schema Admin, once per forest):

```powershell
Update-LapsADSchema
```

Let computers write their own password to their object:

```powershell
Set-LapsADComputerSelfPermission -Identity "OU=Workstations,DC=contoso,DC=com"
```

Then decide **who can read passwords**. This is the part people rush, and it decides whether LAPS is a security control or a new attack path.

```powershell
Set-LapsADReadPasswordPermission -Identity "OU=Workstations,DC=contoso,DC=com" -AllowedPrincipals "CONTOSO\LAPS-Workstation-Readers"
```

Audit who can read today, including anyone with All Extended Rights:

```powershell
Find-LapsADExtendedRights -Identity "OU=Workstations,DC=contoso,DC=com"
```

---

## Step 2: Configure the policy

Through GPO (`Computer Configuration > Administrative Templates > System > LAPS`) or Intune:

- **Configure password backup directory**: Active Directory (or Entra ID for cloud-joined devices)
- **Password settings**: complexity "large letters + small letters + numbers + specials", length 20+, age 30 days or less
- **Enable password encryption**: yes (needs domain functional level 2016). Restrict decryption to your readers group.
- **Post-authentication actions**: reset the password and log off managed account after a grace period. A used password is a burned password.
- **Name of administrator account to manage**: if you renamed the built-in admin or use a custom one.

For domain controllers, enable **DSRM password backup** too.

---

## Step 3: Pilot, then expand

Link the GPO to a pilot OU, run `gpupdate`, and check:

```powershell
Get-LapsADPassword -Identity PC-0142 -AsPlainText
```

On the device, the **Microsoft-Windows-LAPS/Operational** event log shows whether the policy applied and the password was backed up. Most pilot failures are permission errors because the self-permission wasn't set on the right OU.

Then roll out by OU. Servers usually come after workstations because they have more exceptions (clusters, appliances, odd admin accounts).

---

## Step 4: Treat LAPS reads as a security signal

Every password retrieval is a privileged action. Turn on auditing for reads on the LAPS attributes and alert on:

- Reads by accounts outside the readers group (permission drift)
- One account reading many passwords in a short time (someone harvesting)
- Reads outside business hours from non-admin workstations

In Microsoft Defender for Identity and Sentinel you can watch for LDAP queries that touch `msLAPS-Password` or `msLAPS-EncryptedPassword` at volume.

---

## Gotchas I've hit

- **Imaged devices with a baked-in admin password**: LAPS fixes them only after the first policy cycle. Rotate early.
- **Helpdesk scripts that assume a known password**: update them to fetch from LAPS with logging.
- **Too many readers**: "Helpdesk" often has 200 members. Split readers by tier: workstation readers can't read server passwords.
- **Devices that never talk to a DC** (remote laptops): back up to Entra ID instead, or use Intune.

---

## What good looks like

- Unique, 20+ character local admin passwords on every device
- Rotation every 30 days and after every use
- Encrypted storage, small reader groups split by tier
- Retrievals logged and reviewed

LAPS is one of the cheapest ways to break the lateral movement chain. If you haven't deployed it, it should be near the top of your AD hardening list.
