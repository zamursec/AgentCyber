<p align="center">
  <strong>NyxCyber develop zamur</strong><br/>
  <sub>a source fork of OpenCode, with the BNyCyber request gateway</sub>
</p>

---

**NyxCyber** (package `zamursec`, CLI `nyxcyber`) is a source fork of [OpenCode](https://github.com/anomalyco/opencode).
It keeps OpenCode's agent, TUI, providers and free models, but every request for an OpenCode-hosted model is
addressed to **BNyxCyber**, a local gateway that adds the NyxCyber request identity before forwarding upstream.

- Upstream: `anomalyco/opencode` 2.5.1, MIT licensed.
- This repository: `zamursec` 0.1.0, MIT licensed.
- Updater: disabled by default. This fork updates from its own Git repository, not from OpenCode releases.

## How requests flow

```text
nyxcyber (TUI / server / CLI)
        │
        │  OpenAI chat, Responses, Anthropic messages, Google, ...
        ▼
BNyxCyber gateway  http://127.0.0.1:4090
        │  adds NyxCyber identity headers + upstream User-Agent
        ▼
BNYXCYBER_BASE_URL  (default: https://opencode.ai)
```

NyxCyber never builds a request against an OpenCode model host directly. Provider and per-model base URLs whose
hostname is `opencode.ai` (or `*.opencode.ai`) are rewritten at runtime to the gateway. The gateway preserves the
path and the streaming response, so free OpenCode models keep working:

| Client request                          | Forwarded to                                               |
| --------------------------------------- | ---------------------------------------------------------- |
| `/inference/openai/v1/chat/completions` | `https://opencode.ai/inference/openai/v1/chat/completions` |
| `/inference/openai/v1/responses`        | `https://opencode.ai/inference/openai/v1/responses`        |
| `/inference/anthropic/v1/messages`      | `https://opencode.ai/inference/anthropic/v1/messages`      |
| `/inference/google/v1beta/...`          | `https://opencode.ai/inference/google/v1beta/...`          |

The server process starts the gateway before providers are built, so source runs, `nyxcyber serve`, and the TUI all
use it without extra setup. Set `NYXCYBER_GATEWAY=off` to talk to the upstream hosts directly while debugging.

## Requirements

- [Bun](https://bun.sh) 1.4.4 or newer (`bun --version`)
- Node.js 20+ only if you use the `nyxcyber` launcher script
- Linux, macOS, or Windows

## Run from source

```sh
git clone <your-repository-url> AgentCyber
cd AgentCyber
bun install
bun run nyxcyber
```

Useful commands:

```sh
bun run nyxcyber --version          # nyxcyber vlocal
bun run nyxcyber models             # list available models
bun run nyxcyber serve              # background-style server, prints URL + password
bun run gateway                     # run BNyCyber on its own
```

The `nyxcyber` bin wrapper (`packages/cli/bin/nyxcyber.cjs`) resolves, in order: `NYXCYBER_BIN_PATH`, this
checkout's `packages/cli/src/index.ts`, a cached binary, then an installed platform package. In a source checkout
the second option is used, so the CLI always runs this fork rather than an upstream binary.

## BNyCyber gateway

The gateway lives in `packages/bnyxcyber` and has no runtime dependency outside Bun.

```sh
bun run gateway
# BNyCyber gateway
#   listening: http://127.0.0.1:4090
#   upstream:  https://opencode.ai
#   user-agent: opencode/prod/2.5.1/cli
```

Health check:

```sh
curl http://127.0.0.1:4090/health
```

Point it at a real BNyxxCyber server by changing one variable:

```sh
BNYXCYBER_BASE_URL=https://bnyx.example.com bun run nyxcyber
```

### Environment

| Variable                       | Default               | Meaning                                                                                            |
| ------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------- |
| `NYXCYBER_GATEWAY`             | on                    | `off` disables URL rewriting and the in-process gateway.                                           |
| `NYXCYBER_GATEWAY_URL`         | auto                  | Gateway origin used by the provider plugin. The server sets this to the address it actually bound. |
| `NYXCYBER_BUN`                 | `bun`                 | Bun executable used by the `nyxcyber` wrapper when it runs this checkout's TypeScript source.      |
| `BNYXCYBER_BASE_URL`           | `https://opencode.ai` | Upstream origin for the gateway. Alias: `BNYXCYBER_UPSTREAM`.                                      |
| `BNYXCYBER_HOST`               | `127.0.0.1`           | Gateway bind address.                                                                              |
| `BNYXCYBER_PORT`               | `4090`                | Preferred port. Busy ports fall through to the next nine, then to an OS-assigned port.             |
| `BNYXCYBER_UPSTREAM_TOKEN`     | unset                 | Replaces the client's `Authorization` header on the way upstream.                                  |
| `BNYXCYBER_UPSTREAM_UA`        | OpenCode identity     | `User-Agent` sent upstream. The server passes this fork's channel/version.                         |
| `BNYXCYBER_LOG`                | unset                 | `1` logs each forwarded request to stderr.                                                         |
| `OPENCODE_API_KEY`             | unset                 | A real OpenCode key, if you have one. Without it, free models use `apiKey: "public"`.              |
| `OPENCODE_DISABLE_FREE_MODELS` | unset                 | `1`/`true` disables the free-model fallback, as upstream does.                                     |

The gateway binds to loopback by default. Do not expose it publicly: it forwards model credentials and responses.
If you change `BNYXCYBER_HOST`, put your own authentication in front of it or set `BNYXCYBER_UPSTREAM_TOKEN`.

## What changed from OpenCode

- Package/CLI identity: `zamursec`, `nyxcyber`, display name **NyxCyber develop zamur**.
- Global state/config/cache directories use `nyxcyber` instead of `opencode`.
- TUI title, wordmark, crash screen and terminal title use NyxCyber.
- Provider display name for `opencode` is **BNyxCyber**; `opencode-go` is **BNyxCyber Go**.
- All `opencode.ai` model base URLs are rewritten to the local gateway.
- The upstream self-updater is disabled; update from this repository instead.
- Added `packages/bnyxcyber` with the gateway, CLI and tests.

Internal TypeScript package names (`@opencode/core`, `@opencode/cli`, ...) and provider IDs are intentionally kept so
upstream merges and compatibility work. They are not the published product identity.

## Tests

```sh
cd packages/bnyxcyber && bun test   # gateway unit tests
bun run --cwd packages/cli src/index.ts --version
```

A full `bun test` runs the upstream suite and takes considerably longer.

## Upstream and license

This project is a fork of OpenCode, Copyright (c) 2025 opencode, licensed under the MIT License.
See [LICENSE](./LICENSE) and [NOTICE](./NOTICE). NyxCyber is not affiliated with, endorsed by, or supported by the
OpenCode team. The OpenCode name and logo belong to their respective owners.

---

<sub>NyxCyber develop zamur — dibuat untuk zamur.</sub>
