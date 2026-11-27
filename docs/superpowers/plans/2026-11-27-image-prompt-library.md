# Image Prompt Asset Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the visible video workflow with a B2B image-prompt asset library backed by Taobao product image analysis, editable taxonomies, model variants, and local persistence.

**Architecture:** React provides a compact admin shell with library, analysis, and image-type sections. Express owns atomic JSON persistence, image uploads, Taobao adapter calls, and multimodal analysis. Existing video modules remain available but are not linked from the new shell.

**Tech Stack:** React, TypeScript, Express, Electron, Vitest, Playwright, Tailwind CSS.

---

### Task 1: Asset contracts and pure helpers

**Files:** `src/types/image.ts`, `src/lib/library.ts`, `src/data/imageDemo.ts`, `tests/library.test.ts`, `tests/image-demo.test.ts`

- [x] Write failing tests for category/scene/type/tool/status/keyword filters and aggregate counts.
- [x] Run `npx vitest run tests/library.test.ts`; expect missing-module failure.
- [x] Implement `filterPromptAssets(assets, filters)` and `getLibraryStats(assets, imageTypes)` with deterministic results.
- [x] Add typed demo products and two candidates per selected image type; test exact candidate counts and `draft` status.
- [x] Run both test files and require success.

### Task 2: Atomic local library and image-analysis API

**Files:** `server/library.mjs`, `server/taobao.mjs`, `server/image-analysis.mjs`, `server/config.mjs`, `server/app.mjs`, `tests/library-store.test.ts`, `tests/taobao.test.ts`, `tests/image-analysis.test.ts`, `tests/image-api.test.ts`

- [x] Write failing store tests for create, update, model variants, verification, deletion, custom image types, and malformed input.
- [x] Implement atomic `library.json` persistence and built-in image-type definitions.
- [x] Write failing adapter tests for Taobao request/response and absent-service errors; implement the adapter.
- [x] Add image uploads limited to nine JPEG/PNG/WebP files per request and safe local-path resolution.
- [x] Write failing AI tests for image content payloads, product analysis, candidate parsing, and two candidates per type; implement real and mockable analysis functions.
- [x] Add `taobaoCollectorUrl` to local settings without exposing credentials.

### Task 3: B2B asset library interface

**Files:** `src/App.tsx`, `src/hooks/useLibrary.ts`, `src/sections/LibraryHome.tsx`, `src/sections/PromptDrawer.tsx`, `src/index.css`

- [x] Build a neutral admin shell with dark sidebar, compact header, four statistics, six filters, and a dense asset table.
- [x] Load and persist assets through `/api/library`; show loading, empty, and actionable error states.
- [x] Implement a right-side drawer with reference evidence, base prompt, model variants, notes, copy, edit, verification, and deletion.
- [x] Preserve the existing video components without importing them into the new shell.
- [x] Verify TypeScript, lint, and client table/drawer interactions.

### Task 4: Taobao analysis and taxonomy management

**Files:** `src/sections/ImageAnalysis.tsx`, `src/sections/ImageTypes.tsx`, `src/sections/SettingsDialog.tsx`

- [x] Build Taobao collection, manual product entry, multi-image upload, and selection for up to three products.
- [x] Display product/visual analysis, scene selection, up to three image types, tool selection, and two candidates per type.
- [x] Save selected candidates as drafts and surface them in the library.
- [x] Build scene tabs, taxonomy table, asset counts, and a custom image-type dialog.
- [x] Add Taobao collector configuration while retaining legacy video settings in the server.

### Task 5: End-to-end verification and delivery

**Files:** `scripts/verify-client.cjs`, `scripts/verify-video-client.cjs`, `README.md`

- [x] Preserve the previous client verifier as `verify-video-client.cjs` and write a new image-library verifier.
- [x] Run all old and new tests, lint, production build, and real Electron interactions including refresh persistence.
- [x] Rebuild the Windows portable client and verify the packaged executable.
- [x] Update README with image workflows and current Taobao/manual-input boundaries.
- [x] Review the diff for secrets and generated artifacts, commit, push `main`, and verify the remote commit matches local.
