# Internal Prompt Library MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal, local web tool that collects or accepts Douyin reference videos, analyses storyboard frames and speech through a configurable multimodal model, and generates three copyable prompt sets.

**Architecture:** A single Node server hosts the JSON API, uploads, local media, and Vite in middleware mode. React manages one continuous three-step workspace and persists results in localStorage. A clearly labelled local example exercises the complete workflow without credentials; real analysis uses an OpenAI-compatible vision/transcription API configured through environment variables.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, Express, Multer, ffmpeg-static, Vitest.

---

## File structure

- `src/types/index.ts`: video, shot, analysis, and prompt-set contracts.
- `src/data/demo.ts`: explicitly labelled example videos and results.
- `src/lib/workspace.ts`: pure selection, formatting, JSON import, and prompt-copy helpers.
- `src/hooks/useWorkspace.ts`: workspace state, localStorage persistence, and API actions.
- `src/sections/CollectionPanel.tsx`: keyword collection, URL input, upload, and video selection.
- `src/sections/AnalysisPanel.tsx`: overall creative summary and timestamped storyboard.
- `src/sections/PromptPanel.tsx`: three prompt directions and copy actions.
- `src/App.tsx`: one-page shell and step navigation.
- `server/index.mjs`: Express API, Vite integration, uploads, and production static hosting.
- `server/ai.mjs`: multimodal analysis, transcription, and structured JSON parsing.
- `server/video.mjs`: FFmpeg frame/audio extraction.
- `server/collect.mjs`: replaceable Douyin collector HTTP adapter.
- `tests/`: unit and API tests.

### Task 1: Project and domain contracts

- [ ] Initialise Git on `main`, add the supplied `origin`, and install dependencies.
- [ ] Add Express, Multer, ffmpeg-static, dotenv, and Vitest.
- [ ] Define `ReferenceVideo`, `Shot`, `VideoAnalysis`, and `PromptSet` with stable IDs and timestamps.
- [ ] Add `npm run dev`, `build`, `start`, and `test` commands; `dev` must accept `--host` and `--port`.
- [ ] Add `.gitignore` entries for dependencies, build output, environment files, uploads, and local data.

### Task 2: Pure workspace helpers (TDD)

- [ ] Write failing Vitest cases proving that demo videos are selected by default, selection is capped at three, prompt text contains every shot, and invalid imported JSON is rejected.
- [ ] Run `npx vitest run tests/workspace.test.ts` and confirm failure because `src/lib/workspace.ts` does not exist.
- [ ] Implement `toggleVideoSelection(videos, id)`, `formatMetric(value)`, `promptSetToText(promptSet)`, and `parseWorkspaceImport(text)`.
- [ ] Re-run the tests and require all tests to pass.

### Task 3: Three-step React workspace

- [ ] Build the collection panel with keyword, 7/30-day range, result count, a collect action, manual URL input, and local video upload.
- [ ] Show videos as selectable rows with cover, title, author, metrics, source link, and example/upload labels.
- [ ] Build analysis cards with overall summary, hook, reusable method, and shots containing time range, keyframe, visual description, speech/subtitles, and purpose.
- [ ] Build exactly three prompt cards: original-structure adaptation, selling-point emphasis, and scenario-based recommendation. Each exposes full-copy and per-shot-copy actions.
- [ ] Add loading, empty, and actionable error states. Never present example output as a real AI result.
- [ ] Persist workspace state after changes and restore it on reload.

### Task 4: Local API and AI adapter (TDD)

- [ ] Write failing tests for fenced/raw JSON extraction and malformed AI responses in `tests/ai.test.ts`.
- [ ] Implement strict structured-output parsing and user-facing errors without logging credentials.
- [ ] Implement local uploads under `data/uploads`, static media serving, and a health/config endpoint exposing only boolean configuration status.
- [ ] Extract a bounded set of frames using ffmpeg-static; optionally extract audio and call the configured transcription endpoint.
- [ ] Send frames, product metadata, and transcript to the configured OpenAI-compatible chat endpoint. Validate and return analysis plus three prompt sets.
- [ ] Implement the Douyin collector as an optional HTTP adapter configured by `DOUYIN_COLLECTOR_URL`; without it, return HTTP 503 with instructions to paste links or upload a video.
- [ ] Add `.env.example` documenting non-secret configuration keys only.

### Task 5: Verification and repository delivery

- [ ] Run unit tests, TypeScript compilation, production build, and ESLint; fix every failure introduced by this work.
- [ ] Start the local server temporarily and use browser automation to test example loading, three-video selection, analysis display, prompt copying, manual-link validation, upload validation, and responsive layout.
- [ ] Stop every development server and verify no Node/Vite child process remains.
- [ ] Add a concise README with setup, model configuration, real-analysis limitations, and Douyin adapter expectations.
- [ ] Review `git diff`, commit the completed MVP, push `main` to the supplied repository, and verify the remote tip matches the local commit.
