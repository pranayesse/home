# Security Quick Wins for a Growing Company: Google Workspace, Cloud IAM and a VPN

Small and fast-growing companies often have a security setup that's "whatever the defaults were." That's not negligence; it's what happens when ten people become a hundred in a year. The good news is that a few focused changes cover a lot of risk.

Early in my career I worked as a security engineer at a fintech startup, where I hardened Google Workspace, monitored AWS IAM and built a VPN from scratch, alongside supporting PCI DSS work. Here are the quick wins I'd do first at any company in that position.

---

## Google Workspace

### 1. Enforce 2-Step Verification, with security keys for admins
- **Security > Authentication > 2-step verification**: enforce for everyone, with a short enrollment period for new users.
- For **super admins and admins**, require **security keys** (or passkeys). Admin accounts are the keys to the whole company.
- Consider the **Advanced Protection Program** for executives and admins.

### 2. Separate admin accounts
Super admins shouldn't use their admin account for daily email and browsing. Create separate admin accounts, keep at least two super admins (but not many more), and make sure recovery options are secure.

### 3. Control third-party app access (OAuth)
- **Security > API controls > App access control**: review which apps have access to Workspace data.
- Restrict or block unconfigured third-party apps from high-risk scopes (Gmail, Drive).
- "Sign in with Google" consent phishing is a real attack. Users granting a malicious app access to their mailbox bypasses MFA completely.

### 4. Email security
- Publish **SPF**, enable **DKIM** signing, and roll out **DMARC** from `p=none` (monitoring) to `p=quarantine` / `p=reject`.
- Turn on Gmail's enhanced pre-delivery scanning and attachment/link protections.
- Warn on external senders, especially look-alike domains.

### 5. Drive sharing defaults
- Default link sharing to **internal only**.
- Warn when sharing outside the organization, and restrict external sharing for sensitive shared drives.
- Review files shared publicly ("anyone with the link").

### 6. Alerts and logs
- Use the **Alert Center** for suspicious logins, government-backed attack warnings, and phishing.
- Export audit logs (login, admin, Drive, token) to your SIEM, or at least review them weekly.
- Useful login log signals: logins from new countries, suspicious login blocked, 2SV disabled by user.

### 7. Context-aware access (if your edition supports it)
Restrict access to sensitive apps by device security status, location or IP, similar to Conditional Access in Entra ID.

---

## Cloud IAM (AWS)

- **Lock the root account**: hardware MFA, no access keys, credentials in a safe, alert on any root sign-in.
- **SSO for humans** (IAM Identity Center) instead of IAM users with long-lived keys.
- **CloudTrail on in every region**, delivered to a separate, locked logging account.
- **GuardDuty** everywhere.
- **Alerts** on: root use, new access keys, policy changes, CloudTrail being stopped, console logins without MFA.
- **Least privilege**: start from AWS managed job-function policies, then tighten with IAM Access Analyzer.

---

## Building a VPN from scratch

When you need private access to internal systems and don't have a VPN yet, the choice usually comes down to:

| Option | Notes |
|---|---|
| **WireGuard** | Fast, simple config, small codebase, modern crypto. Key management is on you. |
| **OpenVPN** | Mature, flexible, certificate-based, works through restrictive networks. More complex to run. |
| **Managed / zero-trust access** (identity-aware proxies) | No network-level access at all: users reach specific apps after SSO + device checks. Often the better long-term answer. |

Whichever you choose:

- **Tie access to identity**: integrate with your IdP (SSO/SAML/OIDC) so leavers lose access automatically.
- **Require MFA** for connection.
- **Unique credentials per user and device**, revocable individually.
- **Segment**: VPN users get access to what they need, not the whole internal network.
- **Log connections** (who, when, from where) and send them to the SIEM.
- **Patch the VPN server aggressively.** Internet-facing VPN appliances are a favorite initial access target.

---

## PCI DSS, in one paragraph

If you handle card data, PCI DSS applies, and it rewards **reducing scope**: keep card data out of most of your systems (tokenization, hosted payment pages), then apply strict controls to the small cardholder data environment that's left: segmentation, MFA for all access, logging, vulnerability scanning, and strong encryption in transit (which is why old TLS versions have to go).

---

## The 10 quick wins

1. Enforce 2SV/MFA for everyone; security keys for admins.
2. Separate admin accounts, minimum super admins.
3. Block risky third-party OAuth apps.
4. SPF, DKIM, DMARC to reject.
5. Internal-only sharing by default.
6. Logs to a SIEM (or at least reviewed weekly).
7. AWS root locked down, SSO for humans, CloudTrail + GuardDuty.
8. Identity-tied VPN or zero-trust access with MFA.
9. Patch internet-facing systems first.
10. Write down who owns each of these.

None of these needs a big budget, just a few focused days. They also make every later security project easier.
