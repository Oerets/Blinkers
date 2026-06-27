import { contextBridge, ipcRenderer } from 'electron'
import type { CalendarEvent, AppSettings, SystemSnapshot, FocusStatus } from '../shared/types'

const api = {
  // ── Events ─────────────────────────────────────────────────────────
  listEvents: (): Promise<CalendarEvent[]> => ipcRenderer.invoke('events:list'),
  createEvents: (input: string): Promise<{ events: CalendarEvent[]; addedApps: string[]; addedDomains: string[] }> =>
    ipcRenderer.invoke('events:create', input),
  deleteEvent: (id: number): Promise<void> => ipcRenderer.invoke('events:delete', id),

  // ── Monitor ─────────────────────────────────────────────────────────
  getRunningApps: (): Promise<string[]> => ipcRenderer.invoke('monitor:apps'),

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
  },
  onFocusError: (cb: (message: string) => void) => {
    ipcRenderer.on('focus:error', (_e, message) => cb(message))
    return () => ipcRenderer.removeAllListeners('focus:error')
  },
  onPopupData: (cb: (detail: import('../shared/types').DistractionDetail) => void) => {
    ipcRenderer.on('popup:data', (_e, detail) => cb(detail))
    return () => ipcRenderer.removeAllListeners('popup:data')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
