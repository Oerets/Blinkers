import { Agent, JsonlLocalAgentStore } from '@cursor/sdk'
import { mkdtempSync, rmSync } from 'fs'
import { join } from 'path'
import os from 'os'
import type { CalendarEvent } from '../../shared/types'

export interface ParsedGoal {
  events: Omit<CalendarEvent, 'id'>[]
  allowedApps: string[]
  allowedDomains: string[]
}

export async function parseGoalToEvents(
  input: string,
  apiKey: string
): Promise<ParsedGoal> {
  const today = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long'
  })

  const prompt = `You are a schedule parser. Today is ${today}.
Parse the following text and respond with a JSON object.

IMPORTANT: Respond with ONLY a raw JSON object. No markdown, no code fences, no explanation.

Schema:
{
  "events": [{"title":"string","start":"YYYY-MM-DDTHH:mm","end":"YYYY-MM-DDTHH:mm","category":"work"|"study"|"break"|"personal"}],
  "allowedApps": ["AppName", ...],
  "allowedDomains": ["domain.com", ...]
}

Rules for events:
- If no date mentioned, use today's date.
- If only start time given, add 1 hour for end time.
- All times in ISO 8601 format (YYYY-MM-DDTHH:mm).

Rules for allowedApps / allowedDomains:
- Extract only desktop app names or websites EXPLICITLY mentioned as tools/resources to use.
- Examples: "VS Code 쓸거야" → allowedApps: ["VS Code"], "github.com 볼거야" → allowedDomains: ["github.com"]
- If nothing mentioned, use empty arrays [].
- For domains, extract just the domain (e.g. "github.com" not "https://github.com/user").

Text: "${input}"`

  const storeDir = mkdtempSync(join(os.tmpdir(), 'fa-'))
  let result
  try {
    result = await Agent.prompt(prompt, {
      apiKey,
      model: { id: 'composer-2.5' },
      local: { store: new JsonlLocalAgentStore(storeDir), cwd: storeDir }
    })
  } finally {
    try { rmSync(storeDir, { recursive: true, force: true }) } catch { /* ignore */ }
  }

  const text = result.result ?? ''
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Could not parse goal JSON from: ${text.slice(0, 200)}`)

  const parsed = JSON.parse(match[0]) as {
    events?: Omit<CalendarEvent, 'id'>[]
    allowedApps?: string[]
    allowedDomains?: string[]
  }

  return {
    events: parsed.events ?? [],
    allowedApps: (parsed.allowedApps ?? []).filter(Boolean),
    allowedDomains: (parsed.allowedDomains ?? []).filter(Boolean)
  }
}
