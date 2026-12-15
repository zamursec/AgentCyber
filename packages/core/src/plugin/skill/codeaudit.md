<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts. The body below becomes the skill's
  content.
-->

# Source Code Audit

Use this skill to review a codebase for security defects: a repository the
user owns, a dependency, or a target provided for an authorized engagement.
The goal is a small set of confirmed, explained findings, not a list of
suspicious greps.

## Workflow

1. **Understand the app.** Read the README, the entry points, the routing, and
   the data model before judging anything. Write a five-line summary of what
   it does and who can reach what.
2. **Find the boundaries.** HTTP handlers, CLI parsers, message consumers,
   file readers, deserializers, template renderers, database queries. These
   are where untrusted input enters.
3. **Track taint.** For each source, follow the value to a sink. Record the
   path: `source -> transform -> sink`. Only report a finding when you can
   name the whole path.
4. **Check authorization separately.** Missing `if user can access X` checks
   are the most common real bug and rarely show up in greps.
5. **Confirm.** Write a tiny test, a request, or a reasoning chain that shows
   the issue is reachable. A comment is not proof; a stack trace or a failing
   assertion is.

## Sources to Sinks

| Language | Sources | Dangerous sinks |
| --- | --- | --- |
| TypeScript/JS | `req.body`, `searchParams`, `headers`, `fs.readFile` | `eval`, `new Function`, `child_process.exec`, `innerHTML`, `db.query` with concatenation, `path.join(root, input)` |
| Python | `request.args`, `sys.argv`, `input()` | `eval`, `exec`, `pickle.loads`, `yaml.load`, `subprocess(shell=True)`, `os.system`, raw SQL |
| Go | `r.URL.Query()`, `r.FormValue`, `io.Reader` | `exec.Command`, `template.HTML`, `filepath.Join` without a prefix check, `database/sql` string building |
| Rust | `serde` deserialization, `args` | `unsafe`, `Command`, `from_str_radix` mismatches, path joins |
| PHP | `$_GET`, `$_POST`, `$_FILES` | `include`, `system`, `unserialize`, `eval`, `mysql_query` |

Useful greps as a starting point, never as the conclusion:

```sh
rg -n "eval\(|exec\(|spawn\(|child_process|innerHTML|dangerouslySetInnerHTML" --type ts
rg -n "SELECT .*\+|query\(.*\$|execute\(.*\{" --type ts --type py
rg -n "pickle|yaml\.load|unserialize|fromString\(" 
rg -n "verify.?=|alg.?none|createDecipher|md5\(|sha1\("
rg -n "TODO|FIXME|HACK|XXX|insecure|disable.?cert|rejectUnauthorized" 
```

## Beyond Injection

- **Secrets** - committed keys, tokens in history (`git log -p -S "AKIA"`),
  `.env` files, defaults in config.
- **Crypto** - ECB, static IVs, MD5/SHA1 for passwords, home-made crypto,
  `Math.random` for tokens.
- **Auth** - password comparison with `==`, missing rate limits, JWT
  verification mistakes, session IDs in URLs.
- **Deserialization and parsers** - `pickle`, `yaml.load`, Java `readObject`,
  XML parsers with external entities enabled.
- **Dependencies** - outdated packages with known CVEs; check the lockfile
  version against the advisory database.
- **File system** - zip slip, path joins without a prefix check, world-writable
  temp files, symlink following.
- **Concurrency** - TOCTOU, check-then-act on balances and quotas.

## Output

```markdown
### [SEVERITY] <short title>
- Location: src/api/items.ts:42
- Source: GET /api/items/:id -> params.id
- Sink: db.query(`SELECT * FROM items WHERE id = ${id}`)
- Why it matters: any user can read another tenant's rows
- Proof: request/response or failing test
- Fix: parameterized query + a tenant check
```

Sort by severity, keep the evidence short, and mark anything unconfirmed as
`hypothesis` instead of mixing it with confirmed findings. Hand the list to
`engagement-report` for the final deliverable.
