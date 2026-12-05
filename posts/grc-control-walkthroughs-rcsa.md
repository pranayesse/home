# Control Walkthroughs and RCSA: A Security Engineer's Guide to Audits

Many engineers treat audits as an interruption: someone from compliance asks for "evidence," you send a screenshot, they ask for a different screenshot. But audits go much smoother (and teach you a lot about your own controls) once you understand what auditors are actually checking.

I've supported change management, control walkthroughs and Risk and Control Self-Assessments (RCSA) in large regulated environments, and also delivered ISO 27001-aligned assessments for smaller organizations. Here's the practical guide I wish I'd had.

---

## The vocabulary

| Term | Meaning |
|---|---|
| **Risk** | Something bad that could happen (e.g. "unauthorized access to production data") |
| **Control** | What you do to reduce it (e.g. "quarterly access certification of prod database roles") |
| **Design effectiveness** | Would this control, as designed, reduce the risk? |
| **Operating effectiveness** | Did the control actually run as designed, every time, during the audit period? |
| **Evidence** | Proof the control ran: reports, tickets, logs, approvals, with dates |
| **Walkthrough** | Explaining a control end to end, often by demonstrating one real example |
| **RCSA** | The business assessing its own risks and controls, rating them, and tracking issues |

---

## What a control walkthrough looks like

An auditor picks a control, for example *"Privileged access to production is approved before it's granted."* In the walkthrough you:

1. **Describe the process**: who requests, who approves, what system grants access, how it's logged.
2. **Show a real example**: a request ticket, the approval, the grant in the PAM system, the timestamps in the right order.
3. **Explain exceptions**: what happens in an emergency (break-glass), and how that's reviewed after.
4. **Show the evidence trail** the auditor will sample from.

Then for operating effectiveness, they'll ask for a **sample**: "Give me evidence for these 25 access grants from the last 6 months." Every one needs an approval *before* the grant time.

---

## What makes evidence good

- **Complete**: shows the whole control, not just part of it.
- **Dated**: timestamps prove timing (approval before access, review within the period).
- **System-generated** where possible: an export from the system beats a screenshot, and a screenshot beats a statement.
- **Reproducible**: you could produce the same report again.
- **Ties to the population**: the auditor needs to know the full list of items (all access grants) to sample from. If you can't produce the full population, the control can't be tested.

Tip: build evidence collection into the control. If the access certification tool automatically archives each campaign's results, audit time is easy.

---

## RCSA in practice

In an RCSA cycle, a business area:

1. Lists its key risks.
2. Maps the controls for each.
3. Rates inherent risk (before controls), control effectiveness, and residual risk (after controls).
4. Raises **issues** where controls are missing or weak, with owners and dates.
5. Reviews and re-attests regularly.

Engineers get pulled in because they know how controls *actually* work, versus how a policy document says they work. Be honest here. A control rated "effective" that doesn't run is worse than a known gap, because nobody's fixing it.

---

## Frameworks you'll meet

| Framework | Focus |
|---|---|
| **ISO 27001** | An information security management system (ISMS) + Annex A controls (93 in the 2022 version) |
| **SOC 2** | Trust Services Criteria (security, availability, confidentiality, processing integrity, privacy), attested by an auditor |
| **PCI DSS** | Protecting cardholder data; v4.0 tightened requirements like MFA for all access into the cardholder data environment |
| **Internal control frameworks** | Large organizations map their own controls to regulations and run RCSA against them |

The good news: the technical controls overlap heavily. Access reviews, MFA, logging, change management, vulnerability management and incident response show up in all of them.

---

## Change management, the control everyone touches

Almost every framework wants to see that production changes are:

- **Requested and described** (what and why)
- **Risk assessed** (impact, rollback plan)
- **Approved** by someone other than the implementer
- **Tested**
- **Implemented as approved** (and emergency changes reviewed after)

For security engineers, this means your GPO changes, Conditional Access updates and firewall rules need tickets too. It feels slow, but it's also how you prove an unexpected change was unauthorized, which matters a lot during an incident.

---

## Tips from the engineer's side

- **Know your controls before the audit.** Read the control description and check it matches reality.
- **Don't over-explain.** Answer the question asked, show the evidence, and stop.
- **Never make evidence up or "fix" it after the fact.** If a control failed, say so and show the remediation plan.
- **Automate evidence**: scheduled exports, dashboards (Power BI works well), archived reports.
- **Risk-tier your applications.** Critical and high-risk apps get stricter controls and more testing. Low-risk apps shouldn't eat the same effort.
- **Treat findings as free consulting.** A good auditor finds the gap before an attacker does.

---

## Why security people should care

Controls are just security practices written down with proof attached. The discipline of "can I prove this happened, every time?" makes security programs much stronger. An access review that's evidenced is an access review that actually happened.
