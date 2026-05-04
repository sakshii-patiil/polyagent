import chalk from 'chalk'
import { addAgent, removeAgent, getAgentById } from '../registry.js'
import { printHeader, printError, printInfo } from '../format.js'

export function addAgentCommand(id, invokeCmd, opts) {
  if (!id || !invokeCmd) {
    printError('Usage: polyagent add <id> "<invoke-command>"')
    printInfo('Example: polyagent add mycli "mycli ask \\"{{prompt}}\\"" --label "My CLI" --color blue')
    process.exit(1)
  }

  const agent = {
    id,
    label: opts.label ?? id,
    check: opts.check ?? `${id} --version`,
    invoke: invokeCmd,
    outputFormat: opts.format ?? 'text',
    color: opts.color ?? 'white',
    ...(opts.jsonPath ? { jsonPath: opts.jsonPath } : {}),
  }

  addAgent(agent)
  console.log()
  console.log(chalk.green(`  ✔ Agent "${agent.label}" (${id}) added to registry.`))
  printInfo(`Test it with: polyagent ask ${id} "hello"`)
  console.log()
}

export function removeAgentCommand(id) {
  const agent = getAgentById(id)
  if (!agent) {
    printError(`Agent "${id}" not found in registry.`)
    process.exit(1)
  }
  removeAgent(id)
  console.log()
  console.log(chalk.yellow(`  Agent "${agent.label}" removed from registry.`))
  console.log()
}
