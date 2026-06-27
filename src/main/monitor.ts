import { execSync } from 'child_process'
import http from 'http'
import type { ChromeTab, SystemSnapshot } from '../../shared/types'

// ── Chrome 탭 저장소 (Extension이 POST로 업데이트) ───────────────────

let latestChromeTabs: ChromeTab[] = []
let tabServer: http.Server | null = null

/**
 * Chrome Extension으로부터 탭 데이터를 수신하는 로컬 HTTP 서버.
 * POST /tabs  → { tabs: ChromeTab[], timestamp: number }
 * GET  /health → 200 OK (Extension 팝업이 연결 상태 확인)
 */
export function startTabServer(port = 27153): void {
  if (tabServer) return

  tabServer = http.createServer((req, res) => {
    // CORS: Chrome Extension 요청 허용
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'text/plain' })
      res.end('ok')
      return
    }

    if (req.method === 'POST' && req.url === '/tabs') {
      let body = ''
      req.on('data', (chunk) => (body += chunk))
      req.on('end', () => {
        try {
          const data = JSON.parse(body) as { tabs: ChromeTab[] }
          if (Array.isArray(data.tabs)) {
            latestChromeTabs = data.tabs
          }
        } catch {
          // malformed payload → ignore
        }
        res.writeHead(200)
        res.end('ok')
      })
      return
    }

    res.writeHead(404)
    res.end()
  })

  tabServer.listen(port, '127.0.0.1', () => {
    console.log(`[TabServer] Listening on http://127.0.0.1:${port}`)
  })

  tabServer.on('error', (err) => {
    console.error('[TabServer] Error:', err.message)
  })
}

export function stopTabServer(): void {
  tabServer?.close()
  tabServer = null
  latestChromeTabs = []
}

export function getChromeTabs(): ChromeTab[] {
  return latestChromeTabs
}

// ── AppleScript: Chrome 외 로컬 앱 목록 ─────────────────────────────

const CHROME_APP_NAMES = new Set([
  'Google Chrome',
  'Google Chrome Helper',
  'Google Chrome Helper (Renderer)',
  'Google Chrome Helper (GPU)'
])

function runAppleScript(script: string): string {
  try {
    return execSync(`osascript -e '${script.replace(/'/g, "\\'")}'`, {
      timeout: 5000,
      encoding: 'utf8'
    }).trim()
  } catch {
    return ''
  }
}

/**
 * Chrome/크롬 관련 프로세스를 제외한 포그라운드 앱 목록 반환.
 * Chrome 탭 정보는 Extension에서 더 정확하게 받아오므로 여기선 제외.
 */
export function getNonChromeApps(): string[] {
  const result = runAppleScript(
    'tell application "System Events" to name of every process whose background only is false'
  )
  if (!result) return []
  return result
    .split(', ')
    .map((s) => s.trim())
    .filter((s) => s && !CHROME_APP_NAMES.has(s))
}

// ── 통합 스냅샷 ──────────────────────────────────────────────────────

export function takeSnapshot(): SystemSnapshot {
  const tabs = getChromeTabs()
  const activeTab = tabs.find((t) => t.active) ?? null

  return {
    openApps: getNonChromeApps(),
    chromeTabs: tabs,
    activeTab,
    timestamp: new Date().toISOString()
  }
}
