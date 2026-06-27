import { Agent } from '@cursor/sdk'
import os from 'os'
import type { CalendarEvent } from '../../shared/types'

export async function parseGoalToEvents(
  input: string,
  apiKey: string
): Promise<Omit<CalendarEvent, 'id'>[]> {
  const today = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long'
  })

  const prompt = `You are a schedule parser. Today is ${today}.
Parse the following schedule text into a JSON array.
IMPORTANT: Respond with ONLY a raw JSON array. No markdown, no code fences, no explanation.

Schema: [{"title":"string","start":"YYYY-MM-DDTHH:mm","end":"YYYY-MM-DDTHH:mm","category":"work"|"study"|"break"|"personal"}]

Rules:
- If no date mentioned, use today's date.
- If only start time given, add 1 hour for end time.
- All times in ISO 8601 format (YYYY-MM-DDTHH:mm).

Schedule: "${input}"`

  const result = await Agent.prompt(prompt, {
    apiKey,
    model: { id: 'composer-2.5' },
    local: { cwd: os.tmpdir() }
  })

  const text = result.result ?? ''
  const match = text.match(/\[[\s\S]*?\]/)
  if (!match) throw new Error(`Could not parse schedule JSON from: ${text.slice(0, 200)}`)

  return JSON.parse(match[0]) as Omit<CalendarEvent, 'id'>[]
}
