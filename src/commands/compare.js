import ora from 'ora'
import chalk from 'chalk'
import { getAvailableAgents } from '../registry.js'
import { invokeAgent } from '../invoke.js'
import { printResult, printHeader, printInfo, printError } from '../format.js'

function buildComparePrompt(task, lang) {
  const langHint = lang ? ` Use ${lang}.` : ''
  return `Write a complete, working solution for the following task.${langHint} Include only the code and a brief explanation.\n\nTask: ${task}`
}

export async function compareCommand(task, opts) {
  const allAgents = await getAvailableAgents()
  if (allAgents.length === 0) {
    printError('No agents installed. Run "polyagent list" to see what\'s available.')
    process.exit(1)
  }

  const agents = opts.agents
    ? opts.agents.split(',').map((id) => allAgents.find((a) => a.id === id.trim())).filter(Boolean)
    : allAgents

  if (agents.length === 0) {
    printError('None of the specified agents are installed.')
    process.exit(1)
  }

  const prompt = buildComparePrompt(task, opts.lang)

  printHeader(`Compare — ${task}`)
  printInfo(`Sending to ${agents.length} agents in parallel: ${agents.map((a) => a.label).join(', ')}`)
  console.log()

  const spinners = new Map(
    agents.map((a) => [a.id, ora({ text: `${a.label} solving…`, color: a.color }).start()])
  )

  const results = await Promise.all(
    agents.map(async (a) => {
      const r = await invokeAgent(a, prompt, { timeout: opts.timeout * 1000 })
      spinners.get(a.id).stop()
      return r
    })
  )

  for (const r of results) printResult(r)

  const successful = results.filter((r) => !r.error)
  const elapsed = results.map((r) => r.elapsed)
  const fastest = results.reduce((a, b) => (a.elapsed < b.elapsed ? a : b))

  console.log(chalk.bold('  Summary'))
  console.log(chalk.dim('  ─'.repeat(30)))
  for (const r of results) {
    const status = r.error ? chalk.red('✘ failed') : chalk.green('✔ success')
    console.log(`  ${r.label.padEnd(20)} ${status}  ${r.elapsed}ms`)
  }
  if (successful.length > 1) {
    console.log(chalk.dim(`\n  Fastest: ${fastest.label} (${fastest.elapsed}ms)`))
  }
  console.log()
}
