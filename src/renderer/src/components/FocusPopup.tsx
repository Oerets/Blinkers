import React, { useEffect, useState } from 'react'

export default function FocusPopup(): React.ReactElement {
  const [task, setTask] = useState('현재 작업')
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get('task')
    if (t) setTask(decodeURIComponent(t))
  }, [])

  async function respond(action: 'continue' | 'stop'): Promise<void> {
    setClosing(true)
    await window.api.popupRespond(action)
    window.close()
  }

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent'
      }}
    >
      <div
        style={{
          background: 'rgba(26, 26, 36, 0.96)',
          border: '1px solid rgba(124, 106, 247, 0.4)',
          borderRadius: 16,
          padding: '22px 24px',
          width: 340,
          backdropFilter: 'blur(20px)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,106,247,0.2)',
          opacity: closing ? 0 : 1,
          transform: closing ? 'scale(0.95)' : 'scale(1)',
          transition: 'opacity 0.2s, transform 0.2s'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 22 }}>⚠️</span>
          <span style={{ fontWeight: 700, fontSize: 16, color: '#e8e8f0' }}>집중력 확인</span>
        </div>

        {/* Task */}
        <div
          style={{
            background: 'rgba(124,106,247,0.12)',
            border: '1px solid rgba(124,106,247,0.25)',
            borderRadius: 8,
            padding: '8px 12px',
            marginBottom: 10,
            fontSize: 12,
            color: '#a090ff'
          }}
        >
          현재 할 일: <strong style={{ color: '#c4b8ff' }}>{task}</strong>
        </div>

        <p style={{ fontSize: 13, color: '#a0a0c0', marginBottom: 18, lineHeight: 1.6 }}>
          다른 앱이나 사이트를 사용하고 있는 것 같아요.
          <br />
          지금 집중하고 계신가요?
        </p>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => respond('continue')}
            style={{
              flex: 1,
              padding: '9px 0',
              borderRadius: 8,
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13
            }}
          >
            계속 작업하기
          </button>
          <button
            onClick={() => respond('stop')}
            style={{
              flex: 1,
              padding: '9px 0',
              borderRadius: 8,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              fontWeight: 500,
              fontSize: 13
            }}
          >
            오늘은 여기까지
          </button>
        </div>
      </div>
    </div>
  )
}
