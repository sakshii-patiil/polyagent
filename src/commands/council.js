import ora from 'ora'
import chalk from 'chalk'
import { getAvailableAgents, getAgentById } from '../registry.js'
import { invokeAgent } from '../invoke.js'
import { printResult, printHeader, printInfo, printError } from '../format.js'

function buildProposerPrompt(topic) {
  return `You are proposing a solution to this problem. Be specific and concrete.\n\nProblem: ${topic}\n\nProvide your best solution with reasoning.`
}

function buildChallengerPrompt(topic, proposal, proposerLabel) {
  return `You are a critical reviewer. ${proposerLabel} proposed the following solution to "${topic}".\n\nProposal:\n${proposal}\n\nChallenge this proposal. Point out flaws, edge cases, security issues, or better alternatives. Be specific.`
}

function buildSynthesisPrompt(topic, proposal, challenges, proposerLabel, challengerLabels) {
  const challengeBlock = challenges
    .map((c, i) => `Challenger ${i + 1} (${challengerLabels[i]}):\n${c}`)
    .join('\n\n')

  return `You are synthesizing a debate about: "${topic}"\n\nOriginal proposal by ${proposerLabel}:\n${proposal}\n\nChallenges:\n${challengeBlock}\n\nSynthesize the best final recommendation, incorporating valid criticisms and rejecting weak ones. Be decisive.`
}

export async function councilCommand(topic, opts) {
  const allAgents = await getAvailableAgents()
  if (allAgents.length < 2) {
    printError('Council needs at least 2 installed agents.')
    process.exit(1)
  }

  let proposer, challengers, synthesizer

  if (opts.proposer) {
    proposer = getAgentById(opts.proposer)
    if (!proposer) { printError(`Unknown agent: ${opts.proposer}`); process.exit(1) }
  } else {
    proposer = allAgents[0]
  }

  challengers = allAgents.filter((a) => a.id !== proposer.id)
  if (opts.limit) challengers = challengers.slice(0, parseInt(opts.limit))

  synthesizer = opts.synthesizer
    ? getAgentById(opts.synthesizer)
    : allAgents.find((a) => a.id !== proposer.id) ?? allAgents[0]

  printHeader(`Council: ${topic}`)
  printInfo(`Proposer: ${proposer.label}`)
  printInfo(`Challengers: ${challengers.map((a) => a.label).join(', ')}`)
  printInfo(`Synthesizer: ${synthesizer.label}`)
  console.log()

  // Round 1: Proposal
  console.log(chalk.bold('  Round 1 — Proposal'))
  let spinner = ora({ text: `${proposer.label} proposing…`, color: proposer.color }).start()
  const proposal = await invokeAgent(proposer, buildProposerPrompt(topic), { timeout: opts.timeout * 1000 })
  spinner.stop()
  printResult(proposal)

  if (proposal.error) {
    printError('Proposer failed — aborting council.')
    process.exit(1)
  }

  // Round 2: Challenges (parallel)
  console.log(chalk.bold('  Round 2 — Challenges'))
  const challengeSpinners = new Map(
    challengers.map((a) => [a.id, ora({ text: `${a.label} challenging…`, color: a.color }).start()])
  )
  const challenges = await Promise.all(
    challengers.map(async (a) => {
      const r = await invokeAgent(
        a,
        buildChallengerPrompt(topic, proposal.output, proposer.label),
        { timeout: opts.timeout * 1000 }
      )
      challengeSpinners.get(a.id).stop()
      return r
    })
  )
  for (const c of challenges) printResult(c)

  // Round 3: Synthesis
  const validChallenges = challenges.filter((c) => !c.error)
  if (validChallenges.length === 0) {
    printError('All challengers failed — no synthesis possible.')
    process.exit(1)
  }

  console.log(chalk.bold('  Round 3 — Synthesis'))
  spinner = ora({ text: `${synthesizer.label} synthesizing…`, color: synthesizer.color }).start()
  const synthesis = await invokeAgent(
    synthesizer,
    buildSynthesisPrompt(
      topic,
      proposal.output,
      validChallenges.map((c) => c.output),
      proposer.label,
      validChallenges.map((c) => c.label)
    ),
    { timeout: opts.timeout * 1000 }
  )
  spinner.stop()
  printResult(synthesis)
}
