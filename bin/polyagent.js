#!/usr/bin/env node
import { program } from 'commander'
import chalk from 'chalk'
import { listCommand } from '../src/commands/list.js'
import { askCommand } from '../src/commands/ask.js'
import { reviewCommand } from '../src/commands/review.js'
import { councilCommand } from '../src/commands/council.js'
import { compareCommand } from '../src/commands/compare.js'
import { addAgentCommand, removeAgentCommand } from '../src/commands/add.js'

const BANNER = chalk.bold.cyan(`
  ██████╗  ██████╗ ██╗  ██╗   ██╗ █████╗  ██████╗ ███████╗███╗   ██╗████████╗
  ██╔══██╗██╔═══██╗██║  ╚██╗ ██╔╝██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝
  ██████╔╝██║   ██║██║   ╚████╔╝ ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║
  ██╔═══╝ ██║   ██║██║    ╚██╔╝  ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║
  ██║     ╚██████╔╝███████╗██║   ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║
  ╚═╝      ╚═════╝ ╚══════╝╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝
`) + chalk.dim('  Universal AI Coding Agent Orchestrator\n')

program
  .name('polyagent')
  .description('Orchestrate Claude, Codex, Cursor, Gemini and any other coding AI from one CLI')
  .version('0.1.0')
  .addHelpText('beforeAll', BANNER)

// ─── list ────────────────────────────────────────────────────────────────────
program
  .command('list')
  .alias('ls')
  .description('List all registered agents and their install status')
  .action(listCommand)

// ─── ask ─────────────────────────────────────────────────────────────────────
program
  .command('ask <agent> <prompt>')
  .description('Ask a specific agent a question (use "all" to ask every installed agent)')
  .option('-t, --timeout <seconds>', 'Timeout per agent in seconds', '120')
  .action(askCommand)

// ─── review ──────────────────────────────────────────────────────────────────
program
  .command('review')
  .description('Send current git diff (or a file) to all agents for parallel code review')
  .option('-f, --file <path>', 'Review a specific file instead of git diff')
  .option('--focus <area>', 'Focus the review on a specific area (e.g. "security", "performance")')
  .option('-t, --timeout <seconds>', 'Timeout per agent in seconds', '120')
  .action(reviewCommand)

// ─── council ─────────────────────────────────────────────────────────────────
program
  .command('council <topic>')
  .description('Adversarial debate: one agent proposes, others challenge, one synthesizes')
  .option('--proposer <id>', 'Agent that proposes the solution (default: first available)')
  .option('--synthesizer <id>', 'Agent that synthesizes the debate (default: second available)')
  .option('-n, --limit <count>', 'Max number of challengers')
  .option('-t, --timeout <seconds>', 'Timeout per agent in seconds', '120')
  .action(councilCommand)

// ─── compare ─────────────────────────────────────────────────────────────────
program
  .command('compare <task>')
  .description('Send the same coding task to all agents and show solutions side by side')
  .option('--agents <ids>', 'Comma-separated list of agent IDs to use (default: all available)')
  .option('--lang <language>', 'Programming language to use')
  .option('-t, --timeout <seconds>', 'Timeout per agent in seconds', '120')
  .action(compareCommand)

// ─── add ─────────────────────────────────────────────────────────────────────
program
  .command('add <id> <invoke-command>')
  .description('Register a new agent (use {{prompt}} as placeholder in invoke command)')
  .option('--label <name>', 'Human-readable name')
  .option('--check <cmd>', 'Command to verify the agent is installed')
  .option('--color <color>', 'Terminal color (chalk color name)')
  .option('--format <format>', 'Output format: text or json', 'text')
  .option('--json-path <path>', 'Dot-path to extract from JSON output (e.g. result.text)')
  .action(addAgentCommand)

// ─── remove ──────────────────────────────────────────────────────────────────
program
  .command('remove <id>')
  .alias('rm')
  .description('Remove an agent from the registry')
  .action(removeAgentCommand)

program.parse()
