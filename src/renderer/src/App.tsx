import React, { useState, useEffect } from 'react'
import CalendarView from './components/CalendarView'
import GoalInput from './components/GoalInput'
import Settings from './components/Settings'
import type { CalendarEvent, FocusStatus } from '../../../shared/types'

type Tab = 'calendar' | 'settings'

export default function App(): React.ReactElement {
  const [tab, setTab] = useState<Tab>('calendar')
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [focusStatus, setFocusStatus] = useState<FocusStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api.listEvents().then(setEvents)

    const off = window.api.onFocusStatus((s) => setFocusStatus(s))
    return off
  }, [])

  async function handleGoalSubmit(input: string): Promise<void> {
    setLoading(true)
    setError(null)
    try {
      const newEvents = await window.api.createEvents(input)
      setEvents((prev) => [...prev, ...newEvents])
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

  const statusColor =
    focusStatus === 'FOCUSED' ? '#4ade80' : focusStatus === 'DISTRACTED' ? '#f75c5c' : '#7070a0'
  const statusLabel =
    focusStatus === 'FOCUSED' ? '집중 중' : focusStatus === 'DISTRACTED' ? '주의 분산' : '대기 중'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Titlebar */}
      <div className="titlebar">
        <span className="titlebar-title">Focus Agent</span>
        <div style={{ flex: 1 }} />
        {/* Focus status indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginRight: 8,
            fontSize: 12,
            color: statusColor
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: statusColor,
              boxShadow: `0 0 6px ${statusColor}`
            }}
          />
          {statusLabel}
        </div>
      </div>

      {/* Tab nav */}
      <div
        style={{
          display: 'flex',
          gap: 2,
          padding: '8px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)'
        }}
      >
        {(['calendar', 'settings'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '5px 14px',
              borderRadius: 'var(--radius-sm)',
              background: tab === t ? 'var(--accent)' : 'transparent',
              color: tab === t ? '#fff' : 'var(--text-muted)',
              fontWeight: tab === t ? 600 : 400
            }}
          >
            {t === 'calendar' ? '캘린더' : '설정'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'calendar' && (
          <>
            <GoalInput onSubmit={handleGoalSubmit} loading={loading} error={error} />
            <CalendarView events={events} onDeleteEvent={handleDeleteEvent} />
          </>
        )}
        {tab === 'settings' && <Settings />}
      </div>
    </div>
  )
}

// Augment window with our API
declare global {
  interface Window {
    api: {
      listEvents: () => Promise<CalendarEvent[]>
      createEvents: (input: string) => Promise<CalendarEvent[]>
      deleteEvent: (id: number) => Promise<void>
      getSettings: () => Promise<import('../../../shared/types').AppSettings>
      saveSettings: (
        partial: Partial<import('../../../shared/types').AppSettings>
      ) => Promise<void>
      popupRespond: (action: 'continue' | 'stop') => Promise<void>
      onFocusAlert: (
        cb: (task: string, snapshot: import('../../../shared/types').SystemSnapshot) => void
      ) => () => void
      onFocusStatus: (
        cb: (status: import('../../../shared/types').FocusStatus) => void
      ) => () => void
    }
  }
}
