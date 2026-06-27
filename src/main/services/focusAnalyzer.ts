import { Agent } from '@cursor/sdk'
import os from 'os'
import type { FocusStatus, SystemSnapshot } from '../../shared/types'

/**
 * 현재 스냅샷을 분석하여 FOCUSED / DISTRACTED 를 판정합니다.
 *
 * 전략 (토큰 최소화):
 * - 활성 탭 URL + 제목 (가장 중요)
 * - 열린 탭 중 허용 도메인 외 도메인 목록만 추출 (전체 탭 제목 X)
 * - Chrome 외 앱 이름 목록
 * - 단답(FOCUSED / DISTRACTED)만 요구
 */
export async function analyzeFocus(
  currentTask: string,
  snapshot: SystemSnapshot,
  allowedApps: string[],
  allowedDomains: string[],
  apiKey: string
): Promise<FocusStatus> {
  // ── 허용 도메인 외 열린 탭 도메인 추출 ──────────────────────────
  const distractingDomains = extractDistractingDomains(snapshot.chromeTabs, allowedDomains)

  // ── 활성 탭 정보 ─────────────────────────────────────────────────
  const activeTabLine = snapshot.activeTab
    ? `Active tab: "${snapshot.activeTab.title}" — ${snapshot.activeTab.url}`
    : 'No active Chrome tab'

  // ── 비허용 앱 목록 ───────────────────────────────────────────────
  const forbiddenApps = snapshot.openApps.filter((a) => !allowedApps.includes(a))

  // ── 토큰 효율 프롬프트 ───────────────────────────────────────────
  const prompt = `Focus check. Reply with exactly one word: FOCUSED or DISTRACTED.

Task: ${currentTask}
${activeTabLine}
Open non-allowed tabs (domains): ${distractingDomains.length ? distractingDomains.join(', ') : 'none'}
Open non-allowed apps: ${forbiddenApps.length ? forbiddenApps.join(', ') : 'none'}
Allowed domains: ${allowedDomains.join(', ')}
Allowed apps: ${allowedApps.join(', ')}`

  const result = await Agent.prompt(prompt, {
    apiKey,
    model: { id: 'composer-2.5' },
    local: { cwd: os.tmpdir() }
  })

  const text = (result.result ?? '').toUpperCase().trim()
  return text.includes('DISTRACTED') ? 'DISTRACTED' : 'FOCUSED'
}

// ── 헬퍼 ────────────────────────────────────────────────────────────

function extractDomain(url: string): string {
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
