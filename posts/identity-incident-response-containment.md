# Containing an Identity Compromise: A Step-by-Step Playbook

When an account is compromised, every minute matters. But speed without order causes problems: disable the account before revoking sessions and the attacker's token keeps working; reset a password before removing the attacker's MFA method and they just reset it back.

This is the containment playbook I use for compromised accounts in hybrid (AD + Entra ID) environments, written from time on a 24/7 incident response rotation. The order matters.

---

## Step 0: Decide quickly, preserve evidence

Before you change anything:

- **Screenshot or export** the user's recent sign-in logs, audit logs, and MFA methods. Some evidence changes or disappears once you act.
- **Open the incident** and note the time. Everything after this gets timestamped.
- **Decide the scope**: is this one account, or are there signs of more (same IP hitting other users, admin activity)?

If the account is privileged, treat it as high severity from the start.

---

## Step 1: Cut off access everywhere

Do these together, as fast as you can:

**Entra ID / Microsoft 365**
```powershell
Update-MgUser -UserId jdoe@contoso.com -AccountEnabled:$false
Revoke-MgUserSignInSession -UserId jdoe@contoso.com
```

Session revocation invalidates refresh tokens. Access tokens can stay valid until they expire (often up to an hour), although continuous access evaluation shortens that for supporting apps.

**On-prem AD** (hybrid users)
```powershell
Disable-ADAccount -Identity jdoe
```

Without this, the next Entra Connect sync can re-enable the cloud account, and on-prem resources (VPN, file shares, RDP) still accept the account.

**Other IdPs and apps**: Okta (*Clear user sessions*), VPN, PAM vault access, SaaS apps with local accounts.

**Device**: if the user's device is suspected, **isolate it with the EDR** so it can't talk to anything except the EDR console.

---

## Step 2: Remove the attacker's persistence

Attackers who get in quickly make sure they can get back in. Check and remove:

| Persistence | Where to check |
|---|---|
| New MFA methods (phone, authenticator app) | User's authentication methods; audit log "User registered security info" |
| Inbox rules forwarding or deleting mail | Exchange mailbox rules, especially rules hiding security alerts |
| Mail forwarding | Mailbox forwarding settings |
| OAuth app consents | Enterprise apps / user consents granted during the window |
| New app registrations or credentials | If the user had rights to create them |
| Device registrations | Devices registered in Entra during the window |
| Role or group changes | Audit log for changes made *by* the account |
| PAM / vault access | Credentials retrieved during the window must be rotated |

Remove anything the user doesn't recognize. Rotate any secret the account could reach.

---

## Step 3: Reset credentials properly

Only after persistence is gone:

1. Reset the password (both on-prem and cloud for hybrid; on-prem reset syncs if PHS + writeback is configured, so confirm it actually did).
2. Remove and re-register MFA methods with **identity verification**: video call, manager confirmation, or in person. Not a phone call where someone *says* they're the user.
3. Issue a **Temporary Access Pass** for re-enrollment instead of reading a password over the phone.

If the account had privileged access, also rotate passwords on service accounts and systems it could reach. If you see signs of domain-level compromise (DCSync, Golden Ticket indicators), that's a different, much larger playbook (including resetting `krbtgt` twice, with replication time between resets).

---

## Step 4: Investigate the scope

With access cut off, investigate properly:

- **Initial access**: phishing email? Password spray? Token theft from malware? Find it, because it tells you who else is at risk.
- **Timeline**: every sign-in and action by the account from the first suspicious event.
- **Data access**: mailbox access (MailItemsAccessed if you have it), SharePoint/OneDrive downloads, app access.
- **Lateral movement**: did the attacker use the account to reach other systems or send internal phishing?
- **Other victims**: same IP, same phishing email, same OAuth app across other users.

---

## Step 5: Recover and communicate

- Re-enable the account only when the user is re-enrolled and the investigation finds no remaining persistence.
- Monitor the account closely for a couple of weeks (a watchlist in the SIEM).
- Tell the people who need to know: the user, their manager, legal/privacy if data was accessed.

---

## Step 6: Learn

Every incident should leave you better defended:

- Which detection caught it, and how long did it take?
- What would have prevented it? (Phishing-resistant MFA? Blocking legacy auth? Token protection?)
- Which manual steps should be automated? (Most of steps 1 and 2 can run as a SOAR playbook with one analyst approval.)
- Update the runbook.

---

## The one-page version

1. **Preserve** sign-in logs, audit logs, MFA methods.
2. **Disable** in Entra *and* AD, **revoke sessions**, isolate the device.
3. **Remove persistence**: MFA methods, inbox rules, OAuth consents, devices.
4. **Reset** password and MFA with real identity verification.
5. **Scope** the incident: initial access, timeline, data, other victims.
6. **Recover, monitor, improve**.

Practice this before you need it. The middle of an incident is a bad time to work out which PowerShell module revokes sessions.
