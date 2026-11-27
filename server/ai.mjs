import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { extractAudio, extractFrames } from './video.mjs'

function parseJson(text) {
  if (typeof text !== 'string') throw new Error('模型没有返回有效的 JSON')
  const trimmed = text.trim()
  const unfenced = trimmed.startsWith('```')
    ? trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    : trimmed
  try {
    return JSON.parse(unfenced)
  } catch {
    throw new Error('模型没有返回有效的 JSON')
  }
}

export function parseAnalysisResult(text) {
  const result = parseJson(text)
  if (!result?.analysis || !Array.isArray(result.analysis.shots)) {
    throw new Error('模型结果缺少分镜分析')
  }
  return result
}

export function parsePromptSetsResult(text) {
  const result = parseJson(text)
  if (!Array.isArray(result.promptSets) || result.promptSets.length !== 3) {
    throw new Error('模型必须返回 3 套提示词')
  }
  return result
}

export function parseStructuredResult(text) {
  const result = parseAnalysisResult(text)
  parsePromptSetsResult(JSON.stringify(result))
  return result
}

function messageText(message) {
  if (typeof message?.content === 'string') return message.content
  if (Array.isArray(message?.content)) return message.content.map((part) => part.text ?? '').join('')
  return ''
}

async function requestChat(config, messages, fetcher) {
  const response = await fetcher(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({ model: config.visionModel, messages, temperature: 0.3, max_tokens: 10000 }),
    signal: AbortSignal.timeout(180000),
  })
  if (!response.ok) {
    let detail = ''
    try {
      const payload = await response.json()
      detail = payload.error?.message ?? payload.message ?? ''
    } catch {
      detail = ''
    }
    throw new Error(`模型接口返回 ${response.status}${detail ? `：${detail}` : ''}`)
  }
  const payload = await response.json()
  const content = messageText(payload.choices?.[0]?.message)
  if (!content) throw new Error('模型接口没有返回分析内容')
  return content
}

async function transcribeVideo(videoPath, workDir, config, fetcher) {
  if (!config.transcriptionModel) return ''
  const audioPath = await extractAudio(videoPath, path.join(workDir, 'audio.mp3'))
  const form = new FormData()
  form.append('model', config.transcriptionModel)
  form.append('file', new Blob([fs.readFileSync(audioPath)]), 'audio.mp3')
  const response = await fetcher(`${config.baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.apiKey}` },
    body: form,
    signal: AbortSignal.timeout(180000),
  })
  if (!response.ok) throw new Error(`口播转写接口返回 ${response.status}`)
  const payload = await response.json()
  return String(payload.text ?? '')
}

async function analyzeVideo(video, category, config, framesDir, fetcher) {
  const analysisId = randomUUID()
  const outputDir = path.join(framesDir, analysisId)
  const frames = await extractFrames(video.filePath, outputDir, { interval: 3, maxFrames: 10 })
  if (!frames.length) throw new Error(`无法从“${video.title}”中提取画面`)

  const transcript = await transcribeVideo(video.filePath, outputDir, config, fetcher)
  const prompt = `你是电商带货视频导演。请根据按时间顺序抽取的视频关键帧${transcript ? '和口播转写' : ''}，拆解这条「${category || '电商商品'}」参考视频。\n视频标题：${video.title}\n口播转写：${transcript || '未提供；仅根据可见字幕和画面判断，不要编造听不到的口播。'}\n\n要求：\n1. 合并连续同镜头，按真实时间范围输出分镜，不要为每张帧机械建立一个分镜。\n2. 画面描述包含人物、商品、场景、景别、运镜和动作。\n3. 口播或字幕必须忠于输入，不确定就填空字符串。\n4. 区分可观察事实与创意推断，不承诺销量。\n5. 只返回 JSON，不要 Markdown。结构为 {"analysis":{"productSummary":"","overallSummary":"","hook":"","reusableMethod":"","shots":[{"start":0,"end":3,"visual":"","speech":"","subtitles":"","purpose":""}]}}。`

  const content = [{ type: 'text', text: prompt }]
  frames.forEach((frame) => {
    content.push({ type: 'text', text: `关键帧时间：${frame.timestamp} 秒` })
    content.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${fs.readFileSync(frame.path).toString('base64')}` } })
  })
  const text = await requestChat(config, [{ role: 'user', content }], fetcher)
  const { analysis } = parseAnalysisResult(text)

  return {
    videoId: video.id,
    productSummary: String(analysis.productSummary ?? ''),
    overallSummary: String(analysis.overallSummary ?? ''),
    hook: String(analysis.hook ?? ''),
    reusableMethod: String(analysis.reusableMethod ?? ''),
    shots: analysis.shots.map((shot, index) => {
      const start = Number(shot.start) || 0
      const nearest = frames.reduce((best, frame) => Math.abs(frame.timestamp - start) < Math.abs(best.timestamp - start) ? frame : best, frames[0])
      return {
        id: `${video.id}-shot-${index + 1}`,
        start,
        end: Number(shot.end) || start + 3,
        keyframe: `/media/frames/${analysisId}/${nearest.filename}`,
        visual: String(shot.visual ?? ''),
        speech: String(shot.speech ?? ''),
        subtitles: String(shot.subtitles ?? ''),
        purpose: String(shot.purpose ?? '商品展示'),
      }
    }),
  }
}

async function generatePromptSets(analyses, category, config, fetcher) {
  const source = analyses.map((analysis) => ({
    productSummary: analysis.productSummary,
    overallSummary: analysis.overallSummary,
    hook: analysis.hook,
    reusableMethod: analysis.reusableMethod,
    shots: analysis.shots.map(({ start, end, visual, speech, subtitles, purpose }) => ({ start, end, visual, speech, subtitles, purpose })),
  }))
  const prompt = `你是电商 AI 视频提示词专家。基于这些真实参考视频的拆解，为类目「${category || '当前商品'}」创作 3 套可执行的 20 秒、9:16 带货视频提示词。\n\n参考拆解：${JSON.stringify(source)}\n\n要求：\n1. 三套方向必须依次为 adapt（原拍法复刻）、selling-point（卖点强化）、scenario（场景种草）。\n2. 每套包含完整视频提示词、5 个逐镜头提示词、口播和负面约束。\n3. 复用创意结构而不是照抄原文；商品没有依据的属性不得编造。\n4. 每个镜头提示词包含画面、景别、运镜、商品状态、光线和节奏，能直接交给生视频模型。\n5. 始终强调商品比例、颜色、Logo 和结构一致，不承诺“必爆”。\n6. 只返回 JSON，不要 Markdown。结构为 {"promptSets":[{"id":"adapt","direction":"adapt","name":"原拍法复刻","summary":"","fullPrompt":"","shots":[{"index":1,"timing":"0—4 秒","visual":"","speech":"","prompt":""}],"negativePrompt":""}]}。`
  const text = await requestChat(config, [{ role: 'user', content: prompt }], fetcher)
  return parsePromptSetsResult(text).promptSets.map((promptSet, setIndex) => ({
    ...promptSet,
    id: String(promptSet.id ?? ['adapt', 'selling-point', 'scenario'][setIndex]),
    direction: ['adapt', 'selling-point', 'scenario'][setIndex],
    name: String(promptSet.name ?? ['原拍法复刻', '卖点强化', '场景种草'][setIndex]),
    summary: String(promptSet.summary ?? ''),
    fullPrompt: String(promptSet.fullPrompt ?? ''),
    negativePrompt: String(promptSet.negativePrompt ?? ''),
    shots: Array.isArray(promptSet.shots) ? promptSet.shots.map((shot, index) => ({
      index: Number(shot.index) || index + 1,
      timing: String(shot.timing ?? `${index * 4}—${(index + 1) * 4} 秒`),
      visual: String(shot.visual ?? ''),
      speech: String(shot.speech ?? ''),
      prompt: String(shot.prompt ?? ''),
    })) : [],
  }))
}

export async function analyzeWorkspace({ category, videos, config, framesDir, fetcher = fetch }) {
  const analyses = []
  for (const video of videos) {
    analyses.push(await analyzeVideo(video, category, config, framesDir, fetcher))
  }
  const promptSets = await generatePromptSets(analyses, category, config, fetcher)
  return { analyses, promptSets, isExample: false, generatedAt: new Date().toISOString() }
}
