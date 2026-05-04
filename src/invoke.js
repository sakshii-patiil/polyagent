import { execa } from 'execa'
import { buildInvokeCmd } from './registry.js'

function extractOutput(agent, stdout) {
  if (agent.outputFormat === 'json' && agent.jsonPath) {
    try {
      const parsed = JSON.parse(stdout)
      const value = agent.jsonPath.split('.').reduce((o, k) => o?.[k], parsed)
      return value ?? stdout
    } catch {
      return stdout
    }
  }
  return stdout
}

export async function invokeAgent(agent, prompt, { timeout = 120000 } = {}) {
  const cmd = buildInvokeCmd(agent, prompt)
  const [bin, ...args] = parseCommand(cmd)

  const start = Date.now()
  try {
    const result = await execa(bin, args, {
      timeout,
      shell: true,
      all: true,
    })
    return {
      id: agent.id,
      label: agent.label,
      color: agent.color,
      output: extractOutput(agent, result.stdout || result.all || ''),
      error: null,
      elapsed: Date.now() - start,
    }
  } catch (err) {
    return {
      id: agent.id,
      label: agent.label,
      color: agent.color,
      output: null,
      error: err.stderr || err.message,
      elapsed: Date.now() - start,
    }
  }
}

export async function invokeAgentsParallel(agents, prompt, opts = {}) {
  return Promise.all(agents.map((a) => invokeAgent(a, prompt, opts)))
}

function parseCommand(cmd) {
  const parts = []
  let current = ''
  let inQuote = null

  for (const ch of cmd) {
    if (inQuote) {
      if (ch === inQuote) inQuote = null
      else current += ch
    } else if (ch === '"' || ch === "'") {
      inQuote = ch
    } else if (ch === ' ' && current) {
      parts.push(current)
      current = ''
    } else if (ch !== ' ') {
      current += ch
    }
  }
  if (current) parts.push(current)
  return parts
}
