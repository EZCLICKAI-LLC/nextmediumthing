import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from '../db/client.ts'

export interface AskOptions {
  system: string
  prompt: string
  /** Give up after this long. */
  timeoutMs?: number
  /**
   * Read-only file access for agents that read their own knowledge (Martha). The call runs
   * in this folder with only these tools allowed; anything else is refused, never asked.
   */
  files?: { cwd: string; tools: ('Read' | 'Glob' | 'Grep')[]; env?: Record<string, string> }
}

/** The thing that does the thinking. Swappable so an API key could replace the local CLI later. */
export interface BrainEngine {
  name: string
  ask(opts: AskOptions): Promise<string>
}

/**
 * Runs the Claude Code CLI already installed and signed in on this machine, so the
 * brain uses your subscription. Each call is a clean one-shot: no tools, no plugins,
 * no MCP servers, no saved session, and an empty working folder.
 */
export class ClaudeCliEngine implements BrainEngine {
  name = 'Claude Code (local)'
  private workdir = path.join(DATA_DIR, 'brain-workdir')

  constructor(private bin = process.env.HUB_CLAUDE_BIN || 'claude', private model = process.env.HUB_BRAIN_MODEL || '') {
    mkdirSync(this.workdir, { recursive: true })
  }

  ask({ system, prompt, timeoutMs = 5 * 60_000, files }: AskOptions): Promise<string> {
    const tools = files ? files.tools.join(',') : ''
    const args = [
      '-p',
      '--output-format', 'json',
      '--system-prompt', system,
      '--tools', tools,
      ...(files ? ['--allowedTools', tools, '--permission-mode', 'dontAsk'] : []),
      '--strict-mcp-config',
      '--setting-sources', '',
      '--no-session-persistence',
      '--disable-slash-commands',
    ]
    if (this.model) args.push('--model', this.model)

    // The hub may itself be started from inside a Claude Code session; don't let the child think it is nested.
    const env = { ...process.env, ...files?.env }
    delete env.CLAUDECODE
    delete env.CLAUDE_CODE_ENTRYPOINT

    return new Promise((resolve, reject) => {
      const child = spawn(this.bin, args, { cwd: files?.cwd ?? this.workdir, env, stdio: ['pipe', 'pipe', 'pipe'] })
      let out = ''
      let err = ''
      const timer = setTimeout(() => {
        child.kill('SIGTERM')
        reject(new Error(`The brain did not answer within ${Math.round(timeoutMs / 1000)} seconds.`))
      }, timeoutMs)
      child.stdout.on('data', (d) => (out += d))
      child.stderr.on('data', (d) => (err += d))
      child.on('error', (e: NodeJS.ErrnoException) => {
        clearTimeout(timer)
        reject(
          e.code === 'ENOENT'
            ? new Error('Could not find the `claude` command. Install Claude Code and sign in, then try again.')
            : e,
        )
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        try {
          const parsed = JSON.parse(out)
          if (parsed.is_error || typeof parsed.result !== 'string') {
            return reject(new Error(String(parsed.result || 'Claude Code returned an error.').slice(0, 600)))
          }
          resolve(parsed.result)
        } catch {
          reject(new Error((err || out || `Claude Code exited with code ${code}.`).trim().slice(0, 600)))
        }
      })
      child.stdin.end(prompt)
    })
  }
}

let engine: BrainEngine = new ClaudeCliEngine()
export const getEngine = () => engine
/** Used by tests to swap in a fake. */
export const setEngine = (e: BrainEngine) => void (engine = e)

// One call at a time: keeps usage predictable and avoids a pile of CLI processes.
let queue: Promise<unknown> = Promise.resolve()
export function ask(opts: AskOptions): Promise<string> {
  const run = queue.then(() => engine.ask(opts))
  queue = run.catch(() => undefined)
  return run
}

/** Pulls the first JSON value out of a model reply, tolerating code fences and stray prose. */
export function extractJson<T = unknown>(text: string): T {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim()
  const starts = [cleaned.indexOf('['), cleaned.indexOf('{')].filter((i) => i >= 0)
  if (starts.length === 0) throw new Error('The brain replied without the structured answer that was asked for.')
  const start = Math.min(...starts)
  const close = cleaned[start] === '[' ? ']' : '}'
  for (let end = cleaned.lastIndexOf(close); end > start; end = cleaned.lastIndexOf(close, end - 1)) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as T
    } catch {
      // keep shrinking until it parses
    }
  }
  throw new Error('The brain replied with something that could not be read as structured data.')
}
