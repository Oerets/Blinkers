export interface ChromeTab {
  title: string
  url: string
  active: boolean
  windowId: number
}

export interface CalendarEvent {
  id?: number
  title: string
  start: string // ISO8601
  end: string   // ISO8601
  category: 'work' | 'study' | 'break' | 'personal'
}

export interface AppSettings {
  cursorApiKey: string
  allowedApps: string[]
  allowedDomains: string[]
  checkIntervalSeconds: number
  distractionThreshold: number
}

export interface SystemSnapshot {
  openApps: string[]        // Chrome 제외 실행 중인 앱 목록 (AppleScript)
  chromeTabs: ChromeTab[]   // 모든 Chrome 탭 (Chrome Extension)
  activeTab: ChromeTab | null // 현재 활성 탭
  timestamp: string
}

export type FocusStatus = 'FOCUSED' | 'DISTRACTED' | 'NO_TASK'

export interface DistractionDetail {
  activeTab: { title: string; url: string; domain: string } | null
  distractingDomains: string[]
  distractingApps: string[]
}

export interface IpcChannels {
  'events:create': (input: string) => Promise<CalendarEvent[]>
  'events:list': () => Promise<CalendarEvent[]>
  'events:delete': (id: number) => Promise<void>
  'settings:get': () => Promise<AppSettings>
  'settings:save': (settings: Partial<AppSettings>) => Promise<void>
  'popup:respond': (action: 'continue' | 'stop') => Promise<void>
  'focus:alert': (task: string, snapshot: SystemSnapshot) => void
  'focus:status': (status: FocusStatus) => void
}
