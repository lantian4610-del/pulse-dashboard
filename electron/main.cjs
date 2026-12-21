const { app, BrowserWindow, ipcMain, shell, Menu, Tray, nativeImage, net } = require('electron')
const path = require('path')
const fs = require('fs')

const isDev = !app.isPackaged

// 若系统设置了 HTTP(S) 代理环境变量，让 Chromium 网络栈(net.fetch)也走代理。
// 用户机器通常是直连（无这些变量），此处不生效，不影响正常使用。
const PROXY_ENV = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy
if (PROXY_ENV) {
  try { app.commandLine.appendSwitch('proxy-server', PROXY_ENV) } catch (e) { console.error('代理配置失败', e) }
}

// ---------- 数据目录（新闻MD / 待办JSON），随程序拷走 ----------
// 开发时指向项目内 data/；打包后锚定到真实 exe 同目录 data/
// 便携版(Portable)的 process.execPath 指向临时解压目录，需用 electron-builder
// 提供的 PORTABLE_EXECUTABLE_DIR 才能定位到用户实际放置 exe 的目录。
function resolveDataDir() {
  if (isDev) return path.join(__dirname, '../data')
  // electron-builder portable 运行时会设置该环境变量，指向便携版 exe 所在目录
  const exeDir = process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath)
  const candidate = path.join(exeDir, 'data')
  // 可写性检测：装到 Program Files 等无写权限目录时，回退到 userData，保证待办存得住
  try {
    fs.mkdirSync(candidate, { recursive: true })
    const probe = path.join(candidate, '.write-test')
    fs.writeFileSync(probe, 'ok')
    fs.unlinkSync(probe)
    return candidate
  } catch (e) {
    console.warn('exe 同目录不可写，数据改存 userData:', e.message)
    return path.join(app.getPath('userData'), 'data')
  }
}
const DATA_DIR = resolveDataDir()
const NEWS_FILE = path.join(DATA_DIR, 'news.md')
const TODOS_FILE = path.join(DATA_DIR, 'todos.json')

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
    // 首次运行：从打包内的模板复制初始新闻文件（不覆盖已存在的）
    if (!isDev) {
      const tpl = path.join(process.resourcesPath, 'data-template')
      if (fs.existsSync(tpl)) {
        for (const f of fs.readdirSync(tpl)) {
          const dest = path.join(DATA_DIR, f)
          if (!fs.existsSync(dest)) fs.copyFileSync(path.join(tpl, f), dest)
        }
      }
    }
  } catch (e) { console.error('初始化数据目录失败', e) }
}

// ---------- 设置持久化 ----------
const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json')
const DEFAULT_SETTINGS = {
  city: '武汉',
  latitude: 30.5928,
  longitude: 114.3055,
  alwaysOnTop: true,
  startAtLogin: true,
  refreshMinutes: 30, // 整页兜底重载间隔
  // 模块开关由前端注册表(defaultEnabled)补全；这里只需给个空基线。
  // 旧版本 settings.json 里的既有开关会被 loadSettings 的 merge 原样保留。
  modules: {},
}

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const saved = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'))
      const merged = { ...DEFAULT_SETTINGS, ...saved, modules: { ...DEFAULT_SETTINGS.modules, ...(saved.modules || {}) } }
      delete merged.modules.markets // 迁移：移除旧的行情开关
      return merged
    }
  } catch (e) {
    console.error('读取设置失败，使用默认', e)
  }
  return { ...DEFAULT_SETTINGS }
}
function saveSettings(s) {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(s, null, 2), 'utf-8')
  } catch (e) {
    console.error('保存设置失败', e)
  }
}
let settings = loadSettings()

// ---------- 窗口 ----------
let win = null
let blockerId = null
let reloadTimer = null

function createWindow() {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 720,
    minHeight: 480,
    fullscreen: true,
    alwaysOnTop: settings.alwaysOnTop,
    autoHideMenuBar: true,
    backgroundColor: '#070a14',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  })

  // 层级：screen-saver 比普通置顶更"压得住"
  win.setAlwaysOnTop(true, 'screen-saver')

  const url = isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '../dist/index.html')}`
  win.loadURL(url)

  win.once('ready-to-show', () => {
    win.show()
    if (isDev) win.webContents.openDevTools({ mode: 'detach' })
  })

  win.on('closed', () => { win = null })
}

// 防止屏幕休眠 —— 常显关键
function acquireSleepBlocker() {
  if (blockerId === null) {
    const { powerSaveBlocker } = require('electron')
    blockerId = powerSaveBlocker.start('prevent-display-sleep')
    console.log('已锁定屏幕常亮, blockerId=', blockerId)
  }
}

// 整页定时重载兜底：防内存泄漏 / 组件卡死
function scheduleReload() {
  if (reloadTimer) clearInterval(reloadTimer)
  const ms = Math.max(5, settings.refreshMinutes || 30) * 60 * 1000
  reloadTimer = setInterval(() => {
    if (win && !win.isDestroyed()) {
      console.log('定时兜底重载页面')
      win.reload()
    }
  }, ms)
}

// ---------- IPC ----------
ipcMain.handle('get-settings', () => settings)
ipcMain.handle('set-settings', (_e, patch) => {
  settings = { ...settings, ...patch }
  saveSettings(settings)
  if (win && !win.isDestroyed()) {
    win.setAlwaysOnTop(settings.alwaysOnTop, 'screen-saver')
  }
  applyLoginSetting()
  scheduleReload()
  return settings
})

ipcMain.handle('minimize', () => win && win.minimize())
ipcMain.handle('quit', () => { app.exit(0) })
ipcMain.handle('toggle-fullscreen', () => {
  if (!win) return false
  const next = !win.isFullScreen()
  win.setFullScreen(next)
  return next
})
ipcMain.handle('open-external', (_e, url) => {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) shell.openExternal(url)
})

// ---------- 新闻 MD（只读） ----------
ipcMain.handle('read-news', () => {
  try {
    ensureDataDir()
    if (!fs.existsSync(NEWS_FILE)) return { text: '', mtime: 0, error: '未找到 news.md' }
    const stat = fs.statSync(NEWS_FILE)
    return { text: fs.readFileSync(NEWS_FILE, 'utf-8'), mtime: stat.mtimeMs, path: NEWS_FILE }
  } catch (e) {
    return { text: '', mtime: 0, error: e.message }
  }
})

// ---------- 待办 JSON（读写） ----------
function readTodos() {
  try {
    ensureDataDir()
    if (!fs.existsSync(TODOS_FILE)) return []
    const data = JSON.parse(fs.readFileSync(TODOS_FILE, 'utf-8'))
    return Array.isArray(data) ? data : []
  } catch (e) {
    console.error('读取待办失败', e)
    return []
  }
}
function writeTodos(todos) {
  try {
    ensureDataDir()
    fs.writeFileSync(TODOS_FILE, JSON.stringify(todos, null, 2), 'utf-8')
    return true
  } catch (e) {
    console.error('保存待办失败', e)
    return false
  }
}
ipcMain.handle('get-todos', () => readTodos())
ipcMain.handle('save-todos', (_e, todos) => writeTodos(todos))
ipcMain.handle('get-data-path', () => DATA_DIR)

// 通用数据代理：渲染进程请求 -> 主进程 fetch -> 回传，绕过浏览器 CORS
// 仅允许 http/https，带超时与简单内存缓存
const fetchCache = new Map()
ipcMain.handle('fetch', async (_e, { url, cacheSeconds = 0, method = 'GET', headers = {} }) => {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) {
    throw new Error('非法 URL')
  }
  const key = `${method}:${url}`
  const now = Date.now()
  const hit = fetchCache.get(key)
  if (hit && now - hit.t < cacheSeconds * 1000) return hit.data

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    // 用 Electron net.fetch：走系统代理 + 自动处理证书，兼容性优于 Node 原生 fetch
    const res = await net.fetch(url, {
      method,
      headers: { 'User-Agent': 'PulseDashboard/1.0', ...headers },
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    let data
    try { data = JSON.parse(text) } catch { data = text }
    if (cacheSeconds > 0) fetchCache.set(key, { t: now, data })
    return data
  } finally {
    clearTimeout(timer)
  }
})

function applyLoginSetting() {
  if (isDev) return // 开发环境不改开机自启，避免误设置
  app.setLoginItemSettings({
    openAtLogin: !!settings.startAtLogin,
    path: process.execPath,
    args: isDev ? [] : ['--hidden'],
  })
}

// ---------- 托盘 ----------
let tray = null
function buildTray() {
  try {
    const iconPath = path.join(__dirname, '../build/icon.png')
    const icon = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty()
    tray = new Tray(icon)
    tray.setToolTip('Pulse 仪表盘')
    const menu = Menu.buildFromTemplate([
      { label: '显示仪表盘', click: () => win && (win.show(), win.focus()) },
      { label: '切换全屏', click: () => win && win.setFullScreen(!win.isFullScreen()) },
      { type: 'separator' },
      { label: '退出', click: () => app.exit(0) },
    ])
    tray.setContextMenu(menu)
  } catch (e) {
    console.error('托盘创建失败(不影响主功能)', e)
  }
}

// ---------- 生命周期 ----------
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) { win.show(); win.focus() }
  })

  app.whenReady().then(() => {
    ensureDataDir()
    createWindow()
    acquireSleepBlocker()
    applyLoginSetting()
    scheduleReload()
    buildTray()
  })

  app.on('window-all-closed', () => {
    // 常驻：关窗不退出，由托盘/快捷键控制
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}
