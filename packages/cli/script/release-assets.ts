#!/usr/bin/env bun
/**
 * Collects the compiled CLI binaries in dist/ into release assets.
 *
 * Output, in dist/assets:
 *   nyxcyber-<target>.tar.gz   linux targets
 *   nyxcyber-<target>.zip      darwin and windows targets
 *   SHA256SUMS                 checksums for every asset
 *
 * The installer (`./install`) downloads these by exact name from GitHub Releases, so the
 * naming here and the download URL there must stay in sync.
 */
import { chmod, mkdir, rm, utimes } from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"

const dir = path.resolve(import.meta.dirname, "..")
const dist = path.join(dir, "dist")
const out = path.join(dist, "assets")

if (!existsSync(dist)) throw new Error(`No build output in ${dist}. Run \`bun run build\` first.`)

const targets = [...new Bun.Glob("zamursec-*/bin/*").scanSync({ cwd: dist })]
  .map((entry) => entry.split("/")[0])
  .filter((name): name is string => Boolean(name) && name.startsWith("zamursec-"))
  .map((name) => name.slice("zamursec-".length))
  .sort()

if (!targets.length) throw new Error(`No targets found in ${dist}`)

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

const assets: string[] = []
for (const target of targets) {
  const executable = target.startsWith("windows-") ? "opencode.exe" : "opencode"
  const source = path.join(dist, `zamursec-${target}`, "bin", executable)
  if (!existsSync(source) || (await Bun.file(source).size) === 0) throw new Error(`Missing binary: ${source}`)

  // GitHub artifact uploads lose the execute bit; fixed timestamps keep rebuilds reproducible.
  await chmod(source, 0o755)
  await utimes(source, new Date("1980-01-01T00:00:00Z"), new Date("1980-01-01T00:00:00Z"))

  const linux = target.startsWith("linux-")
  const asset = path.join(out, `nyxcyber-${target}.${linux ? "tar.gz" : "zip"}`)
  await rm(asset, { force: true })

  if (linux) {
    await Bun.$`tar --mtime=@0 --owner=0 --group=0 --numeric-owner -czf ${asset} -C ${path.dirname(source)} ${executable}`.quiet()
  } else if (process.platform === "win32") {
    await Bun.$`powershell -NoProfile -Command Compress-Archive -Force -Path ${source} -DestinationPath ${asset}`.quiet()
  } else {
    await Bun.$`zip -X -q -j ${asset} ${source}`.quiet()
  }

  assets.push(asset)
  console.log(`asset ${path.basename(asset)} ${(Bun.file(asset).size / 1024 / 1024).toFixed(1)} MiB`)
}

const lines = await Promise.all(
  assets.sort().map(async (asset) => {
    // Reads the packed file, not the binary, so the checksum matches the downloaded archive.
    const hash = new Bun.CryptoHasher("sha256").update(await Bun.file(asset).bytes()).digest("hex")
    return `${hash}  ${path.basename(asset)}`
  }),
)
await Bun.write(path.join(out, "SHA256SUMS"), lines.join("\n") + "\n")
console.log(`wrote ${lines.length} assets + SHA256SUMS to ${out}`)
