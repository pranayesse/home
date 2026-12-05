# Forest Trusts Without the Backdoor: Securing Multi-Forest Active Directory

Multi-forest Active Directory happens for good reasons: acquisitions, regulatory separation, a dedicated admin forest. It also creates paths that most security teams never map. A trust is a statement that "I will believe what that other forest says about who someone is." That's a lot of belief.

Here's how I think about trusts, and the settings I check every time.

---

## First principle: the forest is the security boundary

A domain is **not** a security boundary. Anyone with Domain Admin in a child domain can reach Enterprise Admin in the same forest. That's by design. The only real boundary is the forest, and trusts are the controlled holes in it.

So the question isn't "do we trust them?" It's "if their forest is fully compromised, what can the attacker reach in ours?"

---

## Inventory what you actually have

```powershell
Get-ADTrust -Filter * | Select Name, Direction, TrustType, ForestTransitive,
    SIDFilteringQuarantined, SIDFilteringForestAware, SelectiveAuthentication, TGTDelegation
```

I usually find at least one of these:

- External trusts to domains that were decommissioned years ago
- Bidirectional trusts where only one direction was ever needed
- Trusts nobody can explain

Remember: **trust direction is the opposite of access direction.** If Forest A trusts Forest B, users in B can access resources in A.

---

## SID filtering: keep it on

Every security principal has a SID, and accounts can carry extra SIDs in the `sIDHistory` attribute (handy during migrations). Without filtering, an attacker who controls the trusted forest can forge a ticket with your Enterprise Admins SID in its SID history, and your DCs would honor it.

SID filtering strips SIDs that don't belong to the trusted forest. It's on by default for forest and external trusts. Check that nobody turned it off "temporarily" during a migration:

```powershell
netdom trust contoso.com /domain:fabrikam.com /quarantine
netdom trust contoso.com /domain:fabrikam.com /enablesidhistory
```

If `enablesidhistory` is **Yes** on a forest trust, SID history is being honored across the boundary. Turn it off as soon as the migration ends.

---

## Selective authentication

By default, a forest trust uses *forest-wide authentication*: every user in the trusted forest is treated as Authenticated Users in yours. They still need permissions, but every file share that grants "Authenticated Users: Read" is now open to the whole other forest.

**Selective authentication** flips that. Users from the trusted forest can't authenticate to a computer unless they're granted the **Allowed to Authenticate** right on that computer object.

```powershell
Set-ADTrust -Identity fabrikam.com -SelectiveAuthentication $true
```

Plan this one carefully: enabling it on a live trust breaks access until you grant the right on the target servers. Do it with an application inventory, not on a Friday.

---

## Kerberos delegation across trusts

Unconstrained delegation across a trust lets a compromised server in one forest collect TGTs from users in another. Since the 2019 hardening updates, TGT delegation across forest trusts is disabled by default. Verify it:

```powershell
Get-ADTrust -Identity fabrikam.com | Select TGTDelegation
```

It should be `False`. And treat any server with unconstrained delegation as tier 0, wherever it lives.

---

## Watch the trust, not just the forest

Useful events to forward to the SIEM:

| Event ID | What |
|---|---|
| 4706 | New trust created |
| 4707 | Trust removed |
| 4716 | Trust attributes modified (SID filtering, selective auth) |
| 4675 | SIDs were filtered: someone presented SIDs that got stripped |
| 4769 | Kerberos service ticket requests where the account domain is the other forest |

**4675** is underrated. Filtered SIDs mean either a leftover migration artifact or someone testing SID-history injection.

---

## Admin forest patterns

If you run a dedicated admin (bastion / ESAE-style) forest, the trust should be one-way: production trusts admin, never the other way around. Admin accounts live only in the admin forest and never log on to lower tiers. Microsoft now leans toward cloud-based privileged access patterns instead of building a new red forest, but the principle still holds: privileged identity lives somewhere a production compromise can't reach.

---

## Trust review checklist

- [ ] Every trust has an owner and a reason
- [ ] One-way where possible
- [ ] SID filtering on, SID history off after migrations
- [ ] Selective authentication for partner / acquisition trusts
- [ ] TGT delegation disabled
- [ ] 4706, 4707, 4716 and 4675 alerting in the SIEM
- [ ] Reviewed at least yearly, and on every merger or divestiture

Trusts are easy to create and hard to remember. Map them before an attacker does.
