# Security Reviewing an MCP Server Before It Touches Production

The Model Context Protocol (MCP) is quickly becoming the standard way to connect AI assistants and agents to real systems: ticketing, code repos, databases, ITSM platforms. An MCP server exposes **tools** (actions) and **resources** (data) that a model can use.

That's powerful, and it's a new kind of privileged integration. I recently reviewed an MCP server for an ITSM platform before rollout and added controls. Here's the review checklist I use now.

---

## Why MCP needs a security review

An MCP server is effectively an API that an LLM drives. That combines two risks:

1. **Classic integration risk**: credentials, scopes, logging, input validation.
2. **LLM-specific risk**: the "user" making requests is a model that can be manipulated by content it reads (prompt injection).

If an MCP server has write access to your ITSM platform and the model reads a ticket containing hidden instructions, the model might act on them. The server's design decides how bad that can get.

---

## The review checklist

### 1. Inventory the tools
List every tool the server exposes, with:

- What it does (read / create / update / delete)
- Which backend permissions it needs
- What data it can return

Most servers expose more than the use case needs. **Disable everything that isn't needed.** Start read-only.

### 2. Authentication and identity
- How does the server authenticate to the backend? A shared admin service account is the worst case.
- Prefer **per-user delegated auth** (OAuth) so actions run as the actual user, with their permissions.
- If a service account is unavoidable, give it the minimum roles and scopes.
- **No token passthrough**: the server shouldn't accept arbitrary tokens from the client and forward them. That creates confused-deputy problems.

### 3. Authorization per tool
Even with valid auth, should *this* user be able to call *this* tool on *this* record? Check that authorization happens on the server, not just in the client's prompt.

### 4. Human confirmation for writes
Any tool that changes state (update ticket, close incident, change assignment) should require **explicit user confirmation** in the client before it runs. Many MCP clients support this. Make it required for anything destructive.

### 5. Prompt injection exposure
- Which tools return **user-controlled text** (ticket descriptions, comments, emails)? That text can carry instructions.
- Does the client clearly separate tool output from instructions?
- What's the worst a successful injection could do with the tools available? If the answer is "read some tickets," fine. If it's "close every P1," fix the design.

### 6. Tool descriptions (tool poisoning)
The model reads tool names and descriptions to decide what to call. A malicious or compromised server can hide instructions in those descriptions. For third-party servers:

- Review the descriptions and pin the version.
- Re-review after updates.
- Prefer servers from the vendor or ones you build yourself.

### 7. Input validation
Treat model-generated parameters like any untrusted input: validate types, lengths, allowed values and IDs. Don't build backend queries by concatenating strings the model produced.

### 8. Data exposure
- Does the tool return whole records when the use case needs three fields? Trim responses.
- Are secrets, credentials or sensitive personal data in the returned fields? Mask them.
- Where does the data go after? Check the AI provider's retention terms.

### 9. Logging and monitoring
Log every tool call: user, tool, parameters, result status, timestamp. Send logs to the SIEM. Alert on:

- Unusual volume (bulk reads)
- Write calls outside normal patterns
- Calls to disabled or unexpected tools

### 10. Rate limits and kill switch
Rate limit per user and per tool. Have a way to disable the server, or specific tools, instantly.

### 11. Transport and deployment
- Local (stdio) servers run with the user's privileges on their machine. Know which ones users install.
- Remote servers need TLS, proper auth, and normal hardening and patching.
- Keep an inventory of approved MCP servers, like you do for browser extensions or OAuth apps.

---

## What I usually recommend

1. Start with **read-only** tools and a narrow scope.
2. **Delegated user auth** instead of a shared service account.
3. **Confirmation required** for every write tool.
4. **Logging to the SIEM** from day one.
5. **An approved-servers list** with owners and review dates.
6. **Re-review** when tools are added or the server version changes.

MCP is a great way to make AI assistants useful. It's also a new path into your systems, so review it like any other privileged integration, with prompt injection as part of the threat model.
