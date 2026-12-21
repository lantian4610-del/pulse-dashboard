// 开发期截图脚本：以 Electron 真实环境加载打包后的界面并截图，验证 UI + 数据
const { app, BrowserWindow, ipcMain, net } = require('electron')
const path = require('path')
const fs = require('fs')

app.disableHardwareAcceleration()

const PROXY_ENV = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy
if (PROXY_ENV) {
  try { app.commandLine.appendSwitch('proxy-server', PROXY_ENV) } catch (e) {}
}

// 与真实主进程一致的数据路径
const DATA_DIR = path.join(__dirname, '../data')
const NEWS_FILE = path.join(DATA_DIR, 'news.md')
const TODOS_FILE = path.join(DATA_DIR, 'todos.json')

// 可选：注入 settings 覆盖（用于验证极端尺寸下的排版，如 SHOT_SETTINGS_JSON='{"moduleLayout":{...}}'）
const EXTRA_SETTINGS = (() => {
  try { return JSON.parse(process.env.SHOT_SETTINGS_JSON || '{}') } catch (e) { return {} }
})()

const DEFAULT_SETTINGS = {
  city: '武汉', latitude: 30.5928, longitude: 114.3055,
  alwaysOnTop: true, startAtLogin: false, refreshMinutes: 30,
  modules: { weather: true, news: true, todo: true, quote: true, countdown: true },
  ...EXTRA_SETTINGS,
}

let LAST_SETTINGS_PATCH = null
ipcMain.handle('get-settings', () => DEFAULT_SETTINGS)
ipcMain.handle('set-settings', (_e, patch) => { LAST_SETTINGS_PATCH = patch; return { ...DEFAULT_SETTINGS, ...patch } })
ipcMain.handle('peek-patch', () => LAST_SETTINGS_PATCH)
ipcMain.handle('toggle-fullscreen', () => true)
ipcMain.handle('quit', () => app.exit(0))
ipcMain.handle('open-external', () => {})
ipcMain.handle('get-data-path', () => DATA_DIR)

// 读取真实 news.md
ipcMain.handle('read-news', () => {
  try {
    return { text: fs.readFileSync(NEWS_FILE, 'utf-8'), mtime: fs.statSync(NEWS_FILE).mtimeMs }
  } catch (e) {
    return { text: '', mtime: 0, error: e.message }
  }
})

// 测试待办数据
const DEMO_TODOS = [
  { id: '1', text: '给王女士的订单裱花', done: false, createdAt: Date.now(), due: '2026-12-13' },
  { id: '2', text: '联系供应商补货奶油', done: false, createdAt: Date.now(), due: '2026-12-11' },
  { id: '3', text: '拍摄新品照片发朋友圈', done: false, createdAt: Date.now() },
  { id: '4', text: '核对本周订单账目', done: true, createdAt: Date.now() },
]
ipcMain.handle('get-todos', () => DEMO_TODOS)
ipcMain.handle('save-todos', () => true)

const fetchCache = new Map()
ipcMain.handle('fetch', async (_e, { url, cacheSeconds = 0 }) => {
  const key = `shot:${url}`
  const now = Date.now()
  const hit = fetchCache.get(key)
  if (hit && now - hit.t < cacheSeconds * 1000) return hit.data
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await net.fetch(url, { headers: { 'User-Agent': 'PulseDashboard/1.0' }, signal: controller.signal })
    const text = await res.text()
    let data; try { data = JSON.parse(text) } catch { data = text }
    fetchCache.set(key, { t: now, d: data })
    return data
  } finally { clearTimeout(timer) }
})

app.whenReady().then(() => {
  // 用环境变量控制截图尺寸，默认用户真实分辨率 2736x1824
  const W = parseInt(process.env.SHOT_W || '2736', 10)
  const H = parseInt(process.env.SHOT_H || '1824', 10)
  const win = new BrowserWindow({
    width: W, height: H, show: false,
    webPreferences: { preload: path.join(__dirname, '../electron/preload.cjs'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  })
  const file = path.join(__dirname, '../dist/index.html')
  win.loadFile(file)
  win.webContents.on('did-finish-load', () => {
    // 通过缩放模拟真实平板的逻辑视口（本机屏幕受限时，用 zoomFactor 缩小以便看到更高视口下的布局）
    const zoom = parseFloat(process.env.SHOT_ZOOM || '1')
    if (zoom !== 1) win.webContents.setZoomFactor(zoom)
    setTimeout(async () => {
      // 可选：先打开设置面板再截图（验证新模块是否自动出现在开关列表里）
      if (process.env.SHOT_SETTINGS === '1') {
        try {
          const res = await win.webContents.executeJavaScript(
            `(() => {
              const b = document.querySelector('button[aria-label="打开设置"]');
              if (!b) return 'no-button';
              b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
              return 'clicked';
            })()`
          )
          console.log('SETTINGS_CLICK:', res)
          await new Promise((r) => setTimeout(r, 1200))
          const dialogs = await win.webContents.executeJavaScript(
            `(() => {
              const d = document.querySelector('[role="dialog"]');
              if (!d) return null;
              const r = d.getBoundingClientRect();
              const s = getComputedStyle(d);
              const p = getComputedStyle(d.parentElement);
              return { x: r.x, y: r.y, w: r.width, h: r.height, opacity: s.opacity, visibility: s.visibility, display: s.display, overlayOpacity: p.opacity, overlayZ: p.zIndex, overlayPos: p.position };
            })()`
          )
          console.log('SETTINGS_DIALOGS:', JSON.stringify(dialogs))
          // 无头窗口里 CSS 入场动画会被节流，注入样式强制显示遮罩层再截图
          win.showInactive()
          await win.webContents.insertCSS(
            `.fixed.inset-0.z-50 { animation: none !important; opacity: 1 !important; }`
          )
          await new Promise((r) => setTimeout(r, 600))
          const after = await win.webContents.executeJavaScript(
            `getComputedStyle(document.querySelector('[role="dialog"]').parentElement).opacity`
          )
          console.log('SETTINGS_OVERLAY_OPACITY:', after)
          // 可选：点一次"宽加一格"，验证占格数真的写到主界面槽位
          if (process.env.SHOT_BUMP === '1') {
            const readUsed = `document.body.innerText.match(/已用 \\d+ \\/ \\d+ 格/)?.[0]`
            const before = await win.webContents.executeJavaScript(readUsed)
            await win.webContents.executeJavaScript(
              `document.querySelector('button[aria-label="宽加一格"]').click()`
            )
            await new Promise((r) => setTimeout(r, 400))
            const afterUsed = await win.webContents.executeJavaScript(readUsed)
            const slot = await win.webContents.executeJavaScript(
              `document.querySelector('.dashboard-grid .module-slot').style.gridColumn`
            )
            console.log('BUMP_CHECK:', before, '->', afterUsed, '| firstSlot gridColumn =', slot)
          }
        } catch (e) { console.log('SETTINGS_CLICK_ERR:', e.message) }
      }

      // 可选：进入编辑布局模式截图，并实测一次拖拽是否写回 moduleLayout
      if (process.env.SHOT_EDIT === '1') {
        try {
          const clickRes = await win.webContents.executeJavaScript(
            `(() => {
              const b = document.querySelector('button[aria-label="编辑布局"]');
              if (!b) return 'no-button';
              b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
              return 'clicked';
            })()`
          )
          console.log('EDIT_CLICK:', clickRes)
          await new Promise((r) => setTimeout(r, 1300))
          const state = await win.webContents.executeJavaScript(
            `(() => ({
              hint: !!document.querySelector('.edit-hint'),
              editing: !!document.querySelector('.rgl-editing'),
              handles: document.querySelectorAll('.react-resizable-handle').length,
              items: document.querySelectorAll('.react-grid-item').length,
              doneBtn: !!document.querySelector('button[aria-label="完成布局编辑"]'),
            }))()`
          )
          console.log('EDIT_STATE:', JSON.stringify(state))
          win.showInactive()
          // 无头窗口入场动画被节流，强制显示编辑态的提示条/角标/手柄
          await win.webContents.insertCSS(
            `.edit-hint,.slot-drag-badge,.react-grid-item>.react-resizable-handle{animation:none!important;opacity:1!important;transition:none!important}`
          )
          await new Promise((r) => setTimeout(r, 500))

          // 真实拖拽：派发原生 MouseEvent 序列，把第一张卡往右下拖，检查 onLayoutChange 是否写回 moduleLayout
          if (process.env.SHOT_DRAG === '1') {
            const before = await win.webContents.executeJavaScript(`document.querySelector('.react-grid-item').style.transform`)
            const moved = await win.webContents.executeJavaScript(
              `(() => {
                const el = document.querySelector('.react-grid-item');
                const r = el.getBoundingClientRect();
                const sx = r.x + 30, sy = r.y + 30;
                const mk = (type, x, y, buttons) => new MouseEvent(type, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, buttons });
                el.dispatchEvent(mk('mousedown', sx, sy, 1));
                document.dispatchEvent(mk('mousemove', sx + 120, sy + 80, 1));
                document.dispatchEvent(mk('mousemove', sx + 240, sy + 160, 1));
                document.dispatchEvent(mk('mouseup', sx + 240, sy + 160, 0));
                return true;
              })()`
            )
            await new Promise((r) => setTimeout(r, 800))
            const after = await win.webContents.executeJavaScript(`document.querySelector('.react-grid-item').style.transform`)
            console.log('DRAG_CHECK:', moved ? 'dispatched' : 'skip', '| transform:', before, '->', after)
            console.log('LAYOUT_PATCH:', LAST_SETTINGS_PATCH && LAST_SETTINGS_PATCH.moduleLayout ? JSON.stringify(LAST_SETTINGS_PATCH.moduleLayout) : 'none')
          }
        } catch (e) { console.log('EDIT_CLICK_ERR:', e.message) }
      }
      win.webContents.capturePage().then((img) => {
        const out = path.join(__dirname, '..', process.env.SHOT_OUT || 'preview.png')
        fs.writeFileSync(out, img.toPNG())
        console.log('SCREENSHOT_SAVED:', out)
        app.exit(0)
      })
    }, 12000)
  })
})
