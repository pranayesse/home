# Troubleshooting Active Directory Replication with repadmin and dcdiag

When AD replication breaks, it rarely breaks loudly. A password change works on one DC and not another. A group membership "doesn't apply" for some users. Someone gets locked out over and over even though they reset their password an hour ago. Under all of these there's usually one cause: domain controllers that have stopped agreeing with each other.

This is the workflow I use to find out where replication broke and why, in large multi-site environments.

---

## Start with the big picture: `repadmin /replsummary`

Don't start on a single DC. Get the forest-wide view first:

```powershell
repadmin /replsummary
```

It shows every DC as a source and destination, the largest replication delta, and failures per partner. Two things to look for:

- **Large deltas** (hours or days) on a few DCs usually point to a site link or network problem.
- **Errors across everything** that involves one DC usually means that DC is the problem: DNS, time, a full disk, or a dead service.

## Drill into a specific DC: `repadmin /showrepl`

```powershell
repadmin /showrepl DC02 /verbose /errorsonly
```

This lists each naming context (Domain, Configuration, Schema, DNS zones) and the last result from each inbound partner. Error codes I see most often:

| Error | Usually means |
|---|---|
| 1722 – RPC server unavailable | Firewall, DNS or the partner is down |
| 1256 – remote system not available | Network path / site link issue |
| 8524 – DSA operation unable to proceed (DNS lookup failure) | The partner's CNAME (`<GUID>._msdcs`) doesn't resolve |
| 8453 – replication access was denied | Permissions, or a broken secure channel |
| 8606 / 8614 | Lingering objects or tombstone lifetime exceeded |

## Check the queue

```powershell
repadmin /queue DC02
```

A queue that keeps growing means the DC is falling behind faster than it can catch up. That usually means bandwidth, a slow disk, or a huge burst of changes (like a mass group restructure, which I learned the hard way).

---

## dcdiag: test the plumbing replication depends on

Replication sits on top of DNS, RPC, Kerberos and time sync. `dcdiag` tests all of them:

```powershell
dcdiag /s:DC02 /v /c /q
dcdiag /test:dns /dnsall /e /q
```

`/q` prints only failures, which keeps the output readable across a large estate. The tests that matter most for replication:

- **Connectivity**: can the DC be reached by name and GUID-based CNAME?
- **Replications**: recent replication failures.
- **DNS**: SRV records, delegations, forwarders.
- **FsmoCheck / KnowsOfRoleHolders**: does the DC agree on who holds the FSMO roles?
- **SysVolCheck / DFSREvent**: SYSVOL replication (a separate system from AD replication).

---

## The usual root causes

### 1. DNS
Most "replication" problems I've chased turned out to be DNS. Each DC should point at another DC for primary DNS and at itself second. Check that `_ldap._tcp.dc._msdcs.<domain>` and the DC's GUID CNAME resolve from the partner:

```powershell
nslookup <DSA-GUID>._msdcs.contoso.com
```

### 2. Time
Kerberos allows 5 minutes of clock skew by default. If a DC drifts past that, authentication between DCs fails and replication fails with it. The PDC emulator of the forest root should sync to a reliable external source, and every other DC should follow the domain hierarchy:

```powershell
w32tm /query /status
w32tm /monitor
```

### 3. Firewalls between sites
Replication needs TCP 135 plus the dynamic RPC range, 389, 636, 88, 53 and 445. Site-to-site firewall rules that "only allowed LDAP" have bitten me more than once.

### 4. Topology
With the KCC (Knowledge Consistency Checker) left on its own, AD Sites and Services builds the replication topology for you, but only if subnets are mapped to the right sites. A missing subnet means clients and DCs pick the wrong partners. Look at **Event ID 5807** (clients from unmapped subnets) in the Netlogon log.

---

## Lingering objects and the tombstone trap

If a DC is offline for longer than the tombstone lifetime (180 days on modern forests), it can come back holding objects that everyone else deleted long ago. Strict replication consistency will block it, and you'll see **Event ID 1988** or error **8606**.

Find and remove them in advisory mode first:

```powershell
repadmin /removelingeringobjects DC02 <ReferenceDC-GUID> "DC=contoso,DC=com" /advisory_mode
```

Then run it again without `/advisory_mode`. In most cases it's cleaner to demote and rebuild a DC that has been offline that long.

---

## Forcing replication once things are fixed

```powershell
repadmin /syncall DC02 /AdeP
```

`A` = all partitions, `d` = identify servers by DN, `e` = enterprise (cross-site), `P` = push. Then check `/replsummary` again until the deltas go to minutes.

---

## The quick checklist

1. `repadmin /replsummary`: which DCs, how bad?
2. `repadmin /showrepl <dc> /errorsonly`: which partner, which error?
3. `dcdiag /s:<dc> /q` and `dcdiag /test:dns`: is the plumbing healthy?
4. Fix DNS, time, firewall or topology.
5. `repadmin /syncall /AdeP` and confirm.

Replication health is security health. A DC that's days behind is a DC where a disabled account still works. Run `/replsummary` on a schedule and alert on any delta over an hour.
