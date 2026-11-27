const now = '2026-11-27T08:00:00.000Z'
const source = { title: '316L 轻量保温杯', url: 'https://www.taobao.com/', sales: 23600, analysis: '通勤场景与商品特写结合，暖色侧光，左侧预留文案区域。', images: ['/covers/thermos-1.svg'] }

export const demoPromptAssets = [
  ['保温杯通勤品牌首图', '品牌首图', 'verified', '即梦', '真实电商摄影，保温杯置于通勤包与早餐桌面之间，商品居中偏右，清晨暖色侧光，左侧保留文案区域，柔和接触阴影，画面无文字。'],
  ['保温杯白底标准主图', '白底图', 'verified', '通用', '纯白背景下的保温杯标准商品摄影，完整杯身，正面略微俯视，真实金属材质，柔和棚拍光线与自然阴影，商品占画面 75%，无文字无道具。'],
  ['保温杯防漏功能演示图', '功能演示图', 'draft', 'Midjourney', '手持保温杯倒置在干燥纸巾上方，杯盖与密封结构清晰可见，画面聚焦防漏实验，明亮简洁背景，真实高速摄影，无夸张水滴，无文字。'],
  ['保温杯材质细节图', '商品细节图', 'draft', '即梦', '保温杯杯口与内胆的微距特写，清晰呈现金属纹理、杯口曲线和工艺细节，浅景深，柔和侧光，背景干净，真实产品摄影。'],
].map(([name, imageType, status, tool, prompt], index) => ({
  id: `example-image-${index + 1}`,
  name,
  category: '保温杯',
  scene: 'AI 主图',
  imageType,
  status,
  createdAt: now,
  updatedAt: now,
  summary: '参考通勤类高销量商品的构图与光线，突出保温杯的使用场景和材质。',
  basePrompt: prompt,
  negativePrompt: '商品变形、错误结构、乱码、水印、过度反光、额外 Logo',
  productConstraints: '保持杯身比例、颜色、杯盖结构和 Logo 位置一致。',
  validationNotes: status === 'verified' ? '已人工确认构图和商品一致性。' : '',
  source,
  modelVariants: [{ id: `example-variant-${index + 1}`, tool, prompt, negativePrompt: '商品变形、错误结构、乱码、水印', updatedAt: now }],
  isExample: true,
}))
