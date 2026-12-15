<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts. The body below becomes the skill's
  content.
-->

# Red Team Engagement

Use this skill for authorized offensive-security work: a pentest, a red-team
exercise, a bug-bounty target, a CTF, or a lab machine. It is the umbrella
workflow; `recon`, `webapp`, `codeaudit` and `engagement-report` cover the
individual phases in more depth.

## Before Anything Else

1. Confirm the authorization. The user must own the target or hold written
   permission for it (scope document, bug-bounty program, engagement letter,
   lab/CTF environment).
2. Write down the scope: domains, IP ranges, accounts, source repositories,
   and anything explicitly out of scope. If the boundary is unclear, ask.
3. If the target looks like real third-party infrastructure and the user has
   not shown authorization, stop and ask. Do not scan, brute-force, or
   exploit it.
4. Prefer a local copy or a lab replica when the goal is learning or coding.

Never paste live credentials, customer data, or full logs into files that may
be committed. Keep engagement output in a working directory the user controls.

## Methodology

Move in this order and keep notes as you go:

1. **Recon** - what is there? Domains, hosts, open ports, services, versions,
   technologies, exposed repositories, leaked credentials in public sources.
2. **Map** - what can I touch? Entry points, authentication flows, API
   surface, file uploads, integrations, roles and tenants.
3. **Hypothesize** - what is likely broken and why? Tie each idea to a
   concrete weakness class (auth bypass, IDOR, injection, SSRF, deserialization,
   race, path traversal, secret exposure).
4. **Validate** - prove the hypothesis with the least intrusive test that
   still gives a clear signal. Read, do not delete. Use your own account or
   test data whenever possible.
5. **Chain** - can a low-severity finding be combined with another one to
   escalate impact? Note the chain explicitly.
6. **Document** - capture request/response pairs, timestamps, the exact
   command, and the impact while it is fresh.
7. **Report** - hand off to `engagement-report` when the user wants the
   deliverable.

## Discipline

- One change at a time. Note what you changed and restore it afterwards.
- Rate-limit scans and automated tools. A downed service is an engagement
  failure, not a finding.
- No destructive payloads (`DROP TABLE`, `rm`, mass writes) unless the rules
  of engagement explicitly allow them and the user confirms.
- Stop at proof. A working read of one record, one reflected payload, or one
  bypassed check is enough evidence; do not harvest data.
- Clean up test accounts, uploaded files, and shells before finishing.

## Working in this repository

When the engagement target is a codebase, pair this skill with `codeaudit`:
read the code first, form hypotheses from the source, then test them against
a running instance. When the target is a URL or a host, pair it with `recon`
and `webapp`.

Keep a running notes file such as `notes/target.md` with:

```markdown
# <target>

- scope:
- credentials:
- started:

## Surface
- host:port - service - version

## Findings
### <title> - <severity>
- request:
- response:
- evidence:
- status: hypothesis | confirmed | reported
```
