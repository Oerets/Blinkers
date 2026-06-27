import React, { useEffect, useState } from 'react'
import type { DistractionDetail } from '../../../../shared/types'

export default function FocusPopup(): React.ReactElement {
  const [task, setTask] = useState('현재 작업')
  const [detail, setDetail] = useState<DistractionDetail | null>(null)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get('task')
    if (t) setTask(decodeURIComponent(t))

    const off = (window.api as any).onPopupData?.((d: DistractionDetail) => setDetail(d))
    return () => off?.()
  }, [])

  async function respond(action: 'continue' | 'stop'): Promise<void> {
    setClosing(true)
    await window.api.popupRespond(action)
    window.close()
  }

  const hasDistraction =
    detail &&
    (detail.distractingApps.length > 0 ||
      detail.distractingDomains.length > 0 ||
      detail.activeTab)

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'transparent'
    }}>
      <div style={{
        background: 'rgba(20, 20, 20, 0.97)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 16,
        padding: '20px 22px',
        width: 350,
        backdropFilter: 'blur(20px)',
        boxShadow: '0 8px 40px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05)',
        opacity: closing ? 0 : 1,
        transform: closing ? 'scale(0.95)' : 'scale(1)',
        transition: 'opacity 0.2s, transform 0.2s'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 20 }}>⚠️</span>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#e0e0e0' }}>집중력 확인</span>
        </div>

        {/* Current task */}
        <div style={{
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 8, padding: '7px 11px', marginBottom: 12,
          fontSize: 12, color: '#aaaaaa'
        }}>
          할 일: <strong style={{ color: '#e0e0e0' }}>{task}</strong>
        </div>

        {/* Distraction detail */}
        {hasDistraction ? (
          <div style={{
            background: 'rgba(247,92,92,0.07)',
            border: '1px solid rgba(247,92,92,0.2)',
            borderRadius: 8, padding: '10px 12px', marginBottom: 14
          }}>
            <div style={{ fontSize: 11, color: '#f75c5c', fontWeight: 600, marginBottom: 8 }}>
              현재 켜져 있는 방해 요소
            </div>

            {/* Active Chrome tab */}
            {detail?.activeTab && (
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 10, color: '#888888', marginRight: 5 }}>크롬 활성 탭</span>
                <div style={{
                  fontSize: 12, color: '#e0e0e0',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                }}>
                  {detail.activeTab.title || detail.activeTab.domain}
                </div>
                <div style={{ fontSize: 10, color: '#666666' }}>
                  {detail.activeTab.domain}
                </div>
              </div>
            )}

            {/* Other distracting domains */}
            {detail && detail.distractingDomains.filter(d =>
              d !== detail.activeTab?.domain
            ).length > 0 && (
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 10, color: '#888888' }}>열린 탭 (도메인)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {detail.distractingDomains
                    .filter(d => d !== detail.activeTab?.domain)
                    .slice(0, 5)
                    .map(d => (
                      <span key={d} style={{
                        fontSize: 10, padding: '2px 7px',
                        background: 'rgba(247,92,92,0.12)',
                        border: '1px solid rgba(247,92,92,0.2)',
                        borderRadius: 10, color: '#cc8888'
                      }}>{d}</span>
                    ))}
                </div>
              </div>
            )}

            {/* Distracting apps */}
            {detail && detail.distractingApps.length > 0 && (
              <div>
                <span style={{ fontSize: 10, color: '#888888' }}>실행 중인 앱</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {detail.distractingApps.slice(0, 5).map(a => (
                    <span key={a} style={{
                      fontSize: 10, padding: '2px 7px',
                      background: 'rgba(247,92,92,0.12)',
                      border: '1px solid rgba(247,92,92,0.2)',
                      borderRadius: 10, color: '#cc8888'
                    }}>{a}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p style={{ fontSize: 12, color: '#888888', marginBottom: 14, lineHeight: 1.6 }}>
            지금 집중하고 계신가요?
          </p>
        )}

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => respond('continue')}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 8,
              background: 'var(--accent)', color: '#fff',
              fontWeight: 600, fontSize: 13
            }}
          >
            계속 작업하기
          </button>
          <button
            onClick={() => respond('stop')}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 8,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#8080a0', fontWeight: 500, fontSize: 13
            }}
          >
            오늘은 여기까지
          </button>
        </div>
      </div>
    </div>
  )
}
