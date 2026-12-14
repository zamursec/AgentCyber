<div align="center">
  <img src="docs/assets/hero.png" alt="NyxCyber" width="100%" />

  <h1>NyxCyber</h1>

  <p><strong>NyxCyber develop zamur</strong> — a source fork of OpenCode with the BNyCyber request gateway.</p>

  <p>
    <a href="https://github.com/zamursec/AgentCyber/actions/workflows/ci.yml"><img alt="ci" src="https://img.shields.io/github/actions/workflow/status/zamursec/AgentCyber/ci.yml?branch=main&label=ci&logo=github" /></a>
    <a href="https://github.com/zamursec/AgentCyber/releases/latest"><img alt="latest release" src="https://img.shields.io/github/v/release/zamursec/AgentCyber?label=release" /></a>
    <img alt="platforms" src="https://img.shields.io/badge/platforms-linux%20%7C%20macOS%20%7C%20windows-2f81f7" />
    <img alt="built with bun" src="https://img.shields.io/badge/runtime-bun-1f6feb?logo=bun" />
    <img alt="license" src="https://img.shields.io/badge/license-MIT-3fb950" />
  </p>
</div>

---

**NyxCyber** (package `zamursec`, CLI `nyxcyber`) is a source fork of [OpenCode](https://github.com/anomalyco/opencode).
It keeps OpenCode's agent, TUI, providers and free models, but every request for an OpenCode-hosted model is
addressed to **BNyxCyber**, a local gateway that adds the NyxCyber request identity before forwarding upstream.

- Upstream: `anomalyco/opencode` 2.5.1, MIT licensed.
- This repository: `zamursec` 0.1.0, MIT licensed.
- Updater: disabled by default. This fork updates from its own Git repository, not from OpenCode releases.

## Install

One line — downloads the release build for your platform, checks its SHA-256 and adds `nyxcyber` to your `PATH`:

```sh
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash
```

Pin a release, or install a binary you built yourself:

```sh
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash -s -- --version 0.1.0
./install --binary ./packages/cli/dist/zamursec-linux-arm64/bin/opencode
```

| Option | What it does |
| --- | --- |
| `-v, --version <ver>` | Install a specific release instead of the latest |
| `-b, --binary <path>` | Install a local binary, no network needed |
| `--no-modify-path` | Do not touch your shell profile |
| `NYXCYBER_INSTALL_DIR` | Install somewhere other than `~/.nyxcyber/bin` |

The installer picks the right archive automatically (glibc vs musl, AVX2 baseline, arm64 vs x64) and prints clear
instructions when a platform cannot be supported natively.

<img src="docs/assets/install.png" alt="NyxCyber installer output" width="100%" />

## From source

Requires [Bun](https://bun.sh) 1.4.4 or newer.

```sh
git clone https://github.com/zamursec/AgentCyber.git AgentCyber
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

## Screenshots

<table>
  <tr>
    <td width="58%"><img src="docs/assets/tui.png" alt="NyxCyber TUI" /></td>
    <td width="42%"><img src="docs/assets/gateway.png" alt="BNyxCyber gateway and model list" /></td>
  </tr>
  <tr>
    <td align="center"><sub>the NyxCyber TUI, running against BNyCyber</sub></td>
    <td align="center"><sub>the local gateway, its health check, and the models it serves</sub></td>
  </tr>
</table>

## Platforms

Prebuilt binaries are published on the [releases page](https://github.com/zamursec/AgentCyber/releases) for every
target below. Linux archives are `.tar.gz`, macOS and Windows archives are `.zip`.

| Platform | Architectures | Archive |
| --- | --- | --- |
| Linux (glibc) | x64, x64-baseline, arm64 | `nyxcyber-linux-<arch>.tar.gz` |
| Linux (musl) | x64, x64-baseline, arm64 | `nyxcyber-linux-<arch>-musl.tar.gz` |
| macOS | arm64, x64, x64-baseline | `nyxcyber-darwin-<arch>.zip` |
| Windows | x64, x64-baseline, arm64 | `nyxcyber-windows-<arch>.zip` |

A `-baseline` build is for x64 CPUs without AVX2. Each release also ships `SHA256SUMS`.

Release assets are unsigned: on macOS allow the binary in **System Settings → Privacy & Security** the first time
it runs, and on Windows confirm the SmartScreen prompt.

### Android and Termux

Android uses bionic libc, so the native Linux binaries cannot run directly in Termux. The installer detects
Termux and stops with instructions instead of downloading an unusable file. Use a proot distribution:

```sh
pkg install proot-distro
proot-distro install debian
proot-distro login debian
# inside Debian
curl -fsSL https://raw.githubusercontent.com/zamursec/AgentCyber/main/install | bash
nyxcyber
```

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

Point it at a real BNyCyber server by changing one variable:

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

## Releasing

Pushing a tag builds every target on GitHub Actions, packages the archives with `packages/cli/script/release-assets.ts`
and publishes them to a GitHub Release:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The same workflow can be started by hand from the Actions tab (`release` → **Run workflow**).

## What changed from OpenCode

- Package/CLI identity: `zamursec`, `nyxcyber`, display name **NyxCyber develop zamur**.
- Global state/config/cache directories use `nyxcyber` instead of `opencode`.
- TUI title, wordmark, crash screen and terminal title use NyxCyber.
- Provider display name for `opencode` is **BNyxCyber**; `opencode-go` is **BNyxCyber Go**.
- All `opencode.ai` model base URLs are rewritten to the local gateway.
- The upstream self-updater is disabled; update from this repository instead.
- Added `packages/bnyxcyber` with the gateway, CLI and tests.
- Added a fork installer (`install`), release workflow and platform archives.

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
