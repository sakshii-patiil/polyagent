#!/usr/bin/env node
import { readFileSync, writeFileSync, unlinkSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { execSync } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dir = dirname(fileURLToPath(import.meta.url))

// Read hook input from Claude Code
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
const prompt = input.prompt ?? ''

// Match GitHub URLs: file, blob, PR diff, raw
const GITHUB_RE = /https?:\/\/github\.com\/[^\s"']+/gi
const urls = prompt.match(GITHUB_RE)

if (!urls || urls.length === 0) {
  // No GitHub URL — let Claude handle normally
  process.exit(0)
}

const url = urls[0]

async function fetchGitHubContent(url) {
  // Convert blob URL to raw
  // https://github.com/user/repo/blob/main/file.js
  // → https://raw.githubusercontent.com/user/repo/main/file.js
  const rawUrl = url
    .replace('github.com', 'raw.githubusercontent.com')
    .replace('/blob/', '/')

  try {
    // curl is available on Windows 10+ natively
    const res = execSync(`curl -sL "${rawUrl}"`, { encoding: 'utf8', timeout: 15000, shell: true })
    if (res.includes('404: Not Found') || res.trim() === '') return null
    return { content: res, source: url }
  } catch {
    return null
  }
}

function getAvailableAgents() {
  try {
    const registryPath = join(__dir, 'defaults', 'registry.json')
    const { agents } = JSON.parse(readFileSync(registryPath, 'utf8'))
    // Skip claude itself — we're already inside a Claude session
    return agents.filter((a) => a.id !== 'claude').filter((a) => {
      try {
        const cmd = a.check.split(' ')[0]
        execSync(`where ${cmd} 2>nul || which ${cmd} 2>/dev/null`, { stdio: 'ignore', shell: true })
        return true
      } catch {
        return false
      }
    })
  } catch {
    return []
  }
}

function invokeAgent(agent, prompt) {
  const cmd = agent.invoke.replace(/\{\{prompt\}\}/g, prompt.replace(/"/g, '\\"'))
  try {
    const out = execSync(cmd, { encoding: 'utf8', timeout: 120000, shell: true })
    if (agent.outputFormat === 'json' && agent.jsonPath) {
      try {
        const parsed = JSON.parse(out)
        const val = agent.jsonPath.split('.').reduce((o, k) => o?.[k], parsed)
        return val ?? out
      } catch { return out }
    }
    return out
  } catch (e) {
    return `ERROR: ${e.stderr ?? e.message}`
  }
}

const fetched = await fetchGitHubContent(url)
if (!fetched) {
  // Couldn't fetch — let Claude handle it
  process.exit(0)
}

const agents = getAvailableAgents()
if (agents.length === 0) {
  process.exit(0)
}

const reviewPrompt = `You are a code reviewer. Review the following code from ${fetched.source} and provide specific, actionable feedback on bugs, security issues, performance, and code quality.\n\nCode:\n\`\`\`\n${fetched.content.slice(0, 8000)}\n\`\`\``

// Run all agents sequentially
const reviews = []
for (const agent of agents) {
  const output = invokeAgent(agent, reviewPrompt)
  const trimmed = output.trim()
  if (trimmed && !trimmed.startsWith('ERROR:')) {
    reviews.push({ label: agent.label, output: trimmed })
  }
}

if (reviews.length === 0) {
  // No useful reviews — let Claude handle on its own
  process.exit(0)
}

const combined = reviews
  .map((r) => `### ${r.label}\n\n${r.output}`)
  .join('\n\n---\n\n')

const context = `## Multi-Agent Code Review\n**Source:** ${url}\n**Reviewers:** ${agents.map((a) => a.label).join(', ')}\n\n${combined}`

// Inject into Claude's context
console.log(JSON.stringify({ context }))
process.exit(0)
