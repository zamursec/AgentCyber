<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts. The body below becomes the skill's
  content.
-->

# Reconnaissance

Use this skill to map a target before testing it. Stay inside the agreed
scope and rate limits; a scan of an out-of-scope host is a real-world problem.

## Passive First

Public sources leave no trace on the target:

```sh
whois example.com
dig +short example.com A MX NS TXT
curl -s "https://crt.sh/?q=%25.example.com&output=json" | jq -r '.[].name_value' | sort -u
# Wayback, GitHub code search, and public S3 buckets often leak paths and keys
curl -s "http://web.archive.org/cdx/search/cdx?url=example.com*&output=json&fl=original&collapse=urlkey" | head
```

Also read: the target's own docs, a public repository, job postings
(technology hints), and certificate transparency for forgotten subdomains.

## Active Enumeration

Only after the scope is confirmed:

```sh
# subdomains
subfinder -d example.com -silent | httpx -silent -title -tech-detect -sc

# ports and services, start small
nmap -sV -sC -p- --min-rate 500 -oA notes/nmap example.com
nmap -sU --top-ports 50 example.com

# web fingerprint
whatweb -a 3 https://example.com

# directory and file discovery, tuned to the app
ffuf -u https://example.com/FUZZ -w /usr/share/wordlists/dirb/common.txt -mc all -fs 0
feroxbuster -u https://example.com -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt
```

Respect the engagement's rate limit. When in doubt, halve the concurrency.

## Per-Service Checks

- **HTTP/HTTPS** - title, server header, redirect chains, TLS certificate
  (SANs reveal other hosts), exposed `.git/`, `.env`, backups, `robots.txt`,
  `sitemap.xml`, source maps.
- **SSH/FTP/SMB/Redis/Mongo/Elasticsearch** - is it meant to be public? An
  unauthenticated datastore is usually a critical finding.
- **API gateways** - `/openapi.json`, `/swagger`, `/graphql`, `/health`.
- **Cloud storage** - bucket names from source or DNS; test listing, not
  brute force.

## Output

Keep the raw tool output in `notes/` and a short summary at the top:

```markdown
## Summary
- 12 subdomains, 3 live
- 10.0.0.5: 22, 80, 443, 6379 (redis, unauthenticated read)
- https://app.example.com - Next.js, /api/v1, /graphql

## Interesting next steps
1. redis on 10.0.0.5 - confirm read-only access
2. /graphql - introspection enabled?
```

Hand the surface map to `webapp` or `codeaudit` as the next phase.
