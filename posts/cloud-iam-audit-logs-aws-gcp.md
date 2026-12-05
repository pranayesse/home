# Investigating Identity Activity in AWS CloudTrail and GCP Audit Logs

In the cloud, identity *is* the perimeter. There's no network edge to hide behind: if an attacker has valid keys or a session, they can call the same APIs your engineers do. That makes the cloud audit logs (AWS CloudTrail and GCP Cloud Audit Logs) the most important sources for cloud investigations.

These are the events and queries I use to monitor IAM and investigate incidents in both clouds.

---

## AWS: CloudTrail basics

- CloudTrail records API calls: who (`userIdentity`), what (`eventName`), where (`sourceIPAddress`, `awsRegion`), and the result (`errorCode`).
- Create an **organization trail** covering all accounts and regions, delivering to a locked-down S3 bucket in a separate logging account.
- Turn on log file validation, and protect the bucket from deletion.

### Events to watch

| Event | Why it matters |
|---|---|
| `ConsoleLogin` (root) | Root should almost never sign in |
| `ConsoleLogin` with `MFAUsed: No` | Console access without MFA |
| `CreateAccessKey` | New long-lived credentials (persistence) |
| `CreateUser`, `CreateLoginProfile` | New identities or console passwords |
| `AttachUserPolicy`, `PutUserPolicy`, `AttachRolePolicy` | Privilege changes |
| `UpdateAssumeRolePolicy` | Changing who can assume a role (backdoor) |
| `AssumeRole` from unusual principals/IPs | Lateral movement between accounts |
| `StopLogging`, `DeleteTrail`, `PutEventSelectors` | Defense evasion |
| `PutBucketPolicy`, `PutBucketAcl` | Data exposure |
| `GetSecretValue` at volume | Secret harvesting |

### Athena queries

Root activity:

```sql
SELECT eventtime, eventname, sourceipaddress, useragent
FROM cloudtrail_logs
WHERE useridentity.type = 'Root'
  AND eventtime > date_format(current_date - interval '7' day, '%Y-%m-%dT%H:%i:%sZ')
ORDER BY eventtime DESC;
```

Privilege escalation attempts:

```sql
SELECT eventtime, useridentity.arn, eventname, errorcode, sourceipaddress
FROM cloudtrail_logs
WHERE eventname IN ('AttachUserPolicy','PutUserPolicy','AttachRolePolicy','CreateAccessKey','UpdateAssumeRolePolicy')
ORDER BY eventtime DESC
LIMIT 200;
```

Lots of `AccessDenied` errors from one identity is a strong signal: someone is testing what a stolen key can do.

**GuardDuty** adds managed detections on top (credential use from unusual locations, crypto mining, instance credential exfiltration). Turn it on in every account and region.

---

## GCP: Cloud Audit Logs basics

GCP has several audit log types:

| Log | Default | Content |
|---|---|---|
| **Admin Activity** | Always on, free | Config and IAM changes |
| **Data Access** | **Off** for most services | Reads and data access |
| **System Event** | Always on | Google-initiated changes |
| **Policy Denied** | On | Requests denied by VPC Service Controls / org policy |

Turn on Data Access logs at least for sensitive services (IAM, Secret Manager, Cloud Storage buckets with sensitive data). Without them, you can't see who *read* something.

Export logs at the organization level with an **aggregated sink** to a separate project or your SIEM.

### Events to watch

| `protoPayload.methodName` | Why |
|---|---|
| `SetIamPolicy` | IAM binding changes, the main way privileges change |
| `google.iam.admin.v1.CreateServiceAccountKey` | New long-lived key (persistence) |
| `google.iam.admin.v1.CreateServiceAccount` | New identity |
| `GenerateAccessToken` / `signJwt` | Service account impersonation |
| `storage.setIamPermissions` | Bucket access changes |
| `DeleteSink`, `UpdateSink` | Defense evasion |

Logs Explorer query for IAM changes:

```
protoPayload.methodName="SetIamPolicy"
protoPayload.serviceData.policyDelta.bindingDeltas.action="ADD"
```

Service account key creation:

```
protoPayload.methodName="google.iam.admin.v1.CreateServiceAccountKey"
```

---

## A typical investigation

For lockout or lost-device incidents (common for cloud console users), and for "suspicious key use" alerts:

1. **Identify the principal**: IAM user/role (AWS) or user / service account (GCP).
2. **Timeline**: every API call by that principal in the window, sorted by time.
3. **Source**: IPs, user agents, regions. A CLI user agent from a new country is a lead.
4. **Changes made**: new keys, policies, users, roles, resources.
5. **Data touched**: needs Data Access logs (GCP) / data events (AWS S3, Lambda).
6. **Contain**: disable/delete the keys, revoke sessions (AWS: deny policy with `aws:TokenIssueTime`; GCP: disable the account or key), remove any persistence the attacker created.
7. **Root cause**: how did they get the credential? Leaked in code? Phished console session? Compromised CI pipeline?

---

## Preventive controls worth more than any alert

- **No long-lived access keys** for humans. Use SSO (IAM Identity Center / Workforce Identity Federation).
- **Org policies**: block service account key creation where possible (`iam.disableServiceAccountKeyCreation`), restrict regions.
- **SCPs** in AWS to stop disabling CloudTrail or leaving the organization.
- **MFA on root**, root credentials locked away, root alerts on any use.
- **Least-privilege roles** using access analysis tools (IAM Access Analyzer, GCP IAM Recommender).

In the cloud, the audit log is your crime scene. Make sure it's complete, protected, and searchable before you need it.
