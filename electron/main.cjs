const { app, BrowserWindow, dialog, shell } = require('electron')
const http = require('node:http')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

let mainWindow
let localServer

async function startLocalService() {
  const { createApp } = await import(pathToFileURL(path.join(__dirname, '../server/app.mjs')).href)
  const dataDir = process.env.APP_DATA_DIR || path.join(app.getPath('userData'), 'data')
  const localApp = createApp({ dataDir, serveStatic: true })
  localServer = http.createServer(localApp)
  await new Promise((resolve, reject) => {
    localServer.once('error', reject)
    localServer.listen(0, '127.0.0.1', resolve)
  })
  const address = localServer.address()
  return `http://127.0.0.1:${address.port}`
}

async function createWindow() {
  const developmentUrl = process.env.ELECTRON_START_URL
  const startUrl = developmentUrl || await startLocalService()
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 960,
    minWidth: 1080,
    minHeight: 720,
    title: 'Prompt Library',
    backgroundColor: '#f6f7fb',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../build/icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow.show())
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) void shell.openExternal(url)
    return { action: 'deny' }
  })
  await mainWindow.loadURL(startUrl)
}

app.whenReady().then(createWindow).catch((error) => {
  dialog.showErrorBox('Prompt Library 启动失败', error.message || String(error))
  app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) void createWindow()
})

app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => localServer?.close())
