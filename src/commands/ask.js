import ora from 'ora'
import { getAgentById, getAvailableAgents } from '../registry.js'
import { invokeAgent } from '../invoke.js'
import { printResult, printHeader, printError } from '../format.js'

export async function askCommand(agentId, prompt, opts) {
  let agent

  if (agentId === 'all') {
    return askAll(prompt, opts)
  }

  agent = getAgentById(agentId)
  if (!agent) {
    printError(`Unknown agent: "${agentId}". Run 'polyagent list' to see available agents.`)
    process.exit(1)
  }

  printHeader(`Asking ${agent.label}`)

  const spinner = ora({ text: `Waiting for ${agent.label}…`, color: agent.color }).start()
  const result = await invokeAgent(agent, prompt, { timeout: opts.timeout * 1000 })
  spinner.stop()

  printResult(result)
}

async function askAll(prompt, opts) {
  const agents = await getAvailableAgents()
  if (agents.length === 0) {
    printError('No agents installed. Run "polyagent list" to see what\'s available.')
    process.exit(1)
  }

  printHeader(`Asking all ${agents.length} available agents`)

  const spinners = new Map(
    agents.map((a) => [a.id, ora({ text: `${a.label}…`, color: a.color }).start()])
  )

  const results = await Promise.all(
    agents.map(async (a) => {
      const r = await invokeAgent(a, prompt, { timeout: opts.timeout * 1000 })
      spinners.get(a.id).stop()
      return r
    })
  )

  for (const r of results) printResult(r)
  console.log()
}
