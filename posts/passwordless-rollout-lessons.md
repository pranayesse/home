# Rolling Out Passwordless Authentication: What Actually Works

Passwords are the root of most identity attacks: phishing, spraying, stuffing, helpdesk social engineering. MFA helps, but push-based MFA can still be phished or "fatigued." Passwordless, done right, removes the password from the daily flow and uses phishing-resistant methods instead.

I've supported a passwordless rollout during a broader move to cloud identity. Here's what worked, what didn't, and the order I'd do it in again.

---

## The methods

| Method | Phishing-resistant? | Best for |
|---|---|---|
| **Windows Hello for Business** | Yes | Daily sign-in on managed Windows devices |
| **FIDO2 security keys / passkeys** | Yes | Admins, shared devices, high-risk users |
| **Microsoft Authenticator passkeys** | Yes (device-bound passkey) | Mobile-first users |
| **Authenticator phone sign-in (push + number match)** | No, but much better than passwords | Transition step |
| **Certificate-based authentication** | Yes | Orgs with existing smart card / PKI programs |
| **Temporary Access Pass (TAP)** | n/a: time-limited bootstrap | Onboarding and recovery |

Aim for the phishing-resistant column, especially for admins.

---

## Step 1: Clean up authentication method policies

Entra ID has moved to a single **Authentication methods policy**, replacing the old per-user MFA and separate SSPR method settings. Before rolling out anything:

- Migrate to the converged authentication methods policy.
- Turn off weak methods where you can (SMS and voice as primary methods).
- Enable the methods you're rolling out, scoped to pilot groups first.

---

## Step 2: Windows Hello for Business with cloud Kerberos trust

For hybrid environments, **cloud Kerberos trust** is the easiest WHfB deployment model. Entra issues partial Kerberos tickets that on-prem AD accepts, so users can reach on-prem resources without you having to deploy certificates to every device.

- Configure via Intune (Identity protection / account protection policies).
- Requires an Entra Kerberos server object in AD (`Set-AzureADKerberosServer`).
- Users set up a PIN or biometric. The private key stays in the TPM.

---

## Step 3: FIDO2 keys for admins first

Start with the people attackers want most: admins. Give them two keys each (one for backup), require them through **authentication strength** in Conditional Access for admin roles, and remove their ability to fall back to weaker methods for privileged access.

Admins also make good early testers. They'll find the edge cases.

---

## Step 4: Onboarding and recovery with TAP

The weakest point of any passwordless rollout is **recovery**. If a user loses their device and the helpdesk resets a password over the phone, attackers will just call the helpdesk.

**Temporary Access Pass** solves bootstrap:

- New hire gets a one-time or time-limited TAP after identity verification.
- They use it to register WHfB, a passkey or a FIDO2 key.
- No password is ever handed out.

Write a strict identity verification procedure for issuing TAPs. A TAP is as powerful as the methods it lets someone register.

---

## Step 5: Enforce with authentication strengths

Once users are registered, use **authentication strength** policies in Conditional Access:

- Admin portals and privileged roles: phishing-resistant only
- Sensitive apps (finance, HR, source code): phishing-resistant
- Everything else: MFA, and keep moving people toward phishing-resistant over time

---

## What slowed us down

- **Shared and kiosk devices**: WHfB is per-user per-device. FIDO2 keys work better there.
- **Legacy apps** that need a password: keep them behind app proxies or plan to retire them; they block "password-free".
- **Remote users** who never come near IT: TAP and good self-service guides help a lot.
- **Change fatigue**: users who just got used to push MFA. Tell them what's in it for them: faster sign-in, no password resets.

---

## Measuring progress

The **Authentication methods activity** report shows registration and usage by method. Track:

- % of users with a phishing-resistant method registered
- % of sign-ins using phishing-resistant methods
- Password reset volume (should go down)
- Helpdesk tickets about sign-in (spikes early, then drops)

---

## Detection angle

Passwordless changes what suspicious looks like:

- **New authentication method registered** right after a risky sign-in. Classic attacker persistence.
- **TAP created** for a privileged user outside the normal process.
- **Password used** by someone who should be fully passwordless.

```kql
AuditLogs
| where OperationName in ("User registered security info", "Admin registered security info", "Create Temporary Access Pass method for user")
| project TimeGenerated, OperationName, InitiatedBy, TargetResources
```

Passwordless isn't a single switch. It's a series of small migrations, and the recovery process matters as much as the technology.
