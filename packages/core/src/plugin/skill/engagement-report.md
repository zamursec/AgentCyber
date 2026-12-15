<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts. The body below becomes the skill's
  content.
-->

# Engagement Report

Use this skill to turn confirmed findings into a deliverable: a pentest
report, a bug-bounty submission, a red-team debrief, or an internal security
ticket. Keep it factual, reproducible, and free of customer data.

## Structure

```markdown
# <Target> - Security Assessment

- Date:
- Scope:
- Tester:
- Authorization:

## Executive Summary

Two or three paragraphs for a non-technical reader: what was tested, the
overall risk, the most serious themes, and what to do first.

## Findings at a glance

| # | Title | Severity | Status |
| --- | --- | --- | --- |
| 1 | IDOR in /api/invoices | High | Confirmed |
| 2 | Verbose stack traces | Low | Confirmed |

## Findings

### 1. <Title>

- **Severity:** High (CVSS 8.1 `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N`)
- **Affected asset:** https://app.example.com/api/invoices/123
- **Preconditions:** any authenticated user
- **Status:** confirmed

**Description.** One paragraph on the weakness.

**Impact.** What an attacker gains, in concrete terms: cross-tenant invoice
download, full account takeover, RCE as the web user.

**Reproduction.**
1. Log in as user A and open invoice 1001.
2. Send the request below with invoice 1002, owned by user B.
```http
GET /api/invoices/1002 HTTP/1.1
Host: app.example.com
Cookie: session=...
```
3. The response contains user B's billing data.

**Evidence.** The relevant request and response, trimmed to the lines that
matter. Redact tokens and personal data.

**Remediation.** The specific fix, with code when useful: enforce the
ownership check server-side, parameterize the query, validate the upload.

**References.** CWE-639, OWASP API1:2023.
```

## Severity

Use CVSS 3.1 or 4.0 consistently, or a simple rubric if the client has one:

- **Critical** - unauthenticated RCE, auth bypass to admin, mass data exposure.
- **High** - privilege escalation, cross-tenant read/write, stored XSS in an admin flow.
- **Medium** - limited IDOR, SSRF with partial reach, CSRF on sensitive actions.
- **Low** - info leaks, missing headers with a real consequence, self-XSS.
- **Info** - hardening notes with no exploit path.

Explain the severity in one sentence next to the score. Do not inflate a
finding to make the report look better.

## Bug-Bounty Submissions

- Title: `<endpoint or feature>: <weakness> leads to <impact>`.
- Start with the summary and impact, then the steps, then the request and
  response.
- Use the program's own template and severity scale.
- Attach a short video or a `curl` transcript when the app is stateful.
- Never include other users' data; stop at the first record you can read.

## Hygiene

- Redact secrets, tokens, session cookies, emails, and names of real people.
- Mark each finding as `confirmed`, `hypothesis`, or `out of scope`.
- List what you did not test, so the reader knows the report's edges.
- Include the cleanup you performed (test accounts, uploaded shells, files).
