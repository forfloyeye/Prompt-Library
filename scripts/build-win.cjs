const fs = require('node:fs')
const { Arch, Platform, build } = require('electron-builder')
const yaml = require('js-yaml')

const config = yaml.load(fs.readFileSync('electron-builder.yml', 'utf8'))
if (process.env.ELECTRON_DIST) config.electronDist = process.env.ELECTRON_DIST
if (process.env.ELECTRON_OUTPUT) config.directories.output = process.env.ELECTRON_OUTPUT

build({
  targets: Platform.WINDOWS.createTarget(process.env.ELECTRON_UNPACKED ? [] : ['portable'], Arch.x64),
  config,
}).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
