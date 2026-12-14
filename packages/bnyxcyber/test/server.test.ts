import { afterAll, describe, expect, test } from "bun:test"
import { serve } from "../src/server"

const servers: Array<{ stop: () => void }> = []

afterAll(() => {
  for (const server of servers) server.stop()
})

describe("BNyxCyber", () => {
  test("answers health and forwards requests with its own identity", async () => {
    const upstream = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      async fetch(request) {
        const url = new URL(request.url)
        const body = await request.text()
        return Response.json({
          path: url.pathname,
          query: url.search,
          method: request.method,
          userAgent: request.headers.get("user-agent"),
          marker: request.headers.get("x-bnyxcyber"),
          authorization: request.headers.get("authorization"),
          body,
        })
      },
    })
    servers.push(upstream)

    const gateway = serve({
      port: 0,
      upstream: `http://127.0.0.1:${upstream.port}`,
      userAgent: "opencode/test/9.9.9/cli",
    })
    servers.push(gateway)

    const health = await fetch(`${gateway.url}/health`).then((response) => response.json())
    expect(health).toMatchObject({ ok: true, name: "BNyxCyber" })

    const response = await fetch(`${gateway.url}/inference/openai/v1/chat/completions?x=1`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer public" },
      body: JSON.stringify({ model: "free" }),
    }).then((response) => response.json())

    expect(response).toEqual({
      path: "/inference/openai/v1/chat/completions",
      query: "?x=1",
      method: "POST",
      userAgent: "opencode/test/9.9.9/cli",
      marker: "1",
      authorization: "Bearer public",
      body: JSON.stringify({ model: "free" }),
    })
  })

  test("replaces the client token when an upstream token is configured", async () => {
    const upstream = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch(request) {
        return Response.json({ authorization: request.headers.get("authorization") })
      },
    })
    servers.push(upstream)

    const gateway = serve({
      port: 0,
      upstream: `http://127.0.0.1:${upstream.port}`,
      upstreamToken: "upstream-secret",
    })
    servers.push(gateway)

    const response = await fetch(`${gateway.url}/inference/openai/v1/models`, {
      headers: { authorization: "Bearer client" },
    }).then((response) => response.json() as Promise<{ authorization: string }>)
    expect(response.authorization).toBe("Bearer upstream-secret")
  })

  test("moves to another port instead of failing when the preferred one is taken", async () => {
    const blocker = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("busy") })
    servers.push(blocker)

    const gateway = serve({ port: blocker.port ?? 0 })
    servers.push(gateway)

    expect(gateway.port).not.toBe(blocker.port)
    const health = await fetch(`${gateway.url}/health`).then((response) => response.json())
    expect(health).toMatchObject({ ok: true, name: "BNyxCyber" })
  })

  test("streams the upstream response through unchanged", async () => {
    const encoder = new TextEncoder()
    const upstream = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch() {
        return new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode("data: one\n\n"))
              controller.enqueue(encoder.encode("data: two\n\n"))
              controller.close()
            },
          }),
          { headers: { "content-type": "text/event-stream" } },
        )
      },
    })
    servers.push(upstream)

    const gateway = serve({ port: 0, upstream: `http://127.0.0.1:${upstream.port}` })
    servers.push(gateway)

    const response = await fetch(`${gateway.url}/inference/anthropic/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ stream: true }),
    })
    expect(response.headers.get("content-type")).toBe("text/event-stream")
    expect(await response.text()).toBe("data: one\n\ndata: two\n\n")
  })

  test("keeps an upstream path prefix", async () => {
    const upstream = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch(request) {
        return Response.json({ path: new URL(request.url).pathname })
      },
    })
    servers.push(upstream)

    const gateway = serve({
      port: 0,
      upstream: `http://127.0.0.1:${upstream.port}/bnyxcyber/`,
    })
    servers.push(gateway)

    const response = await fetch(`${gateway.url}/inference/openai/v1/models`).then(
      (response) => response.json() as Promise<{ path: string }>,
    )
    expect(response.path).toBe("/bnyxcyber/inference/openai/v1/models")
  })
})
