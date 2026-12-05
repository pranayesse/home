/**
 * blog-data.js
 * ============
 * Add your blog posts here. Each post needs a corresponding markdown file
 * at posts/<slug>.md
 *
 * Fields:
 *   slug       – URL-safe ID, must match filename in /posts/
 *   title      – Post title (make it keyword-rich for SEO)
 *   date       – Display date, e.g. "Mar 2025"
 *   readTime   – Estimated read time, e.g. "5 min read"
 *   domain     – Primary security domain (used for filtering and domain-map links)
 *                Options:
 *                  Defense:    'detection' | 'threat-hunting' | 'incident-response' |
 *                              'forensics' | 'malware-analysis' | 'iam-pam' |
 *                              'endpoint' | 'network' | 'vulnerability'
 *                  Offense:    'red-team' | 'osint' | 'ctf' | 'web-security' | 'privesc'
 *                  Governance: 'grc' | 'compliance' | 'cloud' | 'architecture'
 *                  Cross-cut:  'automation' | 'general'
 *   type       – Content type (drives type-filter on blog page)
 *                'til'      – Quick thing you learned (under 500 words is fine)
 *                'teardown' – How a tool works + how you use it
 *                'writeup'  – CTF room or challenge walkthrough
 *                'research' – Deep dive or threat analysis
 *   difficulty – Audience level: 'beginner' | 'intermediate' | 'advanced'
 *   tags       – Array of searchable tag strings
 *   excerpt    – 1-2 sentences shown on listing cards and used as meta description
 */

var BLOG_POSTS = [
  {
    slug:       'sentinel-kql-suspicious-authentication-hunting',
    title:      'Hunting Suspicious Authentication in Microsoft Sentinel with KQL',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'threat-hunting',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['KQL', 'Microsoft Sentinel', 'Threat Hunting', 'Entra ID', 'Detection Engineering'],
    excerpt:    'Six identity hunts in KQL: password spray, MFA fatigue, impossible travel, first-time countries, legacy auth and post-compromise persistence, and how to turn each into a Sentinel detection.'
  },
  {
    slug:       'splunk-spl-windows-event-id-hunting',
    title:      'The Windows Event IDs Every Identity Threat Hunter Should Know (with SPL)',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'threat-hunting',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Splunk', 'SPL', 'Windows Event Logs', 'Kerberos', 'Threat Hunting'],
    excerpt:    'A reference of the Windows Security event IDs that matter for identity attacks (logons, lockouts, Kerberoasting, group changes, DCSync, log clearing) with SPL hunts for each.'
  },
  {
    slug:       'okta-system-log-identity-threat-hunting',
    title:      'Hunting Identity Threats in the Okta System Log',
    date:       'Dec 2026',
    readTime:   '3 min read',
    domain:     'threat-hunting',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Okta', 'Threat Hunting', 'MFA Fatigue', 'Session Hijacking', 'Identity'],
    excerpt:    'How to hunt password spray, MFA fatigue, impossible travel and session hijacking in the Okta System Log, with the event types and fields that matter.'
  },
  {
    slug:       'defender-for-identity-tuning',
    title:      'Tuning Microsoft Defender for Identity So It Catches Attacks, Not Scanners',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'detection',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Defender for Identity', 'Active Directory', 'Detection Engineering', 'Honeytokens', 'Kerberoasting'],
    excerpt:    'Deploying and tuning Microsoft Defender for Identity: full sensor coverage, narrow exclusions for scanners, honeytokens, sensitive groups and advanced hunting.'
  },
  {
    slug:       'identity-incident-response-containment',
    title:      'Containing an Identity Compromise: A Step-by-Step Playbook',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'incident-response',
    type:       'research',
    difficulty: 'intermediate',
    tags:       ['Incident Response', 'Entra ID', 'Active Directory', 'Account Compromise', 'Playbook'],
    excerpt:    'A step-by-step playbook for containing a compromised account in a hybrid AD and Entra ID environment, and why the order of operations matters.'
  },
  {
    slug:       'llm-triage-agent-privileged-access-alerts',
    title:      'Building an LLM Triage Agent for Privileged Access Alerts (Safely)',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'automation',
    type:       'research',
    difficulty: 'advanced',
    tags:       ['LLM', 'Claude API', 'AI Agents', 'Prompt Injection', 'SOC Automation'],
    excerpt:    'Designing an LLM agent that gathers context for privileged access alerts and suggests a disposition, with read-only tools, human approval, audit logging and a kill switch.'
  },
  {
    slug:       'securing-mcp-servers-review',
    title:      'Security Reviewing an MCP Server Before It Touches Production',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'architecture',
    type:       'research',
    difficulty: 'advanced',
    tags:       ['MCP', 'AI Security', 'Prompt Injection', 'Least Privilege', 'Secure Design'],
    excerpt:    'A security review checklist for Model Context Protocol servers: tool inventory, delegated auth, write confirmations, prompt injection, tool poisoning and logging.'
  },
  {
    slug:       'tines-alert-enrichment-deduplication',
    title:      'Building Alert Enrichment and Deduplication Workflows in Tines',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'automation',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Tines', 'SOAR', 'Alert Enrichment', 'Jira', 'SOC Automation'],
    excerpt:    'Building a Tines pipeline that normalizes, deduplicates and enriches SIEM and EDR alerts before opening one clear Jira ticket, with human approval for response actions.'
  },
  {
    slug:       'ldap-signing-channel-binding',
    title:      'Enforcing LDAP Signing and Channel Binding Without Breaking Everything',
    date:       'Dec 2026',
    readTime:   '3 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Active Directory', 'LDAP', 'NTLM Relay', 'Hardening', 'Windows Server'],
    excerpt:    'How to find unsigned LDAP clients with events 2887, 2889 and 3039, fix them, and enforce LDAP signing and channel binding in rings without breaking production.'
  },
  {
    slug:       'disabling-ntlmv1-legacy-tls',
    title:      'Disabling NTLMv1 and Legacy TLS: A Practical Playbook',
    date:       'Dec 2026',
    readTime:   '3 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['NTLM', 'TLS', 'Hardening', 'Active Directory', 'Windows Server'],
    excerpt:    'An audit-first playbook for disabling NTLMv1 and TLS 1.0/1.1: finding what still uses them, fixing the offenders, and enforcing safely.'
  },
  {
    slug:       'adcs-internal-pki-hygiene',
    title:      'Your Internal CA Is Tier 0: ADCS Hygiene for Defenders',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'research',
    difficulty: 'advanced',
    tags:       ['ADCS', 'PKI', 'Certificates', 'Active Directory', 'Tier 0'],
    excerpt:    'Treating Active Directory Certificate Services as tier 0: ESC-style template misconfigurations, strong certificate mapping, revocation, inventory and issuance auditing.'
  },
  {
    slug:       'ad-forest-trusts-security',
    title:      'Forest Trusts Without the Backdoor: Securing Multi-Forest Active Directory',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'research',
    difficulty: 'advanced',
    tags:       ['Active Directory', 'Forest Trusts', 'SID Filtering', 'Kerberos', 'Multi-Forest'],
    excerpt:    'How to secure multi-forest Active Directory: inventorying trusts, SID filtering, selective authentication, TGT delegation and the events to monitor.'
  },
  {
    slug:       'windows-laps-rollout',
    title:      'Rolling Out Windows LAPS: Killing the Shared Local Admin Password',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'beginner',
    tags:       ['Windows LAPS', 'Active Directory', 'Lateral Movement', 'Hardening', 'Intune'],
    excerpt:    'Rolling out Windows LAPS to give every device a unique, rotating local admin password, with tight reader permissions and retrieval monitoring.'
  },
  {
    slug:       'ad-replication-troubleshooting-repadmin-dcdiag',
    title:      'Troubleshooting Active Directory Replication with repadmin and dcdiag',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Active Directory', 'repadmin', 'dcdiag', 'DNS', 'Windows Server'],
    excerpt:    'A practical workflow for finding and fixing Active Directory replication failures with repadmin and dcdiag, from DNS and time sync to lingering objects.'
  },
  {
    slug:       'ad-security-assessment-purple-knight',
    title:      'Assessing Active Directory Security with Purple Knight (and What to Fix First)',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Purple Knight', 'Active Directory', 'BloodHound', 'PingCastle', 'Assessment'],
    excerpt:    'Running an Active Directory security assessment with Purple Knight and deciding what to fix first: the findings that lead directly to domain compromise.'
  },
  {
    slug:       'conditional-access-risk-based-authentication',
    title:      'Conditional Access and Risk-Based Authentication That Doesn\'t Lock Everyone Out',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Conditional Access', 'Entra ID Protection', 'MFA', 'Zero Trust', 'Entra ID'],
    excerpt:    'A baseline set of Conditional Access policies, risk-based sign-in and user risk policies, break-glass accounts, and the mistakes that lock everyone out.'
  },
  {
    slug:       'privileged-identity-management-jit',
    title:      'Just-in-Time Admin with Entra Privileged Identity Management',
    date:       'Dec 2026',
    readTime:   '3 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['PIM', 'Entra ID', 'Just-in-Time', 'Privileged Access', 'Zero Trust'],
    excerpt:    'Setting up Entra Privileged Identity Management for zero standing admin access: eligible roles, activation rules, approvals, monitoring and access reviews.'
  },
  {
    slug:       'entra-connect-sync-errors-lockouts',
    title:      'Entra Connect Sync Errors and Lockout Spikes: Root-Causing Hybrid Identity Problems',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Entra Connect', 'Hybrid Identity', 'Active Directory', 'Account Lockout', 'Troubleshooting'],
    excerpt:    'Root-causing Entra Connect sync errors (duplicate attributes, soft-match failures, deletion thresholds) and tracing account lockout spikes across hybrid identity.'
  },
  {
    slug:       'adfs-to-entra-id-sso-migration',
    title:      'Migrating SSO from ADFS to Entra ID: A Field Guide',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['ADFS', 'Entra ID', 'SAML', 'SSO', 'Migration'],
    excerpt:    'A field guide to moving application SSO from AD FS to Entra ID: inventory, classification, app-by-app cutover, moving authentication off AD FS, and decommissioning.'
  },
  {
    slug:       'entra-b2b-cross-tenant-access',
    title:      'B2B Collaboration and Cross-Tenant Access Settings, Explained',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['Entra ID', 'B2B', 'Cross-Tenant Access', 'Guest Users', 'External Identities'],
    excerpt:    'Inbound vs outbound cross-tenant access, trusting partner MFA, guest invite settings, Conditional Access for guests, and keeping the guest lifecycle under control.'
  },
  {
    slug:       'passwordless-rollout-lessons',
    title:      'Rolling Out Passwordless Authentication: What Actually Works',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'research',
    difficulty: 'intermediate',
    tags:       ['Passwordless', 'FIDO2', 'Windows Hello for Business', 'Passkeys', 'Entra ID'],
    excerpt:    'Lessons from a passwordless rollout: picking phishing-resistant methods, Windows Hello cloud Kerberos trust, FIDO2 for admins, Temporary Access Pass onboarding and enforcement.'
  },
  {
    slug:       'sailpoint-access-certifications-jml',
    title:      'Access Certifications That Actually Remove Access: Lessons from Running SailPoint Campaigns',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'iam-pam',
    type:       'research',
    difficulty: 'intermediate',
    tags:       ['SailPoint', 'Identity Governance', 'Access Reviews', 'JML', 'Service Accounts'],
    excerpt:    'How to make SailPoint access certifications remove real access: focused campaigns, fighting rubber-stamping, verifying revocation, JML, SoD and service account ownership.'
  },
  {
    slug:       'cloud-iam-audit-logs-aws-gcp',
    title:      'Investigating Identity Activity in AWS CloudTrail and GCP Audit Logs',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'cloud',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['AWS', 'CloudTrail', 'GCP', 'Cloud Audit Logs', 'Cloud IAM'],
    excerpt:    'The AWS CloudTrail and GCP Cloud Audit Logs events that matter for identity, with Athena and Logs Explorer queries and a cloud investigation workflow.'
  },
  {
    slug:       'google-workspace-hardening-startup-security',
    title:      'Security Quick Wins for a Growing Company: Google Workspace, Cloud IAM and a VPN',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'cloud',
    type:       'teardown',
    difficulty: 'beginner',
    tags:       ['Google Workspace', 'AWS', 'VPN', 'PCI DSS', 'Hardening'],
    excerpt:    'Security quick wins for a growing company: hardening Google Workspace, locking down AWS IAM, building an identity-tied VPN, and a word on PCI DSS scope.'
  },
  {
    slug:       'sccm-task-sequences-secure-endpoint-baseline',
    title:      'Secure by Build: SCCM Task Sequences with BitLocker and Security Baselines',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'endpoint',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['SCCM', 'BitLocker', 'Security Baselines', 'Intune', 'Endpoint'],
    excerpt:    'Building SCCM task sequences that ship every Windows device encrypted, baselined, patched and protected by EDR before anyone logs in.'
  },
  {
    slug:       'grc-control-walkthroughs-rcsa',
    title:      'Control Walkthroughs and RCSA: A Security Engineer\'s Guide to Audits',
    date:       'Dec 2026',
    readTime:   '4 min read',
    domain:     'grc',
    type:       'research',
    difficulty: 'beginner',
    tags:       ['GRC', 'RCSA', 'ISO 27001', 'SOC 2', 'Audit'],
    excerpt:    'A security engineer\'s guide to audits: control walkthroughs, design vs operating effectiveness, good evidence, RCSA, frameworks and change management.'
  },
  {
    slug:       'metadata-as-identity-support-social-engineering',
    title:      'When Support Asks "What Device Are You On?" — That\'s Not Identity Verification',
    date:       'May 2026',
    readTime:   '6 min read',
    domain:     'red-team',
    type:       'research',
    difficulty: 'beginner',
    tags:       ['Social Engineering', 'Account Takeover', 'Canary Tokens', 'Support Channels', 'Identity Verification'],
    excerpt:    'Spotify\'s support flow once let you update a recovery email after verifying device metadata — details that are observable, not secret. A look at why "things you know about the account" is a weaker identity check than it sounds.'
  },
  {
    slug:       'password-reset-identity-problem',
    title:      'Password Resets Are Broken — And It\'s Not the User\'s Fault',
    date:       'May 2026',
    readTime:   '5 min read',
    domain:     'red-team',
    type:       'research',
    difficulty: 'beginner',
    tags:       ['Social Engineering', 'Password Reset', 'Identity Verification', 'Helpdesk Security', 'Authentication'],
    excerpt:    'Most helpdesk password reset flows treat "user provided an email address" as proof of identity. It isn\'t. A breakdown of why the email-as-identity assumption is fundamentally broken and what proper verification actually requires.'
  },
  {
    slug:       'crowdstrike-threat-hunting-queries',
    title:      'Threat Hunting with CrowdStrike: Query Patterns That Actually Find Threats',
    date:       'Feb 2025',
    readTime:   '8 min read',
    domain:     'detection',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['CrowdStrike', 'Threat Hunting', 'EDR', 'Falcon', 'Detection Engineering'],
    excerpt:    'A practical guide to writing effective CrowdStrike Event Search queries for hunting lateral movement, C2 beaconing, and privilege escalation in enterprise environments.'
  },
  {
    slug:       'cyberark-pam-security-monitoring',
    title:      'Monitoring Privileged Access: What CyberArk Alerts You Should Never Ignore',
    date:       'Jan 2025',
    readTime:   '6 min read',
    domain:     'iam-pam',
    type:       'teardown',
    difficulty: 'intermediate',
    tags:       ['CyberArk', 'PAM', 'Incident Response', 'IAM', 'Privileged Access'],
    excerpt:    'Based on real-world SOC experience — the CyberArk PAM alert patterns that signal serious threats and the triage steps to handle them fast.'
  },
  {
    slug:       'python-soc-automation',
    title:      'Automating SOC Workflows with Python: Practical Scripts for Analysts',
    date:       'Nov 2024',
    readTime:   '10 min read',
    domain:     'automation',
    type:       'teardown',
    difficulty: 'beginner',
    tags:       ['Python', 'Automation', 'SOC', 'Power Automate', 'Scripting'],
    excerpt:    'A walkthrough of the automation scripts that halved ticket processing time and reduced manual triage — practical Python patterns any analyst can adapt.'
  },
];
