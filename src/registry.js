import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { homedir } from 'os'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { default as whichFn } from 'which'

const __dir = dirname(fileURLToPath(import.meta.url))
const USER_CONFIG_DIR = join(homedir(), '.polyagent')
const USER_REGISTRY = join(USER_CONFIG_DIR, 'registry.json')
const DEFAULT_REGISTRY = join(__dir, '..', 'defaults', 'registry.json')

function loadRegistry() {
  if (existsSync(USER_REGISTRY)) {
    return JSON.parse(readFileSync(USER_REGISTRY, 'utf8'))
  }
  return JSON.parse(readFileSync(DEFAULT_REGISTRY, 'utf8'))
}

function saveRegistry(data) {
  mkdirSync(USER_CONFIG_DIR, { recursive: true })
  writeFileSync(USER_REGISTRY, JSON.stringify(data, null, 2))
}

async function checkInstalled(agent) {
  const cmd = agent.check.split(' ')[0]
  try {
    await whichFn(cmd)
    return true
  } catch {
    return false
  }
}

export async function getAgents() {
  const { agents } = loadRegistry()
  const results = await Promise.all(
    agents.map(async (a) => ({ ...a, installed: await checkInstalled(a) }))
  )
  return results
}

export async function getAvailableAgents() {
  const agents = await getAgents()
  return agents.filter((a) => a.installed)
}

export function getAgentById(id) {
  const { agents } = loadRegistry()
  return agents.find((a) => a.id === id) ?? null
}

export function addAgent(agent) {
  const data = loadRegistry()
  const existing = data.agents.findIndex((a) => a.id === agent.id)
  if (existing >= 0) {
    data.agents[existing] = agent
  } else {
    data.agents.push(agent)
  }
  saveRegistry(data)
}

export function removeAgent(id) {
  const data = loadRegistry()
  data.agents = data.agents.filter((a) => a.id !== id)
  saveRegistry(data)
}

export function buildInvokeCmd(agent, prompt) {
  return agent.invoke.replace(/\{\{prompt\}\}/g, prompt.replace(/"/g, '\\"'))
}
