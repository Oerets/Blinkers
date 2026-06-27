import React, { useState, useEffect } from 'react'
import CalendarView from './components/CalendarView'
import HomePage from './components/HomePage'
import Settings from './components/Settings'
import type { CalendarEvent, FocusStatus } from '../../../shared/types'

type Tab = 'home' | 'calendar' | 'settings'

const TAB_LABELS: Record<Tab, string> = {
  home: '홈',
  calendar: '캘린더',
  settings: '설정'
}

export default function App(): React.ReactElement {
  const [tab, setTab] = useState<Tab>('home')
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [focusStatus, setFocusStatus] = useState<FocusStatus | null>(null)
  const [monitorError, setMonitorError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoAdded, setAutoAdded] = useState<{ apps: string[]; domains: string[] } | null>(null)

  useEffect(() => {
    window.api.listEvents().then(setEvents)

    const offStatus = window.api.onFocusStatus((s) => {
      setFocusStatus(s)
      setMonitorError(null)
    })
    const offError = (window.api as any).onFocusError?.((msg: string) => {
      setMonitorError(msg)
    })
    return () => {
      offStatus()
      offError?.()
    }
  }, [])

  async function handleGoalSubmit(input: string): Promise<void> {
    setLoading(true)
    setError(null)
    setAutoAdded(null)
    try {
      const result = await window.api.createEvents(input)
      setEvents((prev) => [...prev, ...result.events])
      if (result.addedApps.length > 0 || result.addedDomains.length > 0) {
        setAutoAdded({ apps: result.addedApps, domains: result.addedDomains })
        setTimeout(() => setAutoAdded(null), 5000)
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function handleDeleteEvent(id: number): Promise<void> {
    await window.api.deleteEvent(id)
    setEvents((prev) => prev.filter((e) => e.id !== id))
  }

  // 현재 진행 중인 일정 계산 (로컬 시간 기준)
  const now = new Date()
  const currentEvent =
    events.find((e) => new Date(e.start) <= now && new Date(e.end) >= now) ?? null

  const statusColor =
    focusStatus === 'FOCUSED' ? '#4ade80' : focusStatus === 'DISTRACTED' ? '#f75c5c' : '#666666'
  const statusLabel =
    focusStatus === 'FOCUSED' ? '집중 중' : focusStatus === 'DISTRACTED' ? '주의 분산' : '대기 중'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Titlebar */}
      <div className="titlebar">
        <span className="titlebar-title">🏇 Focus Agent</span>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: statusColor }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%',
            background: statusColor,
            boxShadow: focusStatus ? `0 0 6px ${statusColor}` : 'none'
          }} />
          {statusLabel}
        </div>
      </div>

      {/* Tab nav */}
      <div style={{
        display: 'flex', gap: 2, padding: '8px 16px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)'
      }}>
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '5px 16px', borderRadius: 'var(--radius-sm)',
              background: tab === t ? 'var(--accent)' : 'transparent',
              color: tab === t ? '#fff' : 'var(--text-muted)',
              fontWeight: tab === t ? 600 : 400
            }}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'home' && (
          <HomePage
            currentEvent={currentEvent}
            focusStatus={focusStatus}
            onSubmit={handleGoalSubmit}
            loading={loading}
            error={error}
            onGoToCalendar={() => setTab('calendar')}
          />
        )}
        {tab === 'calendar' && (
          <CalendarView events={events} onDeleteEvent={handleDeleteEvent} />
        )}
        {tab === 'settings' && <Settings />}
      </div>

      {/* Monitor error toast */}
      {monitorError && (
        <div style={{
          position: 'fixed', bottom: 12, right: 12, zIndex: 999,
          background: 'rgba(247,92,92,0.15)', border: '1px solid #f75c5c',
          borderRadius: 8, padding: '8px 14px', fontSize: 12, color: '#f75c5c',
          maxWidth: 360
        }}>
          ⚠ 모니터 오류: {monitorError.slice(0, 120)}
        </div>
      )}

      {/* 허용 목록 자동 추가 토스트 */}
      {autoAdded && (
        <div style={{
          position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)',
          zIndex: 999, background: 'var(--surface)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: 10, padding: '10px 16px', fontSize: 12,
          color: 'var(--text)', maxWidth: 420, boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          <span style={{ color: '#4ade80', fontSize: 14 }}>✓</span>
          <span>
            허용 목록에 자동 추가됨:
            {autoAdded.apps.length > 0 && <> <b>{autoAdded.apps.join(', ')}</b></>}
            {autoAdded.apps.length > 0 && autoAdded.domains.length > 0 && ','}
            {autoAdded.domains.length > 0 && <> <b>{autoAdded.domains.join(', ')}</b></>}
          </span>
        </div>
      )}
    </div>
  )
}

declare global {
  interface Window {
    api: {
      listEvents: () => Promise<CalendarEvent[]>
      createEvents: (input: string) => Promise<{ events: CalendarEvent[]; addedApps: string[]; addedDomains: string[] }>
      deleteEvent: (id: number) => Promise<void>
      getSettings: () => Promise<import('../../../shared/types').AppSettings>
      saveSettings: (partial: Partial<import('../../../shared/types').AppSettings>) => Promise<void>
      popupRespond: (action: 'continue' | 'stop') => Promise<void>
      onFocusAlert: (cb: (task: string, snapshot: import('../../../shared/types').SystemSnapshot) => void) => () => void
      onFocusStatus: (cb: (status: FocusStatus) => void) => () => void
    }
  }
}
