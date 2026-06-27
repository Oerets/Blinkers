import './polyfills'
import { app, shell, BrowserWindow, Tray, Menu, nativeImage, ipcMain } from 'electron'
import { join } from 'path'

import { registerIpcHandlers } from './ipc'
import { getDb, getCurrentEvent, getSettings } from './db/database'
import { takeSnapshot, startTabServer, stopTabServer } from './monitor'
import { analyzeFocus, getDistractionDetail } from './services/focusAnalyzer'

let mainWindow: BrowserWindow
let popupWindow: BrowserWindow | null = null
let tray: Tray | null = null
let monitorTimer: NodeJS.Timeout | null = null
let distractionCount = 0
let snoozedUntil = 0
let analysisInProgress = false  // 동시 실행 방지

// ── Windows ────────────────────────────────────────────────────────────

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.NODE_ENV === 'development' && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createPopupWindow(task: string, detail: import('./services/focusAnalyzer').DistractionDetail): void {
  if (popupWindow && !popupWindow.isDestroyed()) {
    popupWindow.focus()
    return
  }

  popupWindow = new BrowserWindow({
    width: 380,
    height: 280,
    resizable: false,
    movable: false,
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  const encodedTask = encodeURIComponent(task)

  if (process.env.NODE_ENV === 'development' && process.env['ELECTRON_RENDERER_URL']) {
    const base = process.env['ELECTRON_RENDERER_URL'].replace(/\/$/, '')
    popupWindow.loadURL(`${base}/popup.html?task=${encodedTask}`)
  } else {
    popupWindow.loadFile(join(__dirname, '../renderer/popup.html'), {
      query: { task: encodedTask }
    })
  }

  // 팝업 로드 완료 후 방해 요소 상세 정보 전송
  popupWindow.webContents.once('did-finish-load', () => {
    popupWindow?.webContents.send('popup:data', detail)
  })

  popupWindow.on('closed', () => {
    popupWindow = null
  })
}

// ── Tray ────────────────────────────────────────────────────────────────

function createTray(): void {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setToolTip('Focus Agent')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '열기', click: () => mainWindow?.show() },
      { type: 'separator' },
      { label: '종료', click: () => app.quit() }
    ])
  )
}

// ── Focus Monitor Loop ──────────────────────────────────────────────────

function startMonitor(): void {
  const settings = getSettings()
  if (!settings.cursorApiKey) return

  const intervalMs = settings.checkIntervalSeconds * 1000

  monitorTimer = setInterval(async () => {
    if (Date.now() < snoozedUntil) return
    if (analysisInProgress) return  // 이전 분석이 끝날 때까지 건너뜀

    analysisInProgress = true
    try {
      const currentEvent = getCurrentEvent()
      if (!currentEvent) {
        distractionCount = 0
        return
      }

      const snapshot = takeSnapshot()
      const refreshedSettings = getSettings()

      let status
      try {
        status = await analyzeFocus(
          currentEvent.title,
          snapshot,
          refreshedSettings.allowedApps,
          refreshedSettings.allowedDomains,
          refreshedSettings.cursorApiKey
        )
      } catch (err) {
        console.error('[Monitor] analyzeFocus error:', err)
        mainWindow?.webContents.send('focus:error', String(err))
        return
      }

      mainWindow?.webContents.send('focus:status', status)

      if (status === 'DISTRACTED') {
        distractionCount++
        if (distractionCount >= refreshedSettings.distractionThreshold) {
          distractionCount = 0
          const detail = getDistractionDetail(
            snapshot,
            refreshedSettings.allowedApps,
            refreshedSettings.allowedDomains
          )
          createPopupWindow(currentEvent.title, detail)
          mainWindow?.webContents.send('focus:alert', currentEvent.title, snapshot)
        }
      } else {
        distractionCount = 0
      }
    } finally {
      analysisInProgress = false
    }
  }, intervalMs)
}

function stopMonitor(): void {
  if (monitorTimer) {
    clearInterval(monitorTimer)
    monitorTimer = null
  }
}

// ── App lifecycle ───────────────────────────────────────────────────────

app.whenReady().then(() => {
  getDb()
  startTabServer()          // Chrome Extension 탭 수신 서버 시작
  createMainWindow()
  createTray()
  registerIpcHandlers(mainWindow, () => {
    stopMonitor()
    setTimeout(startMonitor, 500)
  })

  ipcMain.handle('popup:respond', (_event, action: 'continue' | 'stop') => {
    if (action === 'stop') {
      snoozedUntil = Date.now() + 60 * 60 * 1000  // 오늘은 여기까지: 1시간 중단
    } else {
      snoozedUntil = Date.now() + 5 * 1000  // 계속 작업하기: 5초 스누즈
    }
    distractionCount = 0
    popupWindow?.close()
  })

  startMonitor()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    else mainWindow?.show()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopMonitor()
  stopTabServer()
})
