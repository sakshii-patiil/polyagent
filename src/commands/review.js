import { readFileSync } from 'fs'
import { execSync } from 'child_process'
import ora from 'ora'
import chalk from 'chalk'
import { getAvailableAgents } from '../registry.js'
import { invokeAgent } from '../invoke.js'
import { printResult, printHeader, printError, printInfo } from '../format.js'

function getReviewTarget(opts) {
  if (opts.file) {
    const content = readFileSync(opts.file, 'utf8')
    return { source: opts.file, content }
  }

  try {
    const diff = execSync('git diff HEAD', { encoding: 'utf8' })
    if (diff.trim()) return { source: 'git diff HEAD', content: diff }

    const staged = execSync('git diff --cached', { encoding: 'utf8' })
    if (staged.trim()) return { source: 'git diff --cached (staged)', content: staged }
  } catch {
    // not a git repo — fall through
  }

  printError('Nothing to review. Pass --file <path> or run inside a git repo with changes.')
  process.exit(1)
}

function buildReviewPrompt(source, content, focus) {
  const focusLine = focus ? `Focus on: ${focus}\n\n` : ''
  return `You are a code reviewer. Review the following code and provide specific, actionable feedback.\n${focusLine}Source: ${source}\n\n\`\`\`\n${content}\n\`\`\``
}

export async function reviewCommand(opts) {
  const agents = await getAvailableAgents()
  if (agents.length === 0) {
    printError('No agents installed. Run "polyagent list" to see what\'s available.')
    process.exit(1)
  }

  const { source, content } = getReviewTarget(opts)
  const prompt = buildReviewPrompt(source, content, opts.focus)

  printHeader(`Code Review — ${source}`)
  printInfo(`Running ${agents.length} reviewers in parallel: ${agents.map((a) => a.label).join(', ')}`)

  const spinners = new Map(
    agents.map((a) => [a.id, ora({ text: `${a.label} reviewing…`, color: a.color }).start()])
  )

  const results = await Promise.all(
    agents.map(async (a) => {
      const r = await invokeAgent(a, prompt, { timeout: opts.timeout * 1000 })
      spinners.get(a.id).stop()
      return r
    })
  )

  for (const r of results) printResult(r)

  const errors = results.filter((r) => r.error)
  if (errors.length > 0) {
    console.log(chalk.dim(`  ${errors.length} agent(s) failed: ${errors.map((r) => r.label).join(', ')}\n`))
  }
}
