const { spawn } = require('node:child_process')
const electron = require('electron')

const environment = { ...process.env }
delete environment.ELECTRON_RUN_AS_NODE
const child = spawn(electron, ['.'], { stdio: 'inherit', env: environment, windowsHide: false })
child.on('error', (error) => {
  console.error('客户端启动失败：', error)
  process.exitCode = 1
})
child.on('exit', (code) => { process.exitCode = code ?? 0 })
