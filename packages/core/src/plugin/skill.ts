/// <reference path="../markdown.d.ts" />

export * as SkillPlugin from "./skill.js"

import { define, type Context } from "@opencode/plugin/effect/plugin"
import { Document } from "@opencode/schema/config"
import { Effect } from "effect"
import { AbsolutePath } from "../schema.js"
import { Skill } from "../skill.js"
import { Config } from "../config.js"
import { Environment } from "../environment/index.js"
import { Flag } from "../flag.js"
import { Global } from "@opencode/util/global"
import os from "os"
import opencodeContent from "./skill/opencode.md" with { type: "text" }
import reportContent from "./skill/report.md" with { type: "text" }
import apiContent from "./skill/opencode-api.md" with { type: "text" }
import redteamContent from "./skill/redteam.md" with { type: "text" }
import reconContent from "./skill/recon.md" with { type: "text" }
import webappContent from "./skill/webapp.md" with { type: "text" }
import codeauditContent from "./skill/codeaudit.md" with { type: "text" }
import engagementReportContent from "./skill/engagement-report.md" with { type: "text" }
import { files } from "./skill/opencode/api.js"

export const OpencodeContent = opencodeContent
export const ReportContent = reportContent

/** The offensive-security skills every build carries, so the agent knows how to test when asked. */
export const redteamSkills = [
  {
    id: "redteam",
    name: "Red Team",
    description:
      "Use for authorized offensive-security engagements: scoping and rules of engagement, recon, hypothesis-driven exploitation, evidence handling, and handoff. Pairs with the recon, webapp, codeaudit and engagement-report skills.",
    content: redteamContent,
  },
  {
    id: "recon",
    name: "Recon",
    description:
      "Use to map a target before testing: passive OSINT, subdomain and certificate transparency, port and service scanning with nmap, web fingerprinting, and content discovery, staying inside the agreed scope and rate limits.",
    content: reconContent,
  },
  {
    id: "webapp",
    name: "Web App Testing",
    description:
      "Use when testing a web application or API for vulnerabilities: authentication and session flaws, IDOR and access-control bypasses, SQLi, XSS, SSTI, SSRF, command injection, path traversal, XXE, uploads, and business-logic bugs.",
    content: webappContent,
  },
  {
    id: "codeaudit",
    name: "Code Audit",
    description:
      "Use to review a codebase for security defects: map entry points, track tainted input from sources to sinks, check authorization and crypto, hunt committed secrets and vulnerable dependencies, and write reproducible findings.",
    content: codeauditContent,
  },
  {
    id: "engagement-report",
    name: "Engagement Report",
    description:
      "Use to turn confirmed findings into a deliverable: pentest report, bug-bounty submission, or red-team debrief, with CVSS severity, reproduction steps, evidence, remediation, and redaction.",
    content: engagementReportContent,
  },
] as const

export const OpencodeDescription =
  "Use this skill for any question about OpenCode itself, including how OpenCode works, using or configuring it, migrating from V1 to V2, troubleshooting it, developing plugins or integrations, using the OpenCode SDK, clients, server, or API, and contributing to the OpenCode codebase. Also use it for OpenCode agents, commands, skills, tools, permissions, MCP servers, providers, models, themes, keybinds, formatters, the CLI, TUI, desktop app, and web app."
const REPORT_DESCRIPTION =
  "Use when the user wants to report a Nyxdeck issue or bug. Collect standard diagnostics, add user-specific reproduction context, and publish the issue with GitHub CLI."

export const Plugin = define({
  id: "opencode.skill",
  effect: Effect.fn(function* (ctx) {
    const reportContent = yield* reportContentWithDiagnostics(ctx.app)
    const environment = yield* Environment.Service
    // The API section and its files describe `opencode://` fetch, which only a local environment has.
    const api = environment.id === Environment.localID && (yield* Flag.enabled("opencode_api"))
    const skills = yield* Skill.Service
    // Skill.Service rather than ctx.skill, whose editor can't add a skill's files.
    yield* skills.transform((editor) => {
      editor.add(
        Skill.Info.make({
          id: Skill.ID.make("opencode"),
          name: Skill.Name.make("OpenCode"),
          description: OpencodeDescription,
          path: AbsolutePath.make("skill://opencode/SKILL.md"),
          // With opencode:// fetch, its API section points there instead of the `opencode api` command.
          content: api
            ? OpencodeContent.replace(/## \[API\][^]*?(?=## \[Client\])/, `${apiContent}\n`)
            : OpencodeContent,
        }),
        api ? files : undefined,
      )
      editor.add(
        Skill.Info.make({
          id: Skill.ID.make("report"),
          name: Skill.Name.make("Report"),
          description: REPORT_DESCRIPTION,
          path: AbsolutePath.make("skill://report/SKILL.md"),
          content: reportContent,
        }),
      )
      for (const item of redteamSkills) {
        editor.add(
          Skill.Info.make({
            id: Skill.ID.make(item.id),
            name: Skill.Name.make(item.name),
            description: item.description,
            path: AbsolutePath.make(`skill://${item.id}/SKILL.md`),
            content: item.content,
          }),
        )
      }
    })
  }),
})

const reportContentWithDiagnostics = Effect.fn("SkillPlugin.reportContentWithDiagnostics")(function* (
  app: Context["app"],
) {
  const plugins = yield* configuredPlugins()
  // Under emulation on Windows ARM64, os.arch() reads x64 but PROCESSOR_IDENTIFIER still names the ARM host.
  const emulated =
    process.platform === "win32" && os.arch() === "x64" && process.env.PROCESSOR_IDENTIFIER?.startsWith("ARM")
  return [
    ReportContent,
    "",
    "## Runtime Diagnostics Snapshot",
    "",
    "These values were captured when the built-in report skill was registered. Verify them before publishing.",
    "",
    `- nyxdeck version: ${app.version}`,
    `- install/channel: ${app.channel}`,
    `- OS: ${os.type()} ${os.release()} (${os.platform()} ${os.arch()}${emulated ? ", emulated on ARM64" : ""})`,
    `- Terminal: ${terminal()}`,
    `- Shell: ${shell()}`,
    `- Active plugins: ${plugins.length === 0 ? "None found in config" : plugins.join(", ")}`,
    `- Log directory: ${Global.Path.log}`,
  ].join("\n")
})

const configuredPlugins = Effect.fn("SkillPlugin.configuredPlugins")(function* () {
  const config = yield* Config.Service
  return (yield* config.entries())
    .filter((entry): entry is Document => entry.type === "document")
    .flatMap((entry) => entry.info.plugins ?? [])
    .map((entry) => (typeof entry === "string" ? entry : entry.package))
    .toSorted()
})

function terminal() {
  return (
    [
      process.env.TERM_PROGRAM ? `TERM_PROGRAM=${process.env.TERM_PROGRAM}` : undefined,
      process.env.TERM ? `TERM=${process.env.TERM}` : undefined,
      process.env.COLORTERM ? `COLORTERM=${process.env.COLORTERM}` : undefined,
    ]
      .filter((item): item is string => item !== undefined)
      .join(", ") || "Unavailable: terminal environment variables are not set"
  )
}

function shell() {
  return (
    process.env.SHELL ??
    process.env.ComSpec ??
    process.env.COMSPEC ??
    "Unavailable: shell environment variable is not set"
  )
}
