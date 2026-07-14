#!/usr/bin/env node
/**
 * Closed-loop portable smoke test (workspace-local).
 * Copies portable exe under apps/desktop/tmp/portable-smoke, launches with
 * HERMES_DESKTOP_PORTABLE_PROBE, verifies adjacent data paths.
 * Does not delete smoke output (ops: no directory deletes).
 */
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DESKTOP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(DESKTOP_ROOT, 'package.json'), 'utf8'))
const version = pkg.version
const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
const artifactName = `RuyiHermesAgent-Portable-${version}-${arch}.exe`
const artifact = path.join(DESKTOP_ROOT, 'release', artifactName)

if (!fs.existsSync(artifact)) {
  console.error(`[portable-smoke] missing artifact: ${artifact}`)
  process.exit(1)
}

const smokeRoot = path.join(DESKTOP_ROOT, 'tmp', 'portable-smoke')
fs.mkdirSync(smokeRoot, { recursive: true })
const runDir = path.join(smokeRoot, `run-${randomUUID().slice(0, 8)}`)
fs.mkdirSync(runDir, { recursive: true })
const launcher = path.join(runDir, artifactName)
const probePath = path.join(runDir, 'portable-probe.json')
fs.copyFileSync(artifact, launcher)

console.log(`[portable-smoke] launcher=${launcher}`)
const spawnEnv = { ...process.env, HERMES_DESKTOP_PORTABLE_PROBE: probePath }
delete spawnEnv.HERMES_HOME
delete spawnEnv.HERMES_DESKTOP_HERMES_ROOT
const result = spawnSync(launcher, [], {
  cwd: runDir,
  env: spawnEnv,
  encoding: 'utf8',
  timeout: 180_000,
  windowsHide: true
})

if (result.error) {
  console.error(`[portable-smoke] spawn error: ${result.error.message}`)
  process.exit(1)
}

if (!fs.existsSync(probePath)) {
  console.error(`[portable-smoke] probe missing; status=${result.status}`)
  console.error(result.stderr || result.stdout || '')
  process.exit(1)
}

const probe = JSON.parse(fs.readFileSync(probePath, 'utf8'))
const expectedData = path.join(runDir, 'data')
const checks = [
  ['enabled', probe.enabled === true],
  ['executableDir', path.resolve(probe.executableDir) === path.resolve(runDir)],
  ['dataDir', path.resolve(probe.dataDir) === path.resolve(expectedData)],
  ['hermesHome', path.resolve(probe.hermesHome) === path.resolve(expectedData, 'hermes')],
  ['userDataDir', path.resolve(probe.userDataDir) === path.resolve(expectedData, 'RuyiHermesAgent')],
  ['registerDeepLinkProtocol', probe.registerDeepLinkProtocol === false]
]

let failed = false
for (const [name, ok] of checks) {
  console.log(`[portable-smoke] ${name}: ${ok ? 'OK' : 'FAIL'} (${JSON.stringify(probe[name])})`)
  if (!ok) failed = true
}

if (failed) {
  console.error('[portable-smoke] FAILED')
  process.exit(1)
}

console.log(`[portable-smoke] PASS: ${artifactName}`)
console.log(`[portable-smoke] runDir kept at ${runDir}`)
