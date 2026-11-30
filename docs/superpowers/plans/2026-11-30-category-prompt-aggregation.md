# Category Prompt Aggregation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build category-level image prompt assets by analysing exactly ten products individually, then aggregating their findings into three prompts for every main-image and detail-image type.

**Architecture:** Keep the polished B2B shell and JSON asset store. Replace analysis configuration with a fixed ten-product pipeline; split real AI aggregation into main-image and detail-image requests. Remove visible model-tool concerns while retaining optional legacy fields for stored-data compatibility.

**Tech Stack:** React, TypeScript, Express, Electron, Vitest, Playwright.

---

### Task 1: Aggregation contracts and test fixtures

**Files:** `src/types/image.ts`, `src/data/imageDemo.ts`, `src/lib/library.ts`, `tests/image-demo.test.ts`, `tests/library.test.ts`

- [x] Change demo fixtures to ten products and add a per-product `extractedPrompt` field.
- [x] Write failing tests requiring ten individual analyses and three candidates for every built-in main/detail image type.
- [x] Implement deterministic demo aggregation with category-level source metadata and no model variants.
- [x] Replace tool statistics with distinct category coverage; remove tool filtering from the active filter contract.

### Task 2: Ten-product server analysis pipeline

**Files:** `server/image-analysis.mjs`, `server/app.mjs`, `tests/image-analysis.test.ts`, `tests/image-api.test.ts`

- [x] Write failing tests for exactly ten products, ten per-product analyses, separate main/detail aggregation, three candidates per type, and no variants.
- [x] Implement staged analysis with structured JSON validation and category-level candidate sources.
- [x] Require exactly ten products at `/api/image-analysis`; remove scene, type, and tool request requirements.
- [x] Preserve all existing video endpoints and local asset CRUD compatibility.

### Task 3: Remove tool management from the B2B interface

**Files:** `src/sections/LibraryHome.tsx`, `src/sections/PromptDrawer.tsx`, `src/sections/ImageTypes.tsx`

- [x] Remove tool statistics, filters, table columns, candidate badges, and model-variant editing.
- [x] Keep prompt editing, reference evidence, verification, copying, and taxonomy management unchanged.
- [x] Restrict visible analysis scenes to AI 主图 and AI 详情图.

### Task 4: Rebuild the analysis page around category aggregation

**Files:** `src/sections/ImageAnalysis.tsx`

- [x] Collect the top ten products and show all ten without selection limits.
- [x] Display each product's analysis and extracted prompt before aggregate results.
- [x] Generate all main/detail types automatically and provide main/detail result tabs.
- [x] Group three candidates under each image type and save candidates as category-level drafts.

### Task 5: Verification and delivery

**Files:** `scripts/verify-client.cjs`, `README.md`, `package.json`

- [x] Update real Electron verification for ten products, grouped aggregate results, saving, editing, and persistence.
- [x] Run all tests, lint, production build, and packaged-client verification.
- [x] Update documentation, increment the patch version, rebuild Windows, commit, push `main`, and verify remote SHA.
