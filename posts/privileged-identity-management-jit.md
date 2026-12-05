# Just-in-Time Admin with Entra Privileged Identity Management

Standing admin access is a gift to attackers. If a Global Administrator account is active 24/7, a single phished session gives full control of the tenant at any hour. Privileged Identity Management (PIM) changes the model: admins are *eligible* for roles and activate them only when needed, for a limited time, with checks.

Here's how I set up PIM so it actually reduces risk instead of just adding clicks.

---

## Eligible vs active

- **Active assignment**: the user always has the role. Use this only for break-glass accounts.
- **Eligible assignment**: the user can activate the role when needed. Activation can require MFA, a justification, a ticket number and approval.

The goal: **zero standing access** for humans in privileged roles, except the two break-glass accounts.

---

## Role settings that matter

For each privileged role (Global Admin, Privileged Role Admin, Security Admin, Exchange Admin, Intune Admin, etc.), configure:

| Setting | My default |
|---|---|
| Activation maximum duration | 1–4 hours (shorter for Global Admin) |
| Require MFA on activation | Yes, with an **authentication strength** requiring phishing-resistant MFA |
| Require justification | Yes |
| Require ticket information | Yes, for change-managed roles |
| Require approval | Yes for Global Admin and Privileged Role Admin |
| Eligible assignment expiry | 6–12 months, then re-review |
| Notifications | Alert the security team on every Global Admin activation |

Approval for the highest roles feels slow until you see what it prevents. An attacker with a stolen admin password still can't activate the role without a second person.

---

## PIM for groups

PIM can also manage membership in **security groups**. That's useful for:

- Groups that grant access to Azure subscriptions or resource groups
- Groups that map to on-prem or app admin rights
- Bundling several roles into one "Helpdesk Tier 2" activation

Make these groups **role-assignable** and keep them out of reach of group admins who aren't privileged themselves.

---

## Azure resources

PIM covers Azure RBAC too: Owner, Contributor and User Access Administrator on subscriptions and management groups. Standing Owner on production subscriptions is just as dangerous as standing Global Admin. Bring Azure roles under PIM too.

---

## Monitoring activations

PIM writes to the Entra audit log. Useful detections:

```kql
AuditLogs
| where LoggedByService == "PIM"
| where OperationName in ("Add member to role completed (PIM activation)", "Add member to role in PIM completed (permanent)")
| extend Role = tostring(TargetResources[0].displayName), User = tostring(InitiatedBy.user.userPrincipalName)
| project TimeGenerated, OperationName, User, Role, Result
```

What to alert on:

- **Permanent (active) assignments** made outside the break-glass accounts
- **Role assignments made outside PIM** (PIM's own alerts flag "roles are being assigned outside of PIM")
- **Activations outside business hours** or from unusual locations
- **Activation followed by sensitive actions**: new app credentials, CA policy changes, new federated domains, mailbox permission changes

PIM also has built-in alerts: too many Global Admins, roles not used, potential stale accounts. Turn them on and route them somewhere visible.

---

## Access reviews

Eligible assignments pile up. Schedule **access reviews** for privileged roles every quarter:

- Reviewers: role owners or the security team, not the admins themselves
- Auto-remove access if the reviewer doesn't respond
- Use the "last activation" data. If someone hasn't activated a role in 90 days, they probably don't need it.

---

## Rollout tips

1. **Inventory current assignments**: export everyone with a privileged role today.
2. **Convert active to eligible** in batches, starting with the least-used roles.
3. **Train admins**: activation takes a minute. Show them how, and explain why.
4. **Keep break-glass accounts active**, excluded from Conditional Access, monitored, and tested twice a year.
5. **Measure**: count of standing privileged assignments over time. It should trend to near zero.

---

## The bigger picture

PIM is one piece of privileged access:

- **Privileged access workstations** or at least compliant devices for admin sessions
- **Separate admin accounts**, cloud-only, not synced from on-prem
- **Phishing-resistant MFA** for every privileged action
- **Detection** on what admins do after activation

Just-in-time access shrinks the window. Detection covers what happens inside it.
