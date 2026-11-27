import { describe, expect, it } from 'vitest'
import { createDemoResult, demoVideos } from '../src/data/demo'

describe('createDemoResult', () => {
  it('creates analysis for each selected example and exactly three five-shot prompt sets', () => {
    const videos = demoVideos.filter((video) => video.selected)
    const result = createDemoResult(videos)
    expect(result.analyses.map((analysis) => analysis.videoId)).toEqual(videos.map((video) => video.id))
    expect(result.promptSets).toHaveLength(3)
    expect(result.promptSets.every((promptSet) => promptSet.shots.length === 5)).toBe(true)
    expect(result.isExample).toBe(true)
  })
})
