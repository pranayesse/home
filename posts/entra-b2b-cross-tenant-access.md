# B2B Collaboration and Cross-Tenant Access Settings, Explained

Every organization collaborates with partners, vendors and contractors. In Entra ID that usually means **B2B guests**: external users with an account in your directory that points back to their home tenant. It's convenient, and it's easy to lose control of.

I've managed Entra ID tenants for multiple clients at once, and cross-tenant access settings were consistently the most misunderstood part. Here's a clear way to think about them.

---

## The building blocks

| Feature | What it is |
|---|---|
| **B2B collaboration** | External users get a guest object in your tenant and access your apps |
| **B2B direct connect** | Mutual trust for Teams shared channels; no guest object |
| **Cross-tenant access settings** | Per-tenant rules for inbound and outbound collaboration, and which claims you trust |
| **Cross-tenant synchronization** | Automatically create/update B2B users between tenants (great for multi-tenant orgs) |
| **External collaboration settings** | Who can invite guests, and what guests can see |
| **Tenant restrictions v2** | Controls which *other* tenants your users can sign in to from your devices |

---

## Inbound vs outbound

Cross-tenant access settings have two directions:

- **Inbound**: what external users from *other* tenants can do in *your* tenant.
- **Outbound**: what *your* users can do in *other* tenants.

Each has **default settings** (apply to every tenant) and **organizational settings** (override for a specific partner tenant).

A good pattern:

- Defaults: B2B collaboration allowed, B2B direct connect blocked.
- Specific partners: allow direct connect, trust their MFA, scope access to certain apps and groups.
- Known risky or competitor tenants: block.

---

## Trust settings: the part that matters for security

Under inbound settings for a tenant, you can choose to trust:

- **MFA from the external tenant**: guests who did MFA at home don't need to register MFA with you.
- **Compliant devices**: their Intune compliance claim satisfies your "require compliant device" policies.
- **Hybrid Entra joined devices**.

Without MFA trust, guests have to register MFA in your tenant. Many won't, or will register a phone number they share. With MFA trust, your Conditional Access "require MFA" policy is satisfied by their home MFA.

Trust MFA from tenants you know enforce it. Don't trust it by default.

---

## External collaboration settings

Under **External Identities > External collaboration settings**:

- **Guest invite settings**: limit who can invite. "Anyone in the org, including guests" is the default in some tenants. Change it to admins and a specific inviter role, or at least members only.
- **Guest user access**: restrict guests so they can't enumerate your directory.
- **Collaboration restrictions**: allow or deny lists of domains.

---

## Conditional Access for guests

Guests should be covered by your CA policies. Use the **guest or external users** condition to target them:

- Require MFA for all guests (satisfied by trusted home MFA where configured)
- Block guests from admin portals entirely
- Apply session controls (no downloads to unmanaged devices) for sensitive apps
- Use terms of use if your compliance team needs acknowledgement

---

## Guest lifecycle: the real risk

The biggest B2B risk isn't the initial invite. It's the guest from a project that ended three years ago who still has access to a SharePoint site.

- **Access reviews** for guests every quarter, with auto-removal on no response.
- **Entitlement management access packages** with expiry for partner access.
- **Inactive guest cleanup**: find guests with no sign-in in 90+ days.

```kql
SigninLogs
| where UserType == "Guest"
| summarize LastSignIn = max(TimeGenerated) by UserPrincipalName
| where LastSignIn < ago(90d)
```

(Sign-in logs only go back as far as your retention. For a full picture, use the `signInActivity` property via Microsoft Graph.)

---

## Monitoring

Alert on:

- Changes to cross-tenant access settings (audit log: *Update a partner cross-tenant identity setting*)
- Guests being added to privileged roles or role-assignable groups
- Guest invitations at unusual volume from one inviter
- Guests accessing sensitive apps for the first time

---

## Quick checklist

- [ ] Restrict who can invite guests
- [ ] Default inbound: no MFA trust; per-partner trust where you know they enforce MFA
- [ ] B2B direct connect only for specific partners
- [ ] CA policies cover guests
- [ ] Quarterly guest access reviews with auto-removal
- [ ] Tenant restrictions v2 to stop data going to personal or unknown tenants
- [ ] Alerts on cross-tenant settings changes

External identities are part of your attack surface. Give them the same lifecycle attention as employees.
