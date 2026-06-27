import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import type { CalendarEvent, AppSettings } from '../../shared/types'

let db: Database.Database

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), 'focus-agent.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    migrate(db)
  }
  return db
}

function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      title     TEXT NOT NULL,
      start     TEXT NOT NULL,
      end       TEXT NOT NULL,
      category  TEXT NOT NULL DEFAULT 'work',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)

  const defaults: Record<string, string> = {
    cursor_api_key: '',
    allowed_apps: JSON.stringify([
      'Cursor', 'Visual Studio Code', 'Terminal', 'iTerm2',
      'Notion', 'Finder', 'Safari', 'Google Chrome'
    ]),
    allowed_domains: JSON.stringify([
      'github.com', 'stackoverflow.com', 'notion.so',
      'docs.google.com', 'localhost'
    ]),
    check_interval_seconds: '60',
    distraction_threshold: '2'
  }

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
  for (const [key, value] of Object.entries(defaults)) {
    insert.run(key, value)
  }
}

// ── Events ────────────────────────────────────────────────────────────

export function listEvents(): CalendarEvent[] {
  return getDb()
    .prepare('SELECT * FROM events ORDER BY start ASC')
    .all() as CalendarEvent[]
}

export function insertEvents(events: Omit<CalendarEvent, 'id'>[]): CalendarEvent[] {
  const stmt = getDb().prepare(
    'INSERT INTO events (title, start, end, category) VALUES (@title, @start, @end, @category)'
  )
  const insertMany = getDb().transaction((evts: Omit<CalendarEvent, 'id'>[]) =>
    evts.map((e) => {
      const info = stmt.run(e)
      return { ...e, id: Number(info.lastInsertRowid) }
    })
  )
  return insertMany(events)
}

export function deleteEvent(id: number): void {
  getDb().prepare('DELETE FROM events WHERE id = ?').run(id)
}

export function getCurrentEvent(): CalendarEvent | null {
  // LLM이 저장하는 시간은 로컬 타임(YYYY-MM-DDTHH:mm, 타임존 없음).
  // new Date().toISOString()은 UTC(Z 접미사)라 문자열 비교 시 9시간 차이 발생 → 반드시 로컬 시간 사용.
  const now = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  const localNow = [
    now.getFullYear(),
    '-',
    pad(now.getMonth() + 1),
    '-',
    pad(now.getDate()),
    'T',
    pad(now.getHours()),
    ':',
    pad(now.getMinutes()),
    ':',
    pad(now.getSeconds())
  ].join('')

  return (
    (getDb()
      .prepare(
        `SELECT * FROM events
         WHERE start <= ? AND end >= ?
         ORDER BY start ASC LIMIT 1`
      )
      .get(localNow, localNow) as CalendarEvent | undefined) ?? null
  )
}

// ── Settings ──────────────────────────────────────────────────────────

export function getSetting(key: string): string | null {
  const row = getDb()
    .prepare('SELECT value FROM settings WHERE key = ?')
    .get(key) as { value: string } | undefined
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  getDb()
    .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
    .run(key, value)
}

export function getSettings(): AppSettings {
  return {
    cursorApiKey: getSetting('cursor_api_key') ?? '',
    allowedApps: JSON.parse(getSetting('allowed_apps') ?? '[]'),
    allowedDomains: JSON.parse(getSetting('allowed_domains') ?? '[]'),
    checkIntervalSeconds: parseInt(getSetting('check_interval_seconds') ?? '60'),
    distractionThreshold: parseInt(getSetting('distraction_threshold') ?? '2')
  }
}

export function saveSettings(partial: Partial<AppSettings>): void {
  const map: Record<keyof AppSettings, string> = {
    cursorApiKey: 'cursor_api_key',
    allowedApps: 'allowed_apps',
    allowedDomains: 'allowed_domains',
    checkIntervalSeconds: 'check_interval_seconds',
    distractionThreshold: 'distraction_threshold'
  }
  for (const [field, key] of Object.entries(map) as [keyof AppSettings, string][]) {
    if (field in partial) {
      const val = partial[field]
      setSetting(
        key,
        Array.isArray(val) ? JSON.stringify(val) : String(val)
      )
    }
  }
}
