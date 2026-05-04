import chalk from 'chalk'

const COLORS = {
  cyan: chalk.cyan,
  green: chalk.green,
  magenta: chalk.magenta,
  yellow: chalk.yellow,
  blue: chalk.blue,
  red: chalk.red,
  white: chalk.white,
  greenBright: chalk.greenBright,
}

function colorize(color, text) {
  return (COLORS[color] ?? chalk.white)(text)
}

function separator(label, color, width = 72) {
  const bar = '─'.repeat(Math.max(0, width - label.length - 3))
  return colorize(color, `┌─ ${label} ${bar}`)
}

function footer(color, elapsed, width = 72) {
  const time = `${elapsed}ms`
  const bar = '─'.repeat(Math.max(0, width - time.length - 3))
  return colorize(color, `└─ ${time} ${bar}`)
}

export function printResult(result) {
  console.log()
  console.log(separator(result.label, result.color))
  if (result.error) {
    console.log(chalk.red(`  ERROR: ${result.error}`))
  } else {
    const lines = (result.output ?? '').split('\n')
    for (const line of lines) {
      console.log(`  ${line}`)
    }
  }
  console.log(footer(result.color, result.elapsed))
}

export function printResults(results) {
  for (const r of results) printResult(r)
  console.log()
}

export function printAgentTable(agents) {
  const maxLabel = Math.max(...agents.map((a) => a.label.length), 5)
  const maxId = Math.max(...agents.map((a) => a.id.length), 2)

  console.log()
  console.log(
    chalk.bold(
      `  ${'ID'.padEnd(maxId + 2)}${'NAME'.padEnd(maxLabel + 2)}STATUS`
    )
  )
  console.log(chalk.dim('  ' + '─'.repeat(maxId + maxLabel + 14)))

  for (const a of agents) {
    const status = a.installed
      ? chalk.green('✔  installed')
      : chalk.dim('✘  not found')
    console.log(
      `  ${colorize(a.color, a.id.padEnd(maxId + 2))}${a.label.padEnd(maxLabel + 2)}${status}`
    )
  }
  console.log()
}

export function printHeader(title) {
  console.log()
  console.log(chalk.bold.white(`  ◆ ${title}`))
  console.log(chalk.dim('  ' + '─'.repeat(60)))
}

export function printError(msg) {
  console.error(chalk.red(`\n  ✖ ${msg}\n`))
}

export function printInfo(msg) {
  console.log(chalk.dim(`  → ${msg}`))
}
