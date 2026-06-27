import React, { useState, useRef } from 'react'
import type { CalendarEvent, FocusStatus } from '../../../../shared/types'

const CATEGORY_COLORS: Record<string, string> = {
  work: '#888888',
  study: '#777777',
  break: '#aaaaaa',
  personal: '#999999'
}

const CATEGORY_LABELS: Record<string, string> = {
  work: '업무',
  study: '학습',
  break: '휴식',
  personal: '개인'
}

function formatTimeRange(start: string, end: string): string {
  const fmt = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return `${fmt(new Date(start))} ~ ${fmt(new Date(end))}`
}

interface Props {
  currentEvent: CalendarEvent | null
  focusStatus: FocusStatus | null
  onSubmit: (input: string) => Promise<void>
  loading: boolean
  error: string | null
  onGoToCalendar: () => void
}

export default function HomePage({
  currentEvent,
  focusStatus,
  onSubmit,
  loading,
  error,
  onGoToCalendar
}: Props): React.ReactElement {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const examples = [
    '오늘 오전 9~12시 보고서 작성, 오후 2~4시 코딩',
    '내일 10시-12시 팀 미팅, 1시-3시 기획서 수정',
    '지금부터 2시간 동안 집중 개발'
  ]

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed || loading) return
    await onSubmit(trimmed)
    setValue('')
  }

  function handleKeyDown(e: React.KeyboardEvent): void {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit(e as unknown as React.FormEvent)
    }
  }

  const accentColor = currentEvent
    ? CATEGORY_COLORS[currentEvent.category] ?? '#888888'
    : '#888888'

  const focusDot =
    focusStatus === 'FOCUSED' ? '#4ade80'
    : focusStatus === 'DISTRACTED' ? '#f75c5c'
    : null

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      padding: '32px 32px 24px', gap: 28, overflow: 'auto'
    }}>
      {/* 현재 진행 중인 일정 카드 */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          🐎 지금 진행 중
        </div>

        {currentEvent ? (
          <div
            onClick={onGoToCalendar}
            style={{
              background: 'var(--surface)',
              border: `1px solid ${accentColor}40`,
              borderLeft: `3px solid ${accentColor}`,
              borderRadius: 12,
              padding: '16px 20px',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-2)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface)')}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                  {currentEvent.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {formatTimeRange(currentEvent.start, currentEvent.end)}
                  </span>
                  <span style={{
                    padding: '2px 8px', borderRadius: 10,
                    background: `${accentColor}20`, color: accentColor,
                    fontSize: 11, fontWeight: 500
                  }}>
                    {CATEGORY_LABELS[currentEvent.category] ?? currentEvent.category}
                  </span>
                </div>
              </div>

              {/* 집중 상태 배지 */}
              {focusDot && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: 11, color: focusDot,
                  background: `${focusDot}15`,
                  border: `1px solid ${focusDot}30`,
                  borderRadius: 20, padding: '4px 10px'
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: focusDot,
                    boxShadow: `0 0 5px ${focusDot}`
                  }} />
                  {focusStatus === 'FOCUSED' ? '집중 중' : '주의 분산'}
                </div>
              )}
            </div>

            {/* 진행 바 */}
            <div style={{ marginTop: 14 }}>
              {(() => {
                const start = new Date(currentEvent.start).getTime()
                const end = new Date(currentEvent.end).getTime()
                const now = Date.now()
                const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100))
                const remaining = Math.max(0, Math.round((end - now) / 60000))
                return (
                  <>
                    <div style={{
                      height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%', width: `${pct}%`,
                        background: accentColor, borderRadius: 2,
                        transition: 'width 1s linear'
                      }} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                      {remaining}분 남음 · {Math.round(pct)}% 완료
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        ) : (
          <div style={{
            background: 'var(--surface)', border: '1px dashed var(--border)',
            borderRadius: 12, padding: '20px', textAlign: 'center',
            color: 'var(--text-muted)', fontSize: 13
          }}>
            현재 진행 중인 일정이 없습니다
            <div style={{ marginTop: 6, fontSize: 11 }}>
              아래에 목표 계획을 입력해 일정을 추가하세요
            </div>
          </div>
        )}
      </div>

      {/* 목표 입력 */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          목표 계획 추가
        </div>

        <form onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="자연어로 오늘의 계획을 입력하세요&#10;예) 오늘 오전 9~12시 보고서 작성, 오후 2~4시 코딩"
            rows={3}
            style={{
              width: '100%', padding: '12px 14px', resize: 'none',
              lineHeight: 1.6, fontSize: 14, borderRadius: 10,
              marginBottom: 8
            }}
          />

          {error && (
            <div style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>{error}</div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* 예시 칩 */}
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', flex: 1, marginRight: 12 }}>
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setValue(ex)}
                  style={{
                    padding: '3px 10px', borderRadius: 12,
                    background: 'var(--surface-2)', color: 'var(--text-muted)',
                    fontSize: 11, border: '1px solid var(--border)'
                  }}
                >
                  {ex.length > 22 ? ex.slice(0, 22) + '…' : ex}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!value.trim() || loading}
              style={{
                padding: '9px 22px', borderRadius: 8, whiteSpace: 'nowrap',
                background: value.trim() && !loading ? 'var(--accent)' : 'var(--border)',
                color: '#fff', fontWeight: 600, fontSize: 14, flexShrink: 0
              }}
            >
              {loading ? '분석 중…' : '일정 추가 ⌘↵'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
