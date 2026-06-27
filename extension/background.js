/**
 * Focus Agent Monitor - Chrome Extension Background Service Worker
 *
 * 모든 열린 Chrome 탭 정보를 수집하여 로컬에서 실행 중인
 * Focus Agent Electron 앱(http://localhost:27153)으로 전송합니다.
 *
 * 전송 시점:
 *   1. 탭이 활성화될 때 (사용자가 탭 전환)
 *   2. 탭 URL이 변경될 때 (페이지 이동)
 *   3. 탭이 생성/제거될 때
 *   4. 30초 주기 알람
 */

const FOCUS_AGENT_URL = 'http://localhost:27153/tabs'

/** 모든 탭 수집 후 Electron 앱으로 전송 */
async function sendAllTabs() {
  try {
    const tabs = await chrome.tabs.query({})
    const payload = tabs.map((t) => ({
      title: t.title ?? '',
      url: t.url ?? '',
      active: t.active,
      windowId: t.windowId
    }))

    await fetch(FOCUS_AGENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tabs: payload, timestamp: Date.now() })
    })
  } catch {
    // Focus Agent가 실행 중이 아니면 조용히 무시
  }
}

// ── 이벤트 트리거 ─────────────────────────────────────────────────────

// 탭 전환
chrome.tabs.onActivated.addListener(() => sendAllTabs())

// URL 변경 (페이지 이동)
chrome.tabs.onUpdated.addListener((_id, changeInfo) => {
  if (changeInfo.url || changeInfo.status === 'complete') sendAllTabs()
})

// 탭 생성 / 제거
chrome.tabs.onCreated.addListener(() => sendAllTabs())
chrome.tabs.onRemoved.addListener(() => sendAllTabs())

// ── 주기적 전송 (30초) ────────────────────────────────────────────────

chrome.alarms.create('focusAgentPing', { periodInMinutes: 0.5 })
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'focusAgentPing') sendAllTabs()
})

// 서비스 워커 시작 시 즉시 전송
sendAllTabs()
