# Disabling NTLMv1 and Legacy TLS: A Practical Playbook

NTLMv1 and TLS 1.0/1.1 are the kind of tech debt that stays because nobody can prove what depends on them. Meanwhile NTLMv1 responses can be cracked back to the NT hash quickly, and old TLS versions are deprecated by every major standard (PCI DSS included).

Disabling them is simple. Knowing what will break is the real work. This is the approach I use: audit, fix, enforce, watch.

---

## Part 1: NTLMv1

### Find who's still using it

Every successful logon writes **Event ID 4624**, and the event includes a *Package Name (NTLM only)* field. On DCs, filter for NTLM V1:

```spl
index=wineventlog EventCode=4624 Authentication_Package=NTLM "NTLM V1"
| stats count dc(host) as dcs values(Workstation_Name) as workstations by Account_Name, Source_Network_Address
| sort -count
```

For a deeper view, turn on NTLM auditing with these GPO settings:

- **Network security: Restrict NTLM: Audit NTLM authentication in this domain** = Enable all (on DCs)
- **Network security: Restrict NTLM: Audit Incoming NTLM traffic** = Enable auditing for all accounts

Events then land in **Applications and Services Logs > Microsoft > Windows > NTLM > Operational**, showing which server and client used NTLM.

Typical NTLMv1 sources: very old appliances, legacy Windows versions, third-party SMB stacks, and services with hardcoded LM compatibility settings.

### Enforce

The setting is **Network security: LAN Manager authentication level**, registry `LmCompatibilityLevel`:

| Level | Meaning |
|---|---|
| 3 | Send NTLMv2 response only |
| 5 | Send NTLMv2 response only. **Refuse LM & NTLM** |

Set level 5 on DCs (refuse) and on all clients. Roll it out by OU, starting with a pilot group of servers whose NTLMv1 sources you've already fixed.

Long term, the goal is reducing NTLM overall, not just v1. NTLMv2 can still be relayed. Kerberos everywhere, plus SMB signing and LDAP signing, closes most relay paths.

---

## Part 2: TLS 1.0 and 1.1

### Inventory

On Windows, the Schannel stack handles TLS. You can log handshake details, but in practice the easiest inventory comes from:

- **Network / proxy / load balancer logs**: most can report the negotiated TLS version per connection.
- **SIEM**: count connections by TLS version and destination.
- **Vulnerability scanners**: they flag services that still *offer* TLS 1.0/1.1.

Watch both directions. Servers that *accept* old TLS, and clients (like old .NET apps) that can only *speak* old TLS, are separate problems.

### The .NET trap

Older .NET Framework apps may default to old protocols. Make them use the OS defaults:

```
HKLM\SOFTWARE\Microsoft\.NETFramework\v4.0.30319
  SchUseStrongCrypto = 1 (DWORD)
  SystemDefaultTlsVersions = 1 (DWORD)
```

(And the same under `WOW6432Node` for 32-bit apps.)

### Disable on servers

Under `HKLM\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols`, set `Enabled=0` and `DisabledByDefault=1` for `TLS 1.0` and `TLS 1.1`, both `Server` and `Client`. Push it via GPO preferences or configuration management, and reboot.

Test before and after with a quick scan:

```bash
nmap --script ssl-enum-ciphers -p 443 server.contoso.com
```

---

## Rollout order that works

1. **Audit for 2–4 weeks.** Capture real usage, including month-end jobs.
2. **Fix the top sources.** A handful of systems usually cause most of it.
3. **Pilot enforcement** on a set of servers with an owner on standby.
4. **Enforce by ring** with a documented rollback (a GPO you can unlink).
5. **Keep auditing.** New 4624 NTLM V1 events after enforcement are either a new legacy system or something trying a downgrade. Alert on both.

---

## Detection angle

Even after enforcement, keep watching:

- NTLM authentication to tier 0 assets (DCs, ADCS, Entra Connect) from unexpected hosts
- Spikes in NTLM failures (4625 with NTLM) suggesting relay or spray attempts
- Changes to `LmCompatibilityLevel` or the Schannel keys on any server

Hardening and detection go together. Removing NTLMv1 and old TLS shrinks the attack surface, and the audit logs you built along the way become your detection baseline.
