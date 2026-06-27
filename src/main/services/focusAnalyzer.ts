import { Agent, JsonlLocalAgentStore } from '@cursor/sdk'
import { mkdtempSync, rmSync } from 'fs'
import { join } from 'path'
import os from 'os'
import type { FocusStatus, SystemSnapshot } from '../../shared/types'

export interface DistractionDetail {
  activeTab: { title: string; url: string; domain: string } | null
  distractingDomains: string[]  // 허용 도메인 외 열린 탭 도메인
  distractingApps: string[]     // 허용 앱 외 실행 중인 앱
}

/**
 * 현재 스냅샷을 분석하여 FOCUSED / DISTRACTED 를 판정합니다.
 * 토큰 최소화: 활성 탭 URL+제목, 비허용 도메인 목록, 비허용 앱 이름만 전달
 */
export async function analyzeFocus(
  currentTask: string,
  snapshot: SystemSnapshot,
  allowedApps: string[],
  allowedDomains: string[],
  apiKey: string
): Promise<FocusStatus> {
  const distractingDomains = extractDistractingDomains(snapshot.chromeTabs, allowedDomains)
  const forbiddenApps = snapshot.openApps.filter(
    (a) => !allowedApps.some((allowed) => allowed.toLowerCase() === a.toLowerCase())
  )

  // 활성 탭이 허용 도메인이면 LLM에 전달하지 않음 (오판 방지)
  const activeDomain = snapshot.activeTab ? extractDomain(snapshot.activeTab.url) : null
  const activeTabAllowed =
    activeDomain && allowedDomains.some((d) => activeDomain.endsWith(d))
  const activeTabLine =
    snapshot.activeTab && !activeTabAllowed
      ? `Active tab: "${snapshot.activeTab.title}" — ${snapshot.activeTab.url}`
      : 'Active tab: (allowed)'

  // 비허용 항목이 없으면 LLM 호출 없이 즉시 FOCUSED 반환
  if (distractingDomains.length === 0 && forbiddenApps.length === 0 && activeTabAllowed) {
    return 'FOCUSED'
  }

  const prompt = `Focus check. Reply with exactly one word: FOCUSED or DISTRACTED.

Task: ${currentTask}
${activeTabLine}
Open non-allowed tabs (domains): ${distractingDomains.length ? distractingDomains.join(', ') : 'none'}
Open non-allowed apps: ${forbiddenApps.length ? forbiddenApps.join(', ') : 'none'}

If non-allowed tabs and apps are all "none", reply FOCUSED.`

  const result = await withIsolatedStore((storeDir) =>
    Agent.prompt(prompt, {
      apiKey,
      model: { id: 'composer-2.5' },
      local: { store: new JsonlLocalAgentStore(storeDir), cwd: storeDir }
    })
  )

  const text = (result.result ?? '').toUpperCase().trim()
  return text.includes('DISTRACTED') ? 'DISTRACTED' : 'FOCUSED'
}

/** 팝업에 표시할 방해 요소 상세 정보를 추출합니다. */
export function getDistractionDetail(
  snapshot: SystemSnapshot,
  allowedApps: string[],
  allowedDomains: string[]
): DistractionDetail {
  const distractingDomains = extractDistractingDomains(snapshot.chromeTabs, allowedDomains)
  const distractingApps = snapshot.openApps.filter(
    (a) => !allowedApps.some((allowed) => allowed.toLowerCase() === a.toLowerCase())
  )

  const at = snapshot.activeTab
  const activeDomain = at ? extractDomain(at.url) : null
  const activeTabAllowed =
    activeDomain && allowedDomains.some((d) => activeDomain.endsWith(d))

  return {
    activeTab:
      at && !activeTabAllowed
        ? { title: at.title, url: at.url, domain: activeDomain ?? '' }
        : null,
    distractingDomains,
    distractingApps
  }
}

// ── 헬퍼 ────────────────────────────────────────────────────────────

/** Agent.prompt 호출마다 격리된 임시 디렉토리를 만들어 스토어 충돌 방지 */
async function withIsolatedStore<T>(
  fn: (storeDir: string) => Promise<T>
): Promise<T> {
  const storeDir = mkdtempSync(join(os.tmpdir(), 'fa-'))
  try {
    return await fn(storeDir)
  } finally {
    try { rmSync(storeDir, { recursive: true, force: true }) } catch { /* ignore */ }
  }
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function extractDistractingDomains(
  tabs: SystemSnapshot['chromeTabs'],
  allowedDomains: string[]
): string[] {
  const seen = new Set<string>()
  for (const tab of tabs) {
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('about:')) continue
    const domain = extractDomain(tab.url)
    if (!allowedDomains.some((d) => domain.endsWith(d)) && !seen.has(domain)) {
      seen.add(domain)
    }
  }
  return [...seen]
}
