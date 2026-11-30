# Category Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the flat prompt table with a category-first workspace containing main-image, detail-image, and future-video groups, collapsible content types, and persistent custom categories.

**Architecture:** Derive the initial category tree from existing asset names plus stored custom definitions. Keep prompt assets and the detail drawer compatible. Add small pure helpers for tree construction and selection, and extend the existing atomic JSON store for category definitions.

**Tech Stack:** React, TypeScript, Express, Electron, Vitest, Playwright.

---

### Task 1: Category model and tree helpers

**Files:** `src/types/image.ts`, `src/lib/category.ts`, `tests/category-tree.test.ts`

- [x] Write failing tests for built-in mappings, unknown categories, parent aggregation, first-leaf selection, and custom definitions.
- [x] Implement `buildCategoryTree`, `filterAssetsByCategory`, and `firstCategoryWithAssets`.
- [x] Run the category tests and require success.

### Task 2: Persistent custom categories

**Files:** `server/library.mjs`, `server/app.mjs`, `src/hooks/useLibrary.ts`, `tests/library-store.test.ts`, `tests/image-api.test.ts`

- [x] Add failing tests for custom category creation, duplicate rejection, and persistence.
- [x] Extend `library.json` and `POST /api/categories` without changing existing assets.
- [x] Expose categories and `addCategory` through `useLibrary`.

### Task 3: Category-first library workspace

**Files:** `src/sections/LibraryHome.tsx`, `src/sections/CategoryTree.tsx`

- [x] Build the expandable/searchable category sidebar and custom-category form.
- [x] Select the last-used or first available category and scope all counts to that selection.
- [x] Add main-image, detail-image, and video tabs; retain a clear video empty state.
- [x] Replace the flat table with collapsible type groups and compact prompt rows.
- [x] Preserve the existing detail drawer, copy, edit, delete, and verification actions.

### Task 4: Verification and delivery

**Files:** `scripts/verify-client.cjs`, `README.md`, `package.json`

- [x] Extend Electron verification for category selection, tabs, type groups, custom category persistence, and existing asset editing.
- [x] Run all tests, lint, build, screenshot inspection, and packaged-client verification.
- [x] Update documentation and version, commit, push `main`, and verify the remote SHA.
