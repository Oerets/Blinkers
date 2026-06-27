import { ipcMain, BrowserWindow } from 'electron'
import {
  listEvents,
  insertEvents,
  deleteEvent,
  getSettings,
  saveSettings
} from './db/database'
import { parseGoalToEvents } from './services/goalParser'

export function registerIpcHandlers(
  mainWindow: BrowserWindow,
  onSettingsSaved: () => void
): void {
  // ── Events ──────────────────────────────────────────────────────────

  ipcMain.handle('events:list', () => listEvents())

  ipcMain.handle('monitor:apps', () => {
    const { getNonChromeApps } = require('./monitor') as typeof import('./monitor')
    return getNonChromeApps()
  })

  ipcMain.handle('events:create', async (_event, input: string) => {
    const settings = getSettings()
    if (!settings.cursorApiKey) {
      throw new Error('Cursor API 키가 설정되지 않았습니다. 설정에서 입력해주세요.')
    }
    const { events, allowedApps, allowedDomains } = await parseGoalToEvents(input, settings.cursorApiKey)
    const inserted = insertEvents(events)

    // 입력에서 추출된 앱/도메인을 기존 허용 목록에 자동 병합
    const addedApps: string[] = []
    const addedDomains: string[] = []
    if (allowedApps.length > 0 || allowedDomains.length > 0) {
      const currentSettings = getSettings()
      const existingApps = currentSettings.allowedApps.map((a) => a.toLowerCase())
      const existingDomains = currentSettings.allowedDomains.map((d) => d.toLowerCase())

      for (const app of allowedApps) {
        if (!existingApps.includes(app.toLowerCase())) {
          addedApps.push(app)
        }
      }
      for (const domain of allowedDomains) {
        if (!existingDomains.includes(domain.toLowerCase())) {
          addedDomains.push(domain)
        }
      }

      if (addedApps.length > 0 || addedDomains.length > 0) {
        saveSettings({
          allowedApps: [...currentSettings.allowedApps, ...addedApps],
          allowedDomains: [...currentSettings.allowedDomains, ...addedDomains]
        })
        onSettingsSaved()
      }
    }

    return { events: inserted, addedApps, addedDomains }
  })

  ipcMain.handle('events:delete', (_event, id: number) => {
    deleteEvent(id)
  })

  // ── Settings ────────────────────────────────────────────────────────

  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:save', (_event, partial: Parameters<typeof saveSettings>[0]) => {
    // API 키 앞뒤 공백 제거
    if (typeof partial.cursorApiKey === 'string') {
      partial.cursorApiKey = partial.cursorApiKey.trim()
    }
    saveSettings(partial)
    onSettingsSaved()
  })

  // ── Popup response ──────────────────────────────────────────────────
  // (handled in main/index.ts via ipcMain.handle to access snoozedUntil)
}
