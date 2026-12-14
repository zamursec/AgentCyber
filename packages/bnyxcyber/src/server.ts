/**
 * BNyCyber: the local request gateway for NyxCyber develop zamur.
 *
 * NyxCyber never calls a model host directly. It points its provider at this
 * server, and this server makes the outbound request with the identity and
 * credentials configured here. The default upstream is OpenCode's inference
 * API, so the free models that OpenCode offers keep working, while every
 * request a NyxCyber client makes is addressed to BNyCyber.
 *
 * Set `BNYXCYBER_UPSTREAM` to point the gateway at your own BNyCyber service.
 */

export interface GatewayOptions {
  readonly host?: string
  readonly port?: number
  /** Origin (and optional path prefix) requests are forwarded to. */
  readonly upstream?: string
  /** When set, replaces the client's Authorization header on the way upstream. */
  readonly upstreamToken?: string
  /** User-Agent sent upstream. OpenCode's free tier expects OpenCode's own identity. */
  readonly userAgent?: string
  readonly log?: boolean
}

export interface Gateway {
  readonly name: "BNyxCyber"
  readonly url: string
  readonly host: string
  readonly port: number
  readonly upstream: string
  readonly userAgent: string
  readonly reused: boolean
  readonly stop: () => void
}

const HOP_BY_HOP = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]

const REQUEST_ONLY = ["host", "content-length"]

const RESPONSE_ONLY = ["content-encoding", "content-length"]

function options(input: GatewayOptions = {}) {
  return {
    host: input.host ?? process.env.BNYXCYBER_HOST ?? "127.0.0.1",
    port: input.port ?? Number(process.env.BNYXCYBER_PORT ?? 4090),
    upstream: input.upstream ?? process.env.BNYXCYBER_BASE_URL ?? process.env.BNYXCYBER_UPSTREAM ?? "https://opencode.ai",
    upstreamToken: input.upstreamToken ?? process.env.BNYXCYBER_UPSTREAM_TOKEN ?? undefined,
    userAgent: input.userAgent ?? process.env.BNYXCYBER_UPSTREAM_UA ?? "opencode/prod/2.5.1/cli",
    log: input.log ?? process.env.BNYXCYBER_LOG === "1",
  }
}

function withoutTrailingSlash(value: string) {
  if (value === "/") return ""
  return value.length > 1 ? value.replace(/\/+$/, "") : value
}

function joinUpstream(upstream: string, pathname: string, search: string) {
  const base = new URL(upstream)
  const prefix = withoutTrailingSlash(base.pathname)
  const target = new URL(base.toString())
  target.pathname = `${prefix}${pathname.startsWith("/") ? pathname : `/${pathname}`}`
  target.search = search
  return target.toString()
}

function cors(headers: Headers) {
  headers.set("access-control-allow-origin", "*")
  headers.set("access-control-allow-headers", "*")
  headers.set("access-control-allow-methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
  headers.set("access-control-max-age", "86400")
}

function json(body: unknown, status = 200) {
  const headers = new Headers({ "content-type": "application/json" })
  cors(headers)
  return new Response(JSON.stringify(body), { status, headers })
}

export function serve(input: GatewayOptions = {}): Gateway {
  const config = options(input)
  const bind = (port: number) =>
    Bun.serve({
      hostname: config.host,
      port,
      // Model streams can idle between tokens; do not cut them at Bun's short default.
      idleTimeout: 255,
      async fetch(request) {
        const url = new URL(request.url)
        if (url.pathname === "/health" || url.pathname === "/") {
          return json({
            ok: true,
            name: "BNyxCyber",
            upstream: config.upstream,
            userAgent: config.userAgent,
            authenticated: config.upstreamToken !== undefined,
          })
        }
        if (request.method === "OPTIONS") {
          const headers = new Headers()
          cors(headers)
          return new Response(null, { status: 204, headers })
        }

        const target = joinUpstream(config.upstream, url.pathname, url.search)
        const headers = new Headers(request.headers)
        for (const name of [...HOP_BY_HOP, ...REQUEST_ONLY]) headers.delete(name)
        // Bun's fetch negotiates and decodes compression itself, so let it pick.
        headers.delete("accept-encoding")
        headers.set("user-agent", config.userAgent)
        headers.set("x-bnyxcyber", "1")
        if (config.upstreamToken !== undefined) headers.set("authorization", `Bearer ${config.upstreamToken}`)

        if (config.log) {
          process.stderr.write(`[bnyxcyber] ${request.method} ${url.pathname} -> ${target}\n`)
        }

        const init: RequestInit = { method: request.method, headers, redirect: "manual" }
        if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body

        const response = await fetch(target, init).catch((cause) => {
          const message = cause instanceof Error ? cause.message : String(cause)
          return json({ error: { type: "bnyxcyber_upstream_error", message } }, 502)
        })
        if (!(response instanceof Response)) return json({ error: { type: "bnyxcyber_upstream_error" } }, 502)

        const outgoing = new Headers(response.headers)
        for (const name of [...HOP_BY_HOP, ...RESPONSE_ONLY]) outgoing.delete(name)
        cors(outgoing)
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers: outgoing })
      },
    })

  // A busy default port should not take NyxCyber down. Try the configured port, then its neighbours, and
  // finally let the OS choose one; the server publishes the address it actually got.
  const candidates = [config.port, ...Array.from({ length: 9 }, (_, index) => config.port + index + 1), 0]
  let server: ReturnType<typeof Bun.serve> | undefined
  let failure: unknown
  for (const port of candidates) {
    try {
      server = bind(port)
      break
    } catch (cause) {
      failure = cause
      if ((cause as { code?: string } | undefined)?.code !== "EADDRINUSE") throw cause
    }
  }
  if (!server) throw failure
  const running = server
  const boundPort = running.port ?? config.port

  return {
    name: "BNyxCyber",
    url: `http://${config.host}:${boundPort}`,
    host: config.host,
    port: boundPort,
    upstream: config.upstream,
    userAgent: config.userAgent,
    reused: false,
    stop: () => running.stop(true),
  }
}

async function healthy(url: string) {
  return fetch(`${url}/health`, { signal: AbortSignal.timeout(1_000) })
    .then(async (response) => {
      if (!response.ok) return false
      const body = (await response.json()) as { name?: string }
      return body.name === "BNyxCyber"
    })
    .catch(() => false)
}

let active: Gateway | undefined

/**
 * Return the running BNyCyber for this machine, starting it when nothing answers.
 * Called by the NyxCyber server before providers build their request URLs.
 */
export async function ensureGateway(input: GatewayOptions = {}): Promise<Gateway> {
  if (active) return active
  const config = options(input)
  const url = `http://${config.host}:${config.port}`
  if (await healthy(url)) {
    active = {
      name: "BNyxCyber",
      url,
      host: config.host,
      port: config.port,
      upstream: config.upstream,
      userAgent: config.userAgent,
      reused: true,
      stop: () => {},
    }
    return active
  }
  try {
    active = serve(config)
  } catch (cause) {
    // Another process may have won the port between the probe and the bind.
    if (await healthy(url)) {
      active = {
        name: "BNyxCyber",
        url,
        host: config.host,
        port: config.port,
        upstream: config.upstream,
        userAgent: config.userAgent,
        reused: true,
        stop: () => {},
      }
      return active
    }
    throw cause
  }
  return active
}

/** Stop the gateway this process started, if any. Reused gateways are left alone. */
export function stopGateway() {
  active?.stop()
  active = undefined
}

export function gatewayURL(options: { readonly url?: string } = {}) {
  return options.url ?? process.env.BNYXCYBER_URL ?? `http://127.0.0.1:${process.env.BNYXCYBER_PORT ?? 4090}`
}
