import { contextBridge, ipcRenderer } from 'electron'
import type { CalendarEvent, AppSettings, SystemSnapshot, FocusStatus } from '../shared/types'

const api = {
  // ── Events ─────────────────────────────────────────────────────────
  listEvents: (): Promise<CalendarEvent[]> => ipcRenderer.invoke('events:list'),
  createEvents: (input: string): Promise<CalendarEvent[]> =>
    ipcRenderer.invoke('events:create', input),
  deleteEvent: (id: number): Promise<void> => ipcRenderer.invoke('events:delete', id),

  // ── Settings ────────────────────────────────────────────────────────
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial: Partial<AppSettings>): Promise<void> =>
    ipcRenderer.invoke('settings:save', partial),

  // ── Popup ───────────────────────────────────────────────────────────
  popupRespond: (action: 'continue' | 'stop'): Promise<void> =>
    ipcRenderer.invoke('popup:respond', action),

  // ── Event listeners (main → renderer) ───────────────────────────────
  onFocusAlert: (cb: (task: string, snapshot: SystemSnapshot) => void) => {
    ipcRenderer.on('focus:alert', (_e, task, snapshot) => cb(task, snapshot))
    return () => ipcRenderer.removeAllListeners('focus:alert')
  },
  onFocusStatus: (cb: (status: FocusStatus) => void) => {
    ipcRenderer.on('focus:status', (_e, status) => cb(status))
    return () => ipcRenderer.removeAllListeners('focus:status')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
