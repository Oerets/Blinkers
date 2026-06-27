/**
 * Node 18 / Electron 28 환경 폴리필
 * @cursor/sdk는 globalThis.crypto (Web Crypto API)를 사용하는데
 * Electron 28(Node 18.x)에서는 전역으로 노출되지 않으므로 직접 주입합니다.
 * 반드시 다른 모든 import보다 먼저 실행되어야 합니다.
 */
import { webcrypto } from 'node:crypto'

if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    writable: false,
    configurable: true,
    enumerable: true
  })
}
