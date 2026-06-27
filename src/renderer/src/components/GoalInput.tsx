import React, { useState, useRef } from 'react'

interface Props {
  onSubmit: (input: string) => Promise<void>
  loading: boolean
  error: string | null
}

export default function GoalInput({ onSubmit, loading, error }: Props): React.ReactElement {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const examples = [
    '오늘 오전 9~12시 보고서 작성, 오후 2~4시 코딩, 4시부터 자유시간',
    '내일 10시-12시 팀 미팅, 1시-3시 기획서 수정',
    '월요일 9시-6시 프로젝트 개발 (점심 12-1시 제외)'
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

  return (
    <div
      style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)'
      }}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="목표 계획을 자연어로 입력하세요 (⌘+Enter로 전송)"
            rows={2}
            style={{
              width: '100%',
              padding: '8px 12px',
              resize: 'none',
              lineHeight: 1.5
            }}
          />
          {error && (
            <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{error}</div>
          )}
        </div>

        <button
          type="submit"
          disabled={!value.trim() || loading}
          style={{
            padding: '8px 18px',
            borderRadius: 'var(--radius-sm)',
            background: value.trim() && !loading ? 'var(--accent)' : 'var(--border)',
            color: '#fff',
            fontWeight: 600,
            height: 'fit-content',
            whiteSpace: 'nowrap'
          }}
        >
          {loading ? '분석 중…' : '일정 추가'}
        </button>
      </form>

      {/* Example chips */}
      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
        {examples.map((ex) => (
          <button
            key={ex}
            onClick={() => setValue(ex)}
            style={{
              padding: '3px 10px',
              borderRadius: 12,
              background: 'var(--surface-2)',
              color: 'var(--text-muted)',
              fontSize: 11,
              border: '1px solid var(--border)'
            }}
          >
            {ex.length > 30 ? ex.slice(0, 30) + '…' : ex}
          </button>
        ))}
      </div>
    </div>
  )
}
