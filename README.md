# polyagent

> Universal CLI orchestrator for AI coding agents — Claude, Codex, Cursor, Gemini, and more.

Run all your AI coding assistants from a single terminal command. Ask them the same question, review code in parallel, run adversarial debates, or compare solutions side by side.

---

## Install

```bash
npm install -g polyagent
```

Or run without installing:

```bash
npx polyagent list
```

---

## Supported Agents

| Agent | CLI package | Status |
|---|---|---|
| Claude Code | `claude` (Anthropic) | ✔ supported |
| OpenAI Codex | `npm i -g @openai/codex` | ✔ supported |
| Cursor | `cursor` (Cursor app) | ✔ supported |
| Gemini CLI | `npm i -g @google/gemini-cli` | ✔ supported |
| OpenCode | `npm i -g opencode-ai` | ✔ supported |
| Aider | `pip install aider-chat` | ✔ supported |
| Goose | github.com/block/goose | ✔ supported |
| Amazon Q | AWS installer | ✔ supported |

Only installed agents are used — missing ones are skipped automatically.

---

## Usage

### See what's installed
```bash
polyagent list
```

### Ask one agent
```bash
polyagent ask claude "explain async/await"
polyagent ask codex "what is a closure"
```

### Ask ALL installed agents in parallel
```bash
polyagent ask all "review this: function add(a,b){ return a+b }"
```

### Review code (uses git diff by default)
```bash
polyagent review
polyagent review --file src/app.js
polyagent review --file api.py --focus security
```

### Compare solutions side by side
```bash
polyagent compare "write a debounce function in JavaScript"
polyagent compare "binary search in Python" --lang python
polyagent compare "sort algorithm" --agents claude,codex
```

### Council — adversarial debate
One agent proposes, others challenge, one synthesizes a final recommendation.
```bash
polyagent council "REST vs GraphQL for a mobile app"
polyagent council "monorepo vs separate repos" --proposer codex --synthesizer claude
```

---

## Add any new agent

When a new coding AI launches, add it in one command:

```bash
polyagent add <id> "<invoke-command>" --label "Agent Name" --color blue
```

The `{{prompt}}` placeholder is replaced with your actual prompt at runtime.

```bash
# Example: add a hypothetical new agent
polyagent add newai 'newai chat "{{prompt}}"' --label "New AI" --color magenta
```

Remove it:
```bash
polyagent remove newai
```

Your custom agents are saved to `~/.polyagent/registry.json`.

---

## Commands

| Command | Description |
|---|---|
| `polyagent list` | List all agents and install status |
| `polyagent ask <agent\|all> "<prompt>"` | Ask one or all agents |
| `polyagent review` | All agents review git diff or a file |
| `polyagent compare "<task>"` | Same task sent to all agents, results side by side |
| `polyagent council "<topic>"` | Propose → challenge → synthesize debate |
| `polyagent add <id> "<cmd>"` | Register a new agent |
| `polyagent remove <id>` | Remove an agent |

### Global options (on any command)
```
-t, --timeout <seconds>   Per-agent timeout (default: 120)
```

### review options
```
-f, --file <path>         Review a file instead of git diff
--focus <area>            Focus area: security, performance, readability, etc.
```

### compare options
```
--agents <ids>            Comma-separated agent IDs (default: all available)
--lang <language>         Hint the programming language
```

### council options
```
--proposer <id>           Agent that proposes (default: first available)
--synthesizer <id>        Agent that synthesizes (default: second available)
-n, --limit <count>       Max number of challengers
```

---

## How it works

Each agent is defined in a registry (`defaults/registry.json`) with:
- an `id` and display `label`
- a `check` command to detect if it's installed
- an `invoke` command template using `{{prompt}}` as placeholder
- output format (`text` or `json`) and optional `jsonPath` for extraction

Agents run as subprocesses. polyagent captures stdout, normalizes output, and displays it with colored bordered panels per agent.

---

## Contributing

Pull requests welcome. To add built-in support for a new agent, edit [`defaults/registry.json`](defaults/registry.json) and open a PR.

---

## License

MIT
