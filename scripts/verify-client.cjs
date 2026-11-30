const fs = require('node:fs')
const path = require('node:path')
const { _electron: electron } = require('playwright-core')

const root = path.resolve(__dirname, '..')
const artifacts = path.join(root, 'artifacts')
fs.mkdirSync(artifacts, { recursive: true })

async function verify() {
  const environment = { ...process.env }
  delete environment.ELECTRON_RUN_AS_NODE
  const application = await electron.launch({ executablePath: process.env.ELECTRON_BINARY || require('electron'), args: ['.'], cwd: root, env: environment, timeout: 60000 })
  const errors = []
  try {
    const page = await application.firstWindow()
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.waitForLoadState('networkidle')
    await page.getByText('提示词资产库', { exact: true }).first().waitFor()
    await page.getByRole('heading', { name: '保温杯', exact: true }).waitFor()
    await page.getByRole('button', { name: '视频提示词', exact: true }).click()
    await page.getByText('视频提示词分组已就绪').waitFor()
    await page.getByRole('button', { name: '主图提示词', exact: true }).click()
    const firstGroup = page.locator('button[aria-expanded]').first()
    const before = await firstGroup.getAttribute('aria-expanded')
    await firstGroup.click()
    const after = await firstGroup.getAttribute('aria-expanded')
    if (before === after) throw new Error('图片类型分组未能展开/收起')
    await firstGroup.click()

    const categoryName = `宠物用品${Date.now()}`
    await page.getByTitle('新增类目').click()
    await page.getByPlaceholder('类目名称').fill(categoryName)
    await page.getByPlaceholder('别名，多个用逗号分隔（可选）').fill('宠物')
    await page.getByRole('button', { name: '保存类目' }).click()
    await page.getByRole('button', { name: `选择类目 ${categoryName}` }).click()
    await page.getByText(/0 条资产 · 更新/).waitFor()
    await page.getByRole('button', { name: '选择类目 家居生活/餐饮具/保温杯' }).click()
    await page.screenshot({ path: path.join(artifacts, 'image-library-home.png'), fullPage: true })

    await page.getByRole('button', { name: '场景与图片类型', exact: true }).click()
    const typeName = `用户评价图${Date.now()}`
    await page.getByRole('button', { name: '新增图片类型' }).click()
    await page.getByPlaceholder('例如：用户评价图').fill(typeName)
    await page.getByRole('button', { name: '保存类型' }).click()
    await page.getByText(typeName, { exact: true }).waitFor()
    await page.screenshot({ path: path.join(artifacts, 'image-types.png'), fullPage: true })

    await page.getByRole('button', { name: '图文分析', exact: true }).click()
    await page.getByRole('button', { name: '载入示例' }).click()
    await page.getByText('10/10', { exact: true }).waitFor()
    await page.getByRole('button', { name: '开始 10 商品分析与类目聚合' }).click()
    await page.getByText('3. 类目聚合提示词').waitFor({ timeout: 15000 })
    const analysisCount = await page.getByText('提示词草稿', { exact: true }).count()
    if (analysisCount !== 10) throw new Error(`逐商品提示词草稿数量不正确：${analysisCount}`)
    const candidateCount = await page.getByRole('button', { name: '保存到资产库' }).count()
    if (candidateCount !== 21) throw new Error(`主图候选提示词数量不正确：${candidateCount}`)
    await page.getByRole('button', { name: 'AI 详情图 · 18 条' }).click()
    const detailCount = await page.getByRole('button', { name: '保存到资产库' }).count()
    if (detailCount !== 18) throw new Error(`详情图候选提示词数量不正确：${detailCount}`)
    await page.getByRole('button', { name: 'AI 主图 · 21 条' }).click()
    await page.screenshot({ path: path.join(artifacts, 'image-analysis.png'), fullPage: true })
    await page.getByRole('button', { name: '保存到资产库' }).first().click()
    await page.getByText('已入库', { exact: true }).first().waitFor()
    await page.getByRole('button', { name: '返回资产库' }).click()

    await page.locator('div[role="button"][tabindex="0"]').first().click()
    const uniqueName = `保温杯验证资产${Date.now()}`
    await page.getByRole('button', { name: '编辑', exact: true }).click()
    await page.getByLabel('提示词名称').fill(uniqueName)
    await page.getByPlaceholder('记录实际生成效果、适用条件和需要避免的问题').fill('已验证商品比例、光线和构图，可作为主图场景参考。')
    await page.getByRole('button', { name: '保存修改' }).click()
    await page.getByRole('button', { name: '标记已验证' }).click()
    await page.getByRole('button', { name: '取消验证' }).waitFor()
    await page.getByText('复制提示词', { exact: true }).click()
    await page.screenshot({ path: path.join(artifacts, 'image-prompt-drawer.png'), fullPage: true })
    await page.getByRole('button', { name: '关闭详情' }).click({ force: true })

    await page.reload()
    await page.getByPlaceholder('搜索提示词、类目或场景').fill(uniqueName)
    await page.getByText(uniqueName, { exact: true }).waitFor()
    await page.locator('div[role="button"][tabindex="0"]').first().click()
    await page.getByRole('button', { name: '取消验证' }).waitFor()
    await page.getByText('已验证商品比例、光线和构图，可作为主图场景参考。').waitFor()
    await page.getByRole('button', { name: '关闭详情' }).click({ force: true })

    await page.getByRole('button', { name: '模型设置', exact: true }).click()
    await page.getByText('淘宝采集服务（可选）').waitFor()
    await page.getByRole('button', { name: '取消' }).click()
    if (errors.length) throw new Error(`控制台错误：${errors.join('\n')}`)
    console.log('PASS: category tree, content tabs, collapsible groups, custom category, aggregation, edit, verification, persistence')
  } finally {
    await application.close()
  }
}

verify().catch((error) => { console.error(error); process.exitCode = 1 })
