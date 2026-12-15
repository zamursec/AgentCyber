<div align="center">
  <img src="docs/assets/hero.png" alt="Nyxdeck" width="100%" />

  <h1>Nyxdeck</h1>

  <p><strong>Alat red team untuk pengujian keamanan</strong> — an agentic security workbench that lives in your terminal.</p>

  <p>
    <a href="https://github.com/zamursec/AgentCyber/actions/workflows/ci.yml"><img alt="ci" src="https://img.shields.io/github/actions/workflow/status/zamursec/AgentCyber/ci.yml?branch=main&label=ci&logo=github" /></a>
    <a href="https://github.com/zamursec/AgentCyber/releases/latest"><img alt="latest release" src="https://img.shields.io/github/v/release/zamursec/AgentCyber?label=release&color=00ff9c" /></a>
    <img alt="platforms" src="https://img.shields.io/badge/platforms-linux%20%7C%20macOS%20%7C%20windows-00ff9c" />
    <img alt="built with bun" src="https://img.shields.io/badge/runtime-bun-00b06a?logo=bun" />
    <img alt="license" src="https://img.shields.io/badge/license-MIT-00ff9c" />
  </p>

  <p>
    <img alt="theme" src="https://img.shields.io/badge/theme-phantom%20green-050f0a?labelColor=0b1f14" />
    <img alt="mode" src="https://img.shields.io/badge/mode-offensive-050f0a?labelColor=0b1f14" />
    <img alt="runtime" src="https://img.shields.io/badge/data-local%20first-050f0a?labelColor=0b1f14" />
  </p>
</div>

---

**Nyxdeck** is a terminal-native red-team workbench. It drives a coding-grade agent against a target — source tree,
API surface, binary, or live host — and keeps the whole engagement in one place: recon notes, hypothesis tracking,
payload drafts, fuzzing harnesses, and diff-ready patches.

```text
┌─ nyxdeck ─────────────────────────── phantom green ─┐
│  NYX DECK                                          │
│  red team workbench                                │
│                                                    │
│  › map the attack surface of 10.0.0.0/24           │
└────────────────────────────────────────────────────┘
```

- **Engagement-first TUI** — the `NYX DECK` wordmark, a green-on-black palette, and a composer that speaks in
  targets instead of TODOs.
- **Agent that reads code and hosts** — attach repositories, run shell steps, keep notes, and review every patch
  before it lands.
- **Local request gateway** — free hosted models are reached through `BNyxDeck` on `127.0.0.1:4090`, not by
  pointing the client at a remote host directly.
- **Offline-friendly** — sessions, credentials, and state stay under `~/.nyxdeck`.
- **Red-team skills built in** — the agent already knows recon, web testing, source audit, and reporting
  workflows; ask it to test something and it follows them.
- **One binary per platform** — Linux (glibc/musl, x64/arm64), macOS (Intel/Apple Silicon), Windows.

## Install

One line — downloads the release build for your platform, verifies its SHA-256, and puts `nyxdeck` on your `PATH`:

```sh
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash
nyxdeck
```

Pin a release, or install a binary you built yourself:

```sh
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash -s -- --version 0.3.2
./install --binary ./packages/cli/dist/nyxdeck-linux-arm64/bin/nyxdeck
```

| Option | What it does |
| --- | --- |
| `-v, --version <ver>` | Install a specific release instead of the latest |
| `-b, --binary <path>` | Install a local binary, no network needed |
| `--no-modify-path` | Do not touch your shell profile |
| `NYXDECK_INSTALL_DIR` | Install somewhere other than `~/.nyxdeck/bin` |

The installer detects glibc vs musl, AVX2 baseline, Apple Silicon vs Rosetta, and Windows ARM64, then verifies the
archive against the published `SHA256SUMS`.

<img src="docs/assets/install.png" alt="Nyxdeck installer output" width="100%" />

## From source

Requires [Bun](https://bun.sh) 1.4.4 or newer.

```sh
git clone https://github.com/zamursec/AgentCyber.git AgentCyber && cd AgentCyber && bun install && bun run nyxdeck
```

Each `&&` keeps the next command from running when the previous one fails, and the whole line still
works if your terminal pastes it without preserving line breaks.

`bun run nyxdeck` runs the TypeScript sources in this checkout, so the TUI always matches the code you are editing.

Useful commands:

```sh
bun run nyxdeck --version          # nyxdeck vlocal
bun run nyxdeck models             # list the models this build offers
bun run nyxdeck serve              # headless server: prints URL + password
bun run nyxdeck auth               # connect an account when the free tier is used up
bun run nyxdeck auth login         # sign in from the terminal (or /login inside the TUI)
bun run gateway                    # run the BNyxDeck gateway alone
```

## Screenshots

<img src="docs/assets/tui.png" alt="Nyxdeck TUI" width="100%" />

<p align="center"><sub>the workbench: NYX DECK, phantom green, target-first composer</sub></p>

<p align="center"><img src="docs/assets/gateway.png" alt="BNyxDeck gateway and model list" width="78%" /></p>

<p align="center"><sub>the local gateway, its health check, and the models it serves</sub></p>

## Red-team skills

Nyxdeck ships with offensive-security skills, so "test this app" already has a
method behind it. They load automatically, or you can invoke them by name.

| Skill | What it adds |
| --- | --- |
| `redteam` | Engagement workflow: scope and authorization, recon → map → hypothesize → validate → chain → document, rules of engagement |
| `recon` | Passive OSINT, subdomain and certificate transparency, `nmap` service scans, web fingerprinting, content discovery |
| `webapp` | Auth and session flaws, IDOR and access-control bypasses, SQLi, XSS, SSTI, SSRF, command injection, traversal, XXE, uploads, race conditions |
| `codeaudit` | Source review: entry points, taint from sources to sinks, authorization, crypto, secrets, dependency CVEs |
| `engagement-report` | Deliverables: pentest report, bug-bounty submission, red-team debrief, with CVSS severity and evidence |

Add your own by dropping a `SKILL.md` into `.opencode/skills/<name>/` (project) or
`~/.config/nyxdeck/skills/<name>/` (global), or by listing a directory or URL under `skills` in your config:

```sh
nyxdeck          # then: /skills to see what is loaded
```

## Platforms

Every target below is built and published by GitHub Actions on each tag — see the
[releases page](https://github.com/zamursec/AgentCyber/releases). Linux archives are `.tar.gz`, macOS and Windows
archives are `.zip`.

| Platform | Architectures | Archive |
| --- | --- | --- |
| Linux (glibc) | x64, x64-baseline, arm64 | `nyxdeck-linux-<arch>.tar.gz` |
| Linux (musl) | x64, x64-baseline, arm64 | `nyxdeck-linux-<arch>-musl.tar.gz` |
| macOS | arm64, x64, x64-baseline | `nyxdeck-darwin-<arch>.zip` |
| Windows | x64, x64-baseline, arm64 | `nyxdeck-windows-<arch>.zip` |

A `-baseline` build targets x64 CPUs without AVX2. Each release also ships `SHA256SUMS`.

Release assets are unsigned: on macOS allow the binary in **System Settings → Privacy & Security** the first time it
runs, and on Windows confirm the SmartScreen prompt.

### Android and Termux

Android uses bionic libc, so the native Linux binaries cannot run directly in Termux. The installer detects Termux
and stops with instructions instead of downloading an unusable file. Use a proot distribution:

```sh
pkg install proot-distro
proot-distro install debian
proot-distro login debian
# inside Debian
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash
nyxdeck
```

## How requests flow

```text
nyxdeck (TUI / server / CLI)
        │
        │  OpenAI chat, Responses, Anthropic messages, Google, ...
        ▼
BNyxDeck gateway  http://127.0.0.1:4090
        │  adds the Nyxdeck request identity + upstream User-Agent
        ▼
BNYXDECK_BASE_URL  (default: https://opencode.ai)
```

Provider and per-model base URLs whose hostname is `opencode.ai` (or `*.opencode.ai`) are rewritten at runtime to
the gateway. The gateway preserves the path and the streaming response, so the free hosted models keep working:

| Client request                          | Forwarded to                                               |
| --------------------------------------- | ---------------------------------------------------------- |
| `/inference/openai/v1/chat/completions` | `https://opencode.ai/inference/openai/v1/chat/completions` |
| `/inference/openai/v1/responses`        | `https://opencode.ai/inference/openai/v1/responses`        |
| `/inference/anthropic/v1/messages`      | `https://opencode.ai/inference/anthropic/v1/messages`      |
| `/inference/google/v1beta/...`          | `https://opencode.ai/inference/google/v1beta/...`          |

The server process starts the gateway before providers are built, so source runs, `nyxdeck serve`, and the TUI all use
it without extra setup. Set `NYXDECK_GATEWAY=off` to talk to the upstream hosts directly while debugging.

## BNyxDeck gateway

The gateway lives in `packages/bnyxdeck` and has no runtime dependency outside Bun.

```sh
bun run gateway
# BNyxDeck gateway
#   listening: http://127.0.0.1:4090
#   upstream:  https://opencode.ai
#   user-agent: opencode/prod/2.5.1/cli
```

Health check:

```sh
curl http://127.0.0.1:4090/health
```

Point it at a real BNyxDeck server by changing one variable:

```sh
BNYXDECK_BASE_URL=https://bnyx.example.com bun run nyxdeck
```

### Environment

| Variable                       | Default               | Meaning                                                                                            |
| ------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------- |
| `NYXDECK_GATEWAY`              | on                    | `off` disables URL rewriting and the in-process gateway.                                           |
| `NYXDECK_GATEWAY_URL`          | auto                  | Gateway origin used by the provider plugin. The server sets this to the address it actually bound. |
| `NYXDECK_BUN`                  | `bun`                 | Bun executable used by the `nyxdeck` wrapper when it runs this checkout's TypeScript source.        |
| `BNYXDECK_BASE_URL`            | `https://opencode.ai` | Upstream origin for the gateway. Alias: `BNYXDECK_UPSTREAM`.                                       |
| `BNYXDECK_HOST`                | `127.0.0.1`           | Gateway bind address.                                                                              |
| `BNYXDECK_PORT`                | `4090`                | Preferred port. Busy ports fall through to the next nine, then to an OS-assigned port.             |
| `BNYXDECK_UPSTREAM_TOKEN`      | unset                 | Replaces the client's `Authorization` header on the way upstream.                                  |
| `BNYXDECK_UPSTREAM_UA`         | Nyxdeck identity      | `User-Agent` sent upstream. The server passes this build's channel/version.                         |
| `BNYXDECK_LOG`                 | unset                 | `1` logs each forwarded request to stderr.                                                         |
| `OPENCODE_API_KEY`             | unset                 | A real hosted key, if you have one. Without it, free models use `apiKey: "public"`.                |
| `OPENCODE_DISABLE_FREE_MODELS` | unset                 | `1`/`true` disables the free-model fallback.                                                       |

The gateway binds to loopback by default. Do not expose it publicly: it forwards model credentials and responses. If
you change `BNYXDECK_HOST`, put your own authentication in front of it or set `BNYXDECK_UPSTREAM_TOKEN`.

## Releasing

Pushing a tag builds all twelve targets on GitHub Actions, packages the archives with
`packages/cli/script/release-assets.ts`, and publishes them to a GitHub Release:

```sh
git tag v0.2.0
git push origin v0.3.0
```

The same workflow can be started by hand from the Actions tab (`release` → **Run workflow**).

## Tests

```sh
cd packages/bnyxdeck && bun test   # gateway unit tests
bun run --cwd packages/cli src/index.ts --version
```

## License

MIT — see [LICENSE](./LICENSE). Third-party copyright notices are collected in [NOTICE](./NOTICE) and are kept
verbatim as their licenses require.

---

<sub>Nyxdeck by Zamur Developer. Gunakan hanya pada sistem yang kamu punya izin untuk uji.</sub>
