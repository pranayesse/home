# Hunting Identity Threats in the Okta System Log

When Okta is your identity provider, the Okta System Log is where account takeover shows up first: password spraying, MFA fatigue, impossible travel, session hijacking. The data is rich, but the event names and JSON structure take a while to learn.

These are the hunts I've used most, written so you can run them in the Okta console or in a SIEM after ingestion.

---

## Know the event structure

Key fields in every System Log event:

| Field | What it tells you |
|---|---|
| `eventType` | What happened (e.g. `user.session.start`) |
| `outcome.result` / `outcome.reason` | SUCCESS, FAILURE, DENY, and why |
| `actor.alternateId` | The user (usually their login) |
| `client.ipAddress`, `client.geographicalContext` | Where from |
| `client.userAgent.rawUserAgent` | Browser / OS / tool |
| `securityContext.asOrg`, `isProxy` | ASN owner, whether it's a proxy/anonymizer |
| `authenticationContext.externalSessionId` | The session ID, which is key for hijack detection |
| `debugContext.debugData` | Extra detail: `threatSuspected`, `behaviors`, `risk` |

Event types I use constantly:

- `user.session.start`: sign-in attempt
- `user.authentication.auth_via_mfa`: MFA verification
- `system.push.send_factor_verify_push`: Okta Verify push sent
- `user.mfa.okta_verify.deny_push`: user denied a push
- `user.account.lock`: account locked
- `user.mfa.factor.activate` / `deactivate`: MFA factor changes
- `policy.evaluate_sign_on`: sign-on policy decision

---

## Hunt 1: Password spray

**Hypothesis:** one IP is failing sign-ins across many users.

Okta query:

```
eventType eq "user.session.start" and outcome.result eq "FAILURE"
```

Then group by `client.ipAddress` and count distinct `actor.alternateId`. In Splunk after ingestion:

```spl
index=okta eventType="user.session.start" outcome.result="FAILURE"
| stats dc(actor.alternateId) as users count by client.ipAddress, securityContext.asOrg
| where users > 15
| sort -users
```

Okta's own `threatSuspected` flag in `debugContext.debugData` helps too, and ThreatInsight can block known-bad IPs before they reach your users.

---

## Hunt 2: MFA fatigue

**Hypothesis:** an attacker has the password and is spamming pushes.

Look for many `system.push.send_factor_verify_push` events for one user in a short window, often with `user.mfa.okta_verify.deny_push`, followed by a successful `user.authentication.auth_via_mfa`.

```spl
index=okta (eventType="system.push.send_factor_verify_push" OR eventType="user.mfa.okta_verify.deny_push" OR eventType="user.authentication.auth_via_mfa")
| bin _time span=30m
| stats count(eval(eventType="system.push.send_factor_verify_push")) as pushes
        count(eval(eventType="user.mfa.okta_verify.deny_push")) as denies
        count(eval(eventType="user.authentication.auth_via_mfa" AND 'outcome.result'="SUCCESS")) as mfa_ok
        values(client.ipAddress) as ips by _time, actor.alternateId
| where pushes >= 5 AND mfa_ok >= 1
```

Mitigation: number challenge in Okta Verify, and moving to phishing-resistant factors (FastPass, FIDO2).

---

## Hunt 3: Impossible travel and new geo

Okta adds behavior detection to `debugContext.debugData.behaviors`, with values like **New Geo-Location**, **New Device**, **New IP**, and **Velocity** (impossible travel). Search for sign-ins where several are POSITIVE at once:

```
eventType eq "user.session.start" and debugContext.debugData.behaviors co "Velocity=POSITIVE"
```

Velocity alone gets noisy with VPNs. New device + new geo + proxy ASN together is a much stronger signal.

---

## Hunt 4: Session hijacking

**Hypothesis:** an attacker stole a session cookie (via infostealer malware or an adversary-in-the-middle phishing kit) and is replaying it.

The giveaway: the **same `externalSessionId`** used from **different IPs, ASNs or user agents**.

```spl
index=okta authenticationContext.externalSessionId=*
| stats dc(client.ipAddress) as ips dc(securityContext.asOrg) as asns
        dc(client.userAgent.rawUserAgent) as agents values(client.ipAddress) as ip_list
        by authenticationContext.externalSessionId, actor.alternateId
| where asns > 1 OR agents > 1
```

A session that starts on a corporate laptop in Hyderabad and continues from a hosting provider ASN abroad 10 minutes later is not a VPN quirk.

---

## Hunt 5: Persistence

After takeover, attackers often:

- Add their own MFA factor (`user.mfa.factor.activate`)
- Reset or remove the real user's factors (`user.mfa.factor.deactivate`, `user.mfa.factor.reset_all`)
- Get admin rights (`user.account.privilege.grant`)
- Create API tokens (`system.api_token.create`)

Alert on all of these, especially within a few hours of a suspicious sign-in for the same user.

---

## Response actions

When a hunt finds real account takeover:

1. Clear the user's sessions (Okta admin: *Clear User Sessions*, or the API).
2. Reset the password and MFA factors, then re-enroll the user with identity verification.
3. Check downstream apps for activity during the window.
4. Block the IPs / ASN if they're clearly malicious.
5. Turn the hunt into a scheduled detection.

The System Log is verbose, and that's good for hunting. Learn the event types and the session ID, and most identity attacks become visible.
