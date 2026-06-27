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

  ipcMain.handle('events:create', async (_event, input: string) => {
    const settings = getSettings()
    if (!settings.cursorApiKey) {
      throw new Error('Cursor API 키가 설정되지 않았습니다. 설정에서 입력해주세요.')
    }
    const parsed = await parseGoalToEvents(input, settings.cursorApiKey)
    return insertEvents(parsed)
  })

  ipcMain.handle('events:delete', (_event, id: number) => {
    deleteEvent(id)
  })

  // ── Settings ────────────────────────────────────────────────────────

  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:save', (_event, partial: Parameters<typeof saveSettings>[0]) => {
    saveSettings(partial)
    onSettingsSaved()
  })

  // ── Popup response ──────────────────────────────────────────────────
  // (handled in main/index.ts via ipcMain.handle to access snoozedUntil)
}
