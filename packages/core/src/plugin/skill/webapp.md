<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts. The body below becomes the skill's
  content.
-->

# Web Application Testing

Use this skill when the target is a web app, an API, or a web-facing service.
Assume the engagement is authorized; if that is not clear, go back to
`redteam` and confirm scope first.

## Map the Surface

- Crawl with a browser or `curl` and record every route, parameter, header,
  cookie, and JSON field.
- Read the JavaScript bundles: API routes, feature flags, hidden endpoints,
  hardcoded keys. `grep -oE '"/api/[^"]+"' app.js | sort -u`.
- Look for `/api`, `/graphql`, `/openapi.json`, `/swagger`, `/actuator`,
  `/.well-known/`, source maps (`*.js.map`).
- Note the stack: framework, server, CDN, WAF (`Server`, `X-Powered-By`,
  cookies, error pages).

## Authentication and Session

- Default and weak credentials on login, admin, and setup pages.
- Password reset: token entropy, reuse, host-header injection in the link,
  user enumeration through different responses.
- JWT: `alg: none`, weak HMAC secret, `kid` injection, missing signature
  check, long-lived tokens without revocation.
- Session fixation, cookies without `HttpOnly`/`Secure`/`SameSite`, logout
  that does not invalidate server-side.
- MFA bypass: response manipulation, code reuse, missing rate limit.

## Access Control

Highest yield in almost every app:

- IDOR: swap an object ID in a request that you own for one you do not.
  ```sh
  curl -s -H "Authorization: Bearer $TOKEN" https://target/api/user/1001
  curl -s -H "Authorization: Bearer $TOKEN" https://target/api/user/1002
  ```
- Forced browsing to admin routes while logged in as a normal user.
- HTTP method and header tricks: `X-Original-URL`, `X-Rewrite-URL`,
  `X-Forwarded-For: 127.0.0.1`, `X-User-Id`, changing `GET` to `POST`/`PUT`.
- Tenant isolation: two accounts in different organizations.

## Injection

Test one parameter at a time and always compare with a baseline response.

- **SQLi** - `'`, `"`, `' OR 1=1-- -`, numeric `1 AND 1=1` vs `1 AND 1=2`,
  then `sqlmap -r req.txt --batch --level 3` only if the manual signal is clear.
- **XSS** - `"><img src=x onerror=alert(1)>`, `javascript:alert(1)` in links,
  JSON reflection with the wrong content type. Prefer a benign `alert` or a
  unique marker over a weaponized payload.
- **SSTI** - `{{7*7}}`, `${7*7}`, `<%= 7*7 %>`; a returned `49` is a strong lead.
- **SSRF** - swap a URL parameter for `http://127.0.0.1:80`,
  `http://169.254.169.254/latest/meta-data/`, `file:///etc/passwd`, and your
  own collaborator host to see the request arrive.
- **Command injection** - `; id`, `| id`, `$(id)`, backticks, newline.
- **Path traversal / LFI** - `../../../../etc/passwd`, encoded variants,
  `php://filter/convert.base64-encode/resource=index.php`.
- **XXE** - an entity pointing at a local file or your collaborator host.
- **Deserialization** - note the language and library; do not fire a gadget
  chain you cannot explain.
- **Template and mass assignment** - add role, `is_admin`, or price fields to
  JSON bodies.

## Files and Logic

- Upload: extension and content-type checks, `.php`, `.jsp`, `.svg` with
  script, zip slip, path in the filename.
- Race conditions: send the same one-time action in parallel and see whether
  it applies twice (coupon, withdrawal, invite).
- Price, quantity, and currency tampering; negative values.
- Open redirect and host-header poisoning.

## Evidence

For each confirmed finding capture the exact request and response:

```sh
curl -si -H "Cookie: session=$SESSION" "https://target/api/item/1" | tee notes/idor-1.http
```

Record the preconditions (account, role, data), the impact in one sentence,
and the least harmful proof. Then use `engagement-report` for the write-up.
