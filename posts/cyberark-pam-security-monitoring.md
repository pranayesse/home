# Monitoring Privileged Access: What CyberArk Alerts You Should Never Ignore

A PAM platform like CyberArk exists to make privileged access boring: credentials in a vault, rotated automatically, sessions isolated and recorded. That makes PAM telemetry some of the highest-signal data you have. When something unusual happens around privileged accounts, it's rarely an accident.

Here are the CyberArk signals I treat as "drop everything," and how I triage them.

---

## Quick refresher: the components

| Component | Job |
|---|---|
| **Vault** | Stores credentials, enforces access policy, logs everything |
| **CPM** (Central Policy Manager) | Rotates and verifies passwords on target systems |
| **PSM** (Privileged Session Manager) | Proxies sessions so users never see the password; records them |
| **PVWA** | Web interface where users request and use accounts |
| **PTA** (Privileged Threat Analytics) | Behavioral detections on privileged activity |
| **JIT / Dual control** | Time-bound access and approvals |

Get Vault and PTA events into your SIEM (syslog integration). Without that, these alerts live in a console nobody watches.

---

## Alerts you should never ignore

### 1. Credential changed outside the vault
If the CPM tries to verify a password and finds it changed, someone changed it **outside CyberArk**. Maybe an admin "just reset it quickly," or maybe an attacker took control of the account.

**Triage:** who changed it (check target system logs, e.g. 4724 password reset on Windows), from where, and was there a change ticket? Reconcile the account and find out why it happened.

### 2. Unmanaged privileged access (PTA)
PTA flags interactive logons to privileged accounts that **didn't go through the vault or PSM**. If your policy says all domain admin sessions go through PSM, a direct RDP session with that account is either a policy break or a credential leak.

### 3. Suspected credential theft / pass-the-hash
PTA (with DC sensors) can detect patterns like overpass-the-hash, suspicious Kerberos activity and Golden Ticket indicators involving privileged accounts. These are attacker techniques, not admin mistakes.

### 4. Credential retrieval anomalies
A user who normally retrieves 2 passwords a week suddenly retrieves 40 in an hour. Or retrievals of accounts they've never used. Possible harvesting.

### 5. Repeated CPM failures on high-value accounts
One failure is a network blip. Repeated failures mean the password isn't being rotated. Rotation is the control, so its failure is a control gap. Some attackers deliberately break rotation to keep a stolen password valid.

### 6. Break-glass / emergency account use
Every retrieval of a break-glass credential should page someone and be tied to an incident.

### 7. Changes to Safe permissions or platform policies
Someone giving themselves access to a Safe, or turning off rotation or session recording for a platform. This is how insider abuse and attacker persistence look in a PAM system.

---

## Triage checklist

For any of the above:

1. **Who**: the vault user and the target account. Is this a human, an app (CCP/AAM), or a service?
2. **What**: retrieval, connection, password change, permission change.
3. **Where**: source IP, PSM server, target system.
4. **Context**: change ticket? On-call? Approved dual-control request?
5. **Session evidence**: PSM recording, keystrokes / commands if available.
6. **Blast radius**: what else did this account touch in the last 24–72 hours?

If you can't explain it within the hour, treat it as an incident: rotate the credential, suspend the vault user, and investigate.

---

## SIEM correlations that work

- Vault retrieval of a domain admin → **no** matching PSM session → a 4624 logon type 10 (RDP) with that account on a server. Someone used the password directly.
- PTA alert + new 4720 (user created) or 4728/4732 (group add) on a DC within 30 minutes.
- Safe permission change → retrieval from that Safe by the same user shortly after.

---

## Hygiene that makes alerts meaningful

Alerts are only useful if the baseline is clean:

- **Onboard privileged accounts completely**: domain admins, local admins via LAPS or CyberArk, service accounts, cloud admins.
- **Enforce PSM** for interactive privileged sessions, so "unmanaged access" really means something.
- **Least privilege on Safes**: access by role, reviewed regularly.
- **JIT** for elevated access instead of standing membership.
- **Rotation on use** for the most sensitive accounts.

---

## Why this matters

Attackers go after privileged credentials because they unlock everything else. A well-run PAM platform makes that harder, and it also gives you a trail. If you collect only one PAM data source, collect the one that says *"a privileged credential was used in a way the vault didn't expect."*
