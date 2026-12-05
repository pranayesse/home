# Building Alert Enrichment and Deduplication Workflows in Tines

The fastest way to burn out a SOC is to send analysts raw alerts. The same alert fires 30 times for one event. Every alert needs the same five lookups before anyone can decide anything. Tickets get opened twice for the same incident.

I build Tines workflows (stories) that sit between the SIEM/EDR and the ticketing system and do that boring work first. Here's the pattern.

---

## The pipeline

```
SIEM / EDR alert
   → Webhook (Tines)
   → Normalize
   → Deduplicate
   → Enrich (IP, user, host, hash)
   → Decide (severity / route)
   → Create or update Jira ticket
   → Notify (Slack / Teams) if high
```

Each step is one or a few Tines actions. Keep stories small and focused; use **Send to Story** to reuse common pieces (like "enrich an IP") across many workflows.

---

## 1. Ingest with a webhook

Most SIEMs and EDRs can POST alerts to a webhook. In Tines, a **Webhook** action gives you a URL and a secret. Validate the secret and reject anything else. An open webhook is an open door into your automation.

## 2. Normalize

Different sources send different shapes. Map them to a common structure early with an **Event Transform**:

```json
{
  "source": "sentinel",
  "rule": "Password spray detected",
  "severity": "medium",
  "user": "jdoe@contoso.com",
  "ip": "203.0.113.55",
  "host": null,
  "first_seen": "2026-12-01T10:22:00Z"
}
```

Everything downstream works on this shape, so adding a new alert source means writing only one new mapping.

## 3. Deduplicate

The biggest noise reduction. Build a **dedup key** from what makes an alert "the same": rule + user + IP, or rule + host + hash. Tines has a **Deduplicate** mode on Event Transform that drops events with a key seen within a time window.

For "same incident, new evidence," store the key and the ticket ID in a **Tines resource** or record. When a duplicate arrives, **add a comment to the existing ticket** instead of opening a new one. Analysts see one ticket with a growing timeline, not 30 tickets.

## 4. Enrich

Parallel lookups, each a small HTTP Request action:

| Entity | Lookups |
|---|---|
| IP | Reputation (AbuseIPDB, VirusTotal, GreyNoise), ASN, geo, is it one of ours? |
| User | Directory info (title, manager, department), recent risk events, MFA methods, is it privileged? |
| Host | CMDB owner, criticality, EDR status, last logged-on user |
| Hash / URL | VirusTotal, sandbox verdict |

Store API keys as **Tines credentials**, never in the story. Respect rate limits. Cache common lookups (e.g. internal IP ranges) in resources.

## 5. Decide

Simple, explainable rules beat clever ones:

- Known scanner IP + low severity → auto-close with a note
- Privileged user + malicious IP → bump to high, page on-call
- Unknown user + external IP + no MFA → high
- Everything else → normal queue with enrichment attached

Write the reason for every decision into the ticket so analysts can see *why* something was routed or closed.

## 6. Ticket and notify

Create the Jira issue with:

- A clear summary: `[MEDIUM] Password spray – jdoe@contoso.com from 203.0.113.55`
- The normalized alert, all enrichment, and links back to the SIEM search
- Labels for rule, source and MITRE technique, so you can report on them later

Only notify chat channels for high severity, or the channel becomes noise too.

---

## Human in the loop

Not everything should be automatic. For response actions (disable account, isolate host, block IP), use a **Tines Page or prompt**: the workflow pauses, posts the context to an analyst with "Approve / Reject" buttons, and only continues on approval. You get speed without risky automation.

---

## Operating it

- **Error handling**: every HTTP action needs a failure path (retry, then alert the automation owner).
- **Version control and testing**: test stories with sample events before changing production stories.
- **Metrics**: alerts in, duplicates dropped, auto-closed, tickets created, time to first analyst action.
- **Ownership**: someone owns each story and its credentials.

---

## What changes for the SOC

Before: analysts copy IPs into five browser tabs and close duplicates by hand.
After: they open a ticket that already has the answers to the first five questions, and spend their time on the decision.

Automation is about getting rid of the boring work, not the analysts.
