# Category Data Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add persistent category product sources, user-controlled analysis selection, append-only analysis runs, and multi-product visual evidence to the existing category workspace.

**Architecture:** Extend the atomic local JSON store with products and analysis runs. Keep aggregation prompts append-only and add duplicate-content protection. React introduces data-source and history panels without changing the established category tree or prompt drawer editing contract.

**Tech Stack:** React, TypeScript, Express, Electron, Vitest, Playwright.

---

### Task 1: Product and analysis-run persistence

**Files:** `src/types/image.ts`, `server/library.mjs`, `server/app.mjs`, `src/hooks/useLibrary.ts`, `tests/data-source-store.test.ts`, `tests/data-source-api.test.ts`

- [x] Write failing tests for importing products, category deduplication, removal, analysis-run snapshots, and duplicate prompt rejection.
- [x] Implement product import/list/remove and analysis-run creation with atomic persistence.
- [x] Add API routes and `useLibrary` actions while preserving existing library reads.

### Task 2: Configurable collection and controlled analysis

**Files:** `server/image-analysis.mjs`, `server/app.mjs`, `src/sections/ImageAnalysis.tsx`, `tests/image-analysis.test.ts`

- [x] Allow 1—50 selected products while keeping ten-product fixture coverage.
- [x] Add configurable collection count, candidate selection, confirm-to-source, link import, and product removal.
- [x] Default analysis selection to every active product and create an analysis record for each run.
- [x] Preserve separate main/detail aggregation and three candidates per type.

### Task 3: Category data-source and history panels

**Files:** `src/sections/LibraryHome.tsx`, `src/sections/DataSourcePanel.tsx`, `src/sections/AnalysisHistory.tsx`

- [x] Add asset/data-source/history views inside each category.
- [x] Replace “重新分析” with state-aware add/generate/append actions.
- [x] Display product images, metadata, removal, run times, product counts, and generated prompt counts.

### Task 4: Multi-product prompt evidence

**Files:** `src/sections/PromptDrawer.tsx`, `server/image-analysis.mjs`, `src/data/imageDemo.ts`

- [x] Store analysis-run IDs and structured reference-product arrays on candidates.
- [x] Show each reference product with title, link, main image, and detail thumbnails in the prompt drawer.
- [x] Preserve the existing single-source fallback for older assets.

### Task 5: Verification and delivery

**Files:** `scripts/verify-client.cjs`, `README.md`, `package.json`

- [x] Extend real client verification for candidate confirmation, source removal, append analysis, history, and multi-product evidence.
- [x] Run all tests, lint, build, screenshot inspection, and packaged-client verification.
- [x] Update documentation/version, commit, push `main`, and verify remote SHA.
