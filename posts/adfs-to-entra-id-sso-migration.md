# Migrating SSO from ADFS to Entra ID: A Field Guide

AD FS was the standard way to do federation for a long time. Now it's mostly extra servers to patch, certificates to rotate, and a target attackers love (forging tokens with a stolen signing cert, "Golden SAML"). Moving application SSO to Entra ID removes that infrastructure and gives you Conditional Access, risk-based sign-in and better logging for free.

I've done this migration and built a [small toolkit](https://github.com/pranayesse/adfs-to-entra-migration-toolkit) to make the inventory part less painful. Here's the process.

---

## Step 1: Inventory every relying party trust

You can't migrate what you haven't found. Export everything:

```powershell
Get-AdfsRelyingPartyTrust | Select Name, Identifier, Enabled,
    IssuanceTransformRules, AccessControlPolicyName, SignatureAlgorithm |
    Export-Csv rp-trusts.csv -NoTypeInformation
```

For each trust, record:

- **Owner** (a real person, not a team mailbox)
- **Protocol**: SAML 2.0, WS-Fed or OIDC
- **Claims issued**: and whether they're simple attribute passthroughs or complex rules
- **Usage**: is anyone actually signing in?

Entra ID has an **AD FS application activity** report (with Connect Health for AD FS installed) that shows each relying party's usage and flags migration blockers. Use it. Every environment I've seen had trusts with zero sign-ins in a year. Those get disabled, not migrated.

---

## Step 2: Classify by difficulty

| Bucket | Example | Approach |
|---|---|---|
| **Easy** | Gallery SaaS apps (Salesforce, ServiceNow, Workday…) | Use the Entra gallery app, configure SAML/OIDC |
| **Medium** | Custom SAML apps with simple claims | Non-gallery enterprise app + claims mapping |
| **Hard** | Complex claim rules, WS-Fed, custom MFA logic | Rewrite rules, sometimes app changes |
| **Retire** | No usage, no owner | Disable, wait, delete |

Claims rules are where the complexity lives. AD FS lets you write arbitrary logic in its claim rule language. Entra supports transformations and group claims, but not everything maps 1:1. Find those apps early.

---

## Step 3: Migrate app by app

For each app:

1. Create the enterprise app in Entra (gallery or non-gallery).
2. Configure SAML: Identifier (Entity ID), Reply URL (ACS), sign-on URL.
3. Set up claims to match what AD FS sent, including the **NameID format**. A mismatch here is the most common cause of "user not found" errors after cutover.
4. Assign users or groups.
5. Upload the new Entra signing certificate / metadata to the app.
6. Test with a pilot user. Many apps support two IdPs at once, which makes this easy.
7. Cut over, and keep the AD FS trust **disabled but not deleted** for a rollback window.

Apply your Conditional Access policies to the new app before cutover. That's one of the big reasons for doing this.

---

## Step 4: Move authentication off AD FS

Once apps are migrated, the domain itself is often still **federated**, meaning Microsoft 365 sign-ins still go through AD FS.

1. Turn on **password hash sync** in Entra Connect (it's also needed for leaked credential detection).
2. Use **staged rollout** to move pilot groups to cloud authentication while the domain stays federated.
3. Watch sign-in logs for the pilot.
4. Convert the domain from federated to managed:

```powershell
Update-MgDomain -DomainId contoso.com -AuthenticationType "Managed"
```

Plan this for a quiet window. Users will need to sign in again.

---

## Step 5: Decommission properly

- Remove the AD FS servers and WAP (proxy) servers.
- Revoke and remove AD FS token-signing and decryption certificates.
- Delete the DNS records and firewall rules.
- Remove the AD FS service account and its permissions.

A forgotten AD FS server with a valid signing key is still a Golden SAML risk.

---

## Lessons learned

- **Owners are the bottleneck**, not the technology. Get app owners booked early.
- **NameID and claim formats** cause most cutover failures. Compare a real SAML token from AD FS with one from Entra (the SAML-tracer browser extension helps).
- **Certificates expire**: track every app's signing cert expiry in Entra and set notification emails.
- **Report-only Conditional Access** first, then enforce.
- **Logs are better after the move.** Entra sign-in logs show you app, device, location and risk in one place, which AD FS never did well.

Getting off AD FS isn't glamorous, but it removes a whole category of attack and makes every other identity control easier.
