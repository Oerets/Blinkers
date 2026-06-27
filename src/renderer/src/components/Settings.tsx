import React, { useState, useEffect } from 'react'
import type { AppSettings } from '../../../../shared/types'

export default function Settings(): React.ReactElement {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [newApp, setNewApp] = useState('')
  const [newDomain, setNewDomain] = useState('')

  useEffect(() => {
    window.api.getSettings().then(setSettings)
  }, [])

  if (!settings) return <div style={{ padding: 24, color: 'var(--text-muted)' }}>로딩 중…</div>

  async function save(): Promise<void> {
    if (!settings) return
    setSaving(true)
    await window.api.saveSettings(settings)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function addApp(): void {
    const app = newApp.trim()
    if (!app || settings!.allowedApps.includes(app)) return
    setSettings((s) => s && { ...s, allowedApps: [...s.allowedApps, app] })
    setNewApp('')
  }

  function removeApp(app: string): void {
    setSettings((s) => s && { ...s, allowedApps: s.allowedApps.filter((a) => a !== app) })
  }

  function addDomain(): void {
    const d = newDomain.trim()
    if (!d || settings!.allowedDomains.includes(d)) return
    setSettings((s) => s && { ...s, allowedDomains: [...s.allowedDomains, d] })
    setNewDomain('')
  }

  function removeDomain(d: string): void {
    setSettings((s) => s && { ...s, allowedDomains: s.allowedDomains.filter((x) => x !== d) })
  }

  const chipStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '3px 10px 3px 12px',
    borderRadius: 16,
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    fontSize: 12,
    color: 'var(--text)',
    margin: '3px'
  }

  const removeBtn: React.CSSProperties = {
    background: 'none',
    color: 'var(--text-muted)',
    fontSize: 14,
    lineHeight: 1,
    padding: 0
  }

  return (
    <div style={{ padding: '20px 24px', overflow: 'auto', flex: 1 }}>
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 24 }}>설정</h2>

      {/* API Key */}
      <section style={{ marginBottom: 28 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
          Cursor API 키
        </label>
        <p style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 8 }}>
          Cursor Dashboard → API Keys 에서 발급 (
          <a
            href="https://cursor.com/dashboard/integrations"
            style={{ color: 'var(--accent)' }}
            onClick={(e) => {
              e.preventDefault()
              window.open('https://cursor.com/dashboard/integrations')
            }}
          >
            cursor.com/dashboard/integrations
          </a>
          )
        </p>
        <input
          type="password"
          value={settings.cursorApiKey}
          onChange={(e) => setSettings((s) => s && { ...s, cursorApiKey: e.target.value })}
          placeholder="cursor_xxxxxxxxxxxxxxxx"
          style={{ width: '100%', maxWidth: 480, padding: '7px 12px' }}
        />
      </section>

      {/* Monitor interval */}
      <section style={{ marginBottom: 28 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
          모니터링 주기 (초)
        </label>
        <input
          type="number"
          min={10}
          max={300}
          value={settings.checkIntervalSeconds}
          onChange={(e) =>
            setSettings((s) => s && { ...s, checkIntervalSeconds: parseInt(e.target.value) })
          }
          style={{ width: 100, padding: '7px 12px' }}
        />
        <span style={{ marginLeft: 10, color: 'var(--text-muted)', fontSize: 12 }}>
          분산 판정 {settings.distractionThreshold}회 연속 시 알림
        </span>
      </section>

      {/* Distraction threshold */}
      <section style={{ marginBottom: 28 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
          알림 민감도 (연속 분산 횟수)
        </label>
        <input
          type="number"
          min={1}
          max={10}
          value={settings.distractionThreshold}
          onChange={(e) =>
            setSettings((s) => s && { ...s, distractionThreshold: parseInt(e.target.value) })
          }
          style={{ width: 80, padding: '7px 12px' }}
        />
      </section>

      {/* Allowed Apps */}
      <section style={{ marginBottom: 28 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>허용 앱</label>
        <div style={{ marginBottom: 10 }}>
          {settings.allowedApps.map((app) => (
            <span key={app} style={chipStyle}>
              {app}
              <button style={removeBtn} onClick={() => removeApp(app)}>
                ×
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={newApp}
            onChange={(e) => setNewApp(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addApp()}
            placeholder="앱 이름 추가 (Enter)"
            style={{ width: 220, padding: '6px 10px' }}
          />
          <button
            onClick={addApp}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-2)',
              color: 'var(--text)',
              border: '1px solid var(--border)'
            }}
          >
            추가
          </button>
        </div>
      </section>

      {/* Allowed Domains */}
      <section style={{ marginBottom: 32 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>허용 도메인</label>
        <div style={{ marginBottom: 10 }}>
          {settings.allowedDomains.map((d) => (
            <span key={d} style={chipStyle}>
              {d}
              <button style={removeBtn} onClick={() => removeDomain(d)}>
                ×
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addDomain()}
            placeholder="예: github.com (Enter)"
            style={{ width: 220, padding: '6px 10px' }}
          />
          <button
            onClick={addDomain}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-2)',
              color: 'var(--text)',
              border: '1px solid var(--border)'
            }}
          >
            추가
          </button>
        </div>
      </section>

      <button
        onClick={save}
        disabled={saving}
        style={{
          padding: '9px 28px',
          borderRadius: 'var(--radius-sm)',
          background: saved ? 'var(--success)' : 'var(--accent)',
          color: '#fff',
          fontWeight: 600,
          fontSize: 14
        }}
      >
        {saved ? '저장됨 ✓' : saving ? '저장 중…' : '저장'}
      </button>
    </div>
  )
}
