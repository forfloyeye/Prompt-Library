const fs = require('node:fs')
const path = require('node:path')
const { _electron: electron } = require('playwright-core')

const root = path.resolve(__dirname, '..')
const artifacts = path.join(root, 'artifacts')
fs.mkdirSync(artifacts, { recursive: true })

async function verify() {
  const environment = { ...process.env }
  delete environment.ELECTRON_RUN_AS_NODE
  const application = await electron.launch({
    executablePath: process.env.ELECTRON_BINARY || require('electron'),
    args: ['.'],
    cwd: root,
    env: environment,
    timeout: 60000,
  })
  const errors = []
  try {
    const page = await application.firstWindow()
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.waitForLoadState('networkidle')
    await page.getByText('从爆款参考到可用提示词').waitFor()
    console.log(`TITLE: ${await page.title()}`)
    await page.screenshot({ path: path.join(artifacts, 'client-home.png'), fullPage: true })

    await page.getByRole('button', { name: /载入保温杯示例/ }).click()
    await page.getByText('已选 3/3').waitFor()
    const videoCount = await page.locator('[role="checkbox"]').count()
    if (videoCount !== 5) throw new Error(`示例视频数量不正确：${videoCount}`)
    const sourceLinks = await page.getByRole('button', { name: '打开原视频' }).count()
    if (sourceLinks !== 5) throw new Error(`原视频入口数量不正确：${sourceLinks}`)
    await page.getByRole('button', { name: '分析并生成 3 套提示词' }).click()
    await page.getByText('3 套可直接测试的带货视频提示词').waitFor({ timeout: 15000 })
    const promptCount = await page.locator('article').count()
    if (promptCount !== 3) throw new Error(`提示词方案数量不正确：${promptCount}`)
    await page.getByRole('button', { name: '复制整套提示词', exact: true }).first().click()
    await page.getByText('已复制整套提示词').waitFor()
    await page.reload()
    await page.getByText('3 套可直接测试的带货视频提示词').waitFor()
    await page.screenshot({ path: path.join(artifacts, 'client-prompts.png'), fullPage: true })

    await page.getByRole('button', { name: /拆解分镜/ }).click()
    await page.getByText('逐镜头分镜').waitFor()
    const shotCount = await page.locator('article').count()
    if (shotCount !== 5) throw new Error(`分镜数量不正确：${shotCount}`)
    await page.screenshot({ path: path.join(artifacts, 'client-analysis.png'), fullPage: true })

    await page.getByRole('button', { name: /模型设置/ }).click()
    await page.getByText('模型与采集设置').waitFor()
    await page.screenshot({ path: path.join(artifacts, 'client-settings.png') })
    await page.getByRole('button', { name: '取消' }).click()

    await page.getByRole('button', { name: /采集视频/ }).click()
    await page.getByPlaceholder('粘贴抖音视频链接').fill('not-a-url')
    await page.getByRole('button', { name: '添加', exact: true }).click()
    await page.getByText('请输入有效的 http/https 视频链接').waitFor()

    if (errors.length) throw new Error(`浏览器控制台错误：${errors.join('\n')}`)
    console.log('PASS: Electron launch, example collection, analysis, 3 prompt sets, settings, URL validation')
  } finally {
    await application.close()
  }
}

verify().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
