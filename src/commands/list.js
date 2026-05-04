import { getAgents } from '../registry.js'
import { printAgentTable, printHeader } from '../format.js'

export async function listCommand() {
  printHeader('Registered Agents')
  const agents = await getAgents()
  printAgentTable(agents)

  const available = agents.filter((a) => a.installed)
  if (available.length === 0) {
    console.log('  No agents installed. Install one and re-run.\n')
  } else {
    console.log(`  ${available.length} of ${agents.length} agents available.\n`)
  }
}
