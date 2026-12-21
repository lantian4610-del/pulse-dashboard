// 诊断布局高度链：视口 vs #root vs 各层容器
const { app, BrowserWindow, ipcMain, net } = require('electron')
const path = require('path')
const fs = require('fs')

app.disableHardwareAcceleration()
const PROXY_ENV = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy
if (PROXY_ENV) { try { app.commandLine.appendSwitch('proxy-server', PROXY_ENV) } catch (e) {} }

const DATA_DIR = path.join(__dirname, '../data')
const NEWS_FILE = path.join(DATA_DIR, 'news.md')
const DEFAULT_SETTINGS = { city: '武汉', latitude: 30.5928, longitude: 114.3055, alwaysOnTop: true, startAtLogin: false, refreshMinutes: 30, modules: { weather: true, news: true, todo: true, quote: true, countdown: true } }
ipcMain.handle('get-settings', () => DEFAULT_SETTINGS)
ipcMain.handle('set-settings', () => DEFAULT_SETTINGS)
ipcMain.handle('toggle-fullscreen', () => true)
ipcMain.handle('quit', () => app.exit(0))
ipcMain.handle('open-external', () => {})
ipcMain.handle('get-data-path', () => DATA_DIR)
ipcMain.handle('read-news', () => { try { return { text: fs.readFileSync(NEWS_FILE, 'utf-8'), mtime: fs.statSync(NEWS_FILE).mtimeMs } } catch (e) { return { text: '', mtime: 0, error: e.message } } })
ipcMain.handle('get-todos', () => [])
ipcMain.handle('save-todos', () => true)
ipcMain.handle('fetch', async (_e, { url }) => {
  try { const res = await net.fetch(url, { headers: { 'User-Agent': 'Pulse' } }); const t = await res.text(); try { return JSON.parse(t) } catch { return t } } catch { return {} }
})

app.whenReady().then(() => {
  const W = parseInt(process.env.SHOT_W || '1536', 10)
  const H = parseInt(process.env.SHOT_H || '864', 10)
  const win = new BrowserWindow({ width: W, height: H, show: false, webPreferences: { preload: path.join(__dirname, '../electron/preload.cjs'), contextIsolation: true, nodeIntegration: false } })
  win.loadFile(path.join(__dirname, '../dist/index.html'))
  win.webContents.on('did-finish-load', () => {
    setTimeout(async () => {
      const r = await win.webContents.executeJavaScript(`(() => {
        const q = (sel) => document.querySelector(sel)
        const info = (el) => el ? { h: Math.round(el.getBoundingClientRect().height), cls: el.className.slice(0,60) } : null
        const root = document.getElementById('root')
        const outer = root?.firstElementChild
        const inner = outer?.firstElementChild
        const main = q('main')
        return {
          innerWidth: window.innerWidth, innerHeight: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
          htmlH: document.documentElement.clientHeight,
          bodyH: document.body.clientHeight,
          rootH: root ? Math.round(root.getBoundingClientRect().height) : null,
          rootCSSheight: root ? getComputedStyle(root).height : null,
          outerH: info(outer), outerDisplay: outer ? getComputedStyle(outer).display : null,
          innerH: info(inner),
          mainH: info(main),
          cards: [...document.querySelectorAll('main section')].map(s => ({ h: Math.round(s.getBoundingClientRect().height), label: (s.querySelector('.card-label')||{}).textContent || s.querySelector('h3')?.textContent || '' }))
        }
      })()`)
      console.log('DIAGNOSE:' + JSON.stringify(r, null, 2))
      app.exit(0)
    }, 9000)
  })
})
