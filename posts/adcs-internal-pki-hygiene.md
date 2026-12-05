# Your Internal CA Is Tier 0: ADCS Hygiene for Defenders

Active Directory Certificate Services (ADCS) usually gets set up once, works quietly for years, and gets forgotten. Then someone runs Certipy against it and finds a template that lets any domain user request a certificate as a domain admin.

Certificates are identity. A cert that can authenticate as a user is as good as that user's password, and it often survives password resets. Here's how I approach ADCS from the defender's side: issuance, revocation, inventory and the misconfigurations that matter.

---

## Why ADCS is tier 0

- The CA can issue certificates that authenticate **as anyone** via PKINIT (Kerberos certificate auth).
- A stolen CA private key lets an attacker forge certificates offline ("Golden Certificate"). No logs on your side.
- Certificates often outlive password resets. Resetting a compromised user's password doesn't revoke their certs.

So: protect the CA servers like domain controllers. Restrict admin access, don't let anyone browse the web from them, and back up the CA key somewhere offline and controlled.

---

## The misconfigurations that matter (ESC-style)

The "Certified Pre-Owned" research named a set of escalation paths (ESC1–ESC8 and later more). The ones I check first:

| Path | The problem | Fix |
|---|---|---|
| ESC1 | Template allows **enrollee supplies subject**, has a client-auth EKU, and low-privileged users can enroll | Remove "supply in the request" or require manager approval; restrict enrollment |
| ESC2/ESC3 | Templates with Any Purpose / enrollment agent EKUs open to broad groups | Restrict or remove |
| ESC4 | Low-privileged users can **edit the template** itself | Fix template ACLs |
| ESC6 | CA flag `EDITF_ATTRIBUTESUBJECTALTNAME2` lets anyone set a SAN | Turn it off |
| ESC8 | Web enrollment over HTTP accepts NTLM, so relayable | Require HTTPS + EPA, or remove web enrollment |

Audit tools (run them yourself before an attacker does):

```bash
certipy find -u auditor@contoso.com -p '...' -dc-ip 10.0.0.10 -vulnerable -stdout
```

On Windows, `PSPKIAudit` and `Certify` do similar checks.

---

## Strong certificate mapping

Microsoft's KB5014754 changes added **strong certificate mapping**: certificates now carry the user's SID, and DCs check that the cert really maps to that account. This closes certificate spoofing tricks, and enforcement is now the default. Check that your CAs issue certificates with the SID extension and that no DCs were left in compatibility mode.

---

## Issuance hygiene

- **Template sprawl**: most environments have dozens of published templates. Unpublish what nobody uses.
- **Validity periods**: user auth certs don't need 5-year validity. Shorter is better.
- **Manager approval** for anything that can authenticate and allows custom subjects.
- **Enrollment permissions**: "Domain Users: Enroll" should be rare and deliberate.

---

## Revocation that actually works

Revocation only works if clients can check it:

- CRL distribution points (CDP) and AIA locations must be reachable from every client, including over VPN.
- Publish CRLs before the old one expires. An expired CRL can break authentication everywhere.
- When an account is compromised, **revoke its certificates** as part of incident response, not just the password.

```powershell
certutil -view -restrict "Request Common Name=jdoe" -out "RequestID,NotAfter,CertificateTemplate"
certutil -revoke <SerialNumber> 1   # 1 = key compromise
```

---

## Inventory

You can't revoke what you don't know you issued. Pull a regular export of issued certs (template, requester, subject, SAN, expiry) and look for:

- Certificates with a SAN that differs from the requester
- Authentication certificates issued to service accounts or admins outside the usual process
- Certs expiring soon that will cause outages (security people get blamed for those too)

---

## Detection

Turn on CA auditing (`certutil -setreg CA\AuditFilter 127`) and forward:

| Event | Meaning |
|---|---|
| 4886 | Certificate request received |
| 4887 | Certificate issued |
| 4888 | Request denied |
| 4899 / 4900 | Template updated / template security updated |
| 4768 with certificate info | Kerberos TGT via PKINIT (cert-based logon) |

The high-value alert: a certificate issued where the **requester and subject/SAN don't match**, especially when the subject is a privileged account.

---

## The short list

1. Treat CA servers as tier 0.
2. Run Certipy/PSPKIAudit and fix every ESC finding.
3. Turn off `EDITF_ATTRIBUTESUBJECTALTNAME2` and HTTP web enrollment.
4. Make sure strong certificate mapping is enforced.
5. Make revocation part of every identity incident.
6. Audit issuance and alert on requester/subject mismatches.

Most AD security programs stop at the domain controllers. The CA deserves the same attention.
