#!/usr/bin/env bun
import { serve } from "./server"

const gateway = serve()

process.stdout.write(`BNyxCyber gateway\n`)
process.stdout.write(`  listening: ${gateway.url}\n`)
process.stdout.write(`  upstream:  ${gateway.upstream}\n`)
process.stdout.write(`  user-agent: ${gateway.userAgent}\n`)
process.stdout.write(`NyxCyber should use NYXCYBER_GATEWAY_URL=${gateway.url}\n`)

const shutdown = () => {
  gateway.stop()
  process.exit(0)
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
