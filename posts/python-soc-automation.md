# Automating SOC Workflows with Python: Practical Scripts for Analysts

A lot of security work is the same ten steps every time: look up the user, check their groups, check sign-ins, disable the account, open the ticket, paste the evidence. Every repeated manual step is slow, and every slow step is a chance for mistakes.

Automating identity and directory tasks with PowerShell, Microsoft Graph and Python cut our security ticket processing time by about half and reduced manual work by roughly a third. Here are the patterns that made the difference, with code you can adapt.

---

## Principles first

Before any code, the rules I follow for security automation:

1. **Dry-run by default.** Every script that changes something has a `--dry-run` / `-WhatIf` mode and defaults to it.
2. **Idempotent.** Running it twice should be safe. Check state before changing it.
3. **Log everything.** What was changed, by whom, when, and why (ticket number).
4. **No secrets in code.** Use a vault, managed identity or certificate auth.
5. **Least privilege.** The app registration or service account gets only the permissions the script needs.

---

## 1. Talking to Microsoft Graph from Python

Most Entra ID / Microsoft 365 tasks go through Graph. Use **MSAL** with an app registration and certificate (or client secret from a vault):

```python
import msal, requests

app = msal.ConfidentialClientApplication(
    client_id=CLIENT_ID,
    authority=f"https://login.microsoftonline.com/{TENANT_ID}",
    client_credential={"thumbprint": THUMBPRINT, "private_key": open(KEY_PATH).read()},
)
token = app.acquire_token_for_client(scopes=["https://graph.microsoft.com/.default"])["access_token"]
H = {"Authorization": f"Bearer {token}"}

def graph(path, **params):
    url = f"https://graph.microsoft.com/v1.0{path}"
    while url:
        r = requests.get(url, headers=H, params=params, timeout=30)
        r.raise_for_status()
        data = r.json()
        yield from data.get("value", [data])
        url, params = data.get("@odata.nextLink"), None
```

That `graph()` helper handles paging, which is the thing people forget, so the script quietly processes only the first 100 users.

---

## 2. User triage in one command

When an alert names a user, analysts need the same facts every time:

```python
def triage(upn):
    u = next(graph(f"/users/{upn}", **{"$select": "displayName,jobTitle,department,accountEnabled,onPremisesSyncEnabled"}))
    mgr = next(graph(f"/users/{upn}/manager", **{"$select": "displayName,mail"}), {})
    methods = [m["@odata.type"].split(".")[-1] for m in graph(f"/users/{upn}/authentication/methods")]
    roles = [r.get("displayName") for r in graph(f"/users/{upn}/memberOf") if r["@odata.type"].endswith("directoryRole")]
    return {"user": u, "manager": mgr.get("mail"), "mfa_methods": methods, "admin_roles": roles}
```

Paste the output into the ticket and the first 10 minutes of every investigation become 10 seconds.

---

## 3. Containment: disable and revoke sessions

```python
def contain(upn, ticket, dry_run=True):
    actions = [("PATCH", f"/users/{upn}", {"accountEnabled": False}),
               ("POST", f"/users/{upn}/revokeSignInSessions", None)]
    for method, path, body in actions:
        log.info("ticket=%s %s %s dry_run=%s", ticket, method, path, dry_run)
        if not dry_run:
            r = requests.request(method, f"https://graph.microsoft.com/v1.0{path}", headers=H, json=body, timeout=30)
            r.raise_for_status()
```

For hybrid accounts, disabling in Entra isn't enough. The next sync can re-enable it, and on-prem access still works. Disable in AD too:

```powershell
Disable-ADAccount -Identity jdoe
Set-ADUser jdoe -Description "Disabled $(Get-Date -f yyyy-MM-dd) per INC0012345"
```

---

## 4. Lockout investigation with PowerShell

```powershell
$pdc = (Get-ADDomain).PDCEmulator
Get-WinEvent -ComputerName $pdc -FilterHashtable @{LogName='Security'; Id=4740; StartTime=(Get-Date).AddHours(-24)} |
  ForEach-Object { [pscustomobject]@{
      Time   = $_.TimeCreated
      User   = $_.Properties[0].Value
      Caller = $_.Properties[1].Value } } |
  Sort-Object Time -Descending
```

The caller computer tells you where to look next. Wrap this in a function the helpdesk can run, and most lockout tickets get solved without escalation.

---

## 5. Bulk hygiene jobs

Scheduled scripts that report (and with approval, fix):

- **Stale accounts**: enabled users with no sign-in in 90 days (Graph `signInActivity`)
- **Users without MFA**: no registered strong methods
- **Privileged role members** that aren't PIM-eligible
- **Service accounts without owners**
- **Guests with no sign-in** in 90 days

```python
stale = [u for u in graph("/users", **{"$select": "userPrincipalName,signInActivity,accountEnabled", "$top": 999})
         if u.get("accountEnabled") and
            (u.get("signInActivity") or {}).get("lastSignInDateTime", "1970") < CUTOFF]
```

Output goes to a CSV attached to a ticket, and an owner approves the cleanup.

---

## 6. IOC enrichment

```python
def enrich_ip(ip):
    r = requests.get("https://api.abuseipdb.com/api/v2/check",
                     headers={"Key": ABUSE_KEY, "Accept": "application/json"},
                     params={"ipAddress": ip, "maxAgeInDays": 90}, timeout=15)
    d = r.json()["data"]
    return {"ip": ip, "score": d["abuseConfidenceScore"], "isp": d.get("isp"), "country": d.get("countryCode")}
```

Batch it, cache results, and respect rate limits. Better still, move it into your SOAR platform so every alert gets it automatically.

---

## Where scripts should go next

Scripts are a great start, but they live on someone's laptop. As they prove useful:

- Put them in **Git** with code review.
- Run them from **Azure Functions, Logic Apps or a SOAR platform** with managed identity, not a personal account.
- Add **monitoring**: alert when a scheduled job fails.

The goal isn't to replace analysts. It's to make the repetitive 80% instant so they can spend their time on the 20% that needs a human.
