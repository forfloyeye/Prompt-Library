# Admin Visual Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Refine the existing B2B image-prompt client into a light, polished blue admin interface without changing any behavior or data contract.

**Architecture:** Reuse every existing component and hook. Changes are limited to Tailwind classes and shared CSS tokens; APIs and state management remain untouched.

**Tech Stack:** React, TypeScript, Tailwind CSS, Electron, Playwright.

---

### Task 1: Shared visual foundation and admin shell

**Files:** `src/index.css`, `src/App.tsx`

- [x] Replace the dark sidebar with a light surface, blue active navigation, subtle dividers, and readable secondary text.
- [x] Refine the sticky header, search field, primary action, page background, focus rings, scrollbars, and shared `.input-admin`.
- [x] Keep navigation labels, button names, and hook calls unchanged for automation compatibility.

### Task 2: Library, analysis, and taxonomy surfaces

**Files:** `src/sections/LibraryHome.tsx`, `src/sections/ImageAnalysis.tsx`, `src/sections/ImageTypes.tsx`

- [x] Add pastel icon plates, softer stat cards, refined filter controls, and clearer table hierarchy.
- [x] Unify card radius, border, shadow, selected state, and hover feedback across analysis and taxonomy pages.
- [x] Preserve all table roles, form placeholders, and workflow actions.

### Task 3: Drawer, dialog, verification, and delivery

**Files:** `src/sections/PromptDrawer.tsx`, `src/sections/SettingsDialog.tsx`, `README.md`

- [x] Refine the drawer into a floating panel with consistent prompt blocks, fields, badges, and actions.
- [x] Align settings dialog colors and controls with the blue admin theme.
- [x] Run `npm test`, `npm run lint`, `npm run build`, and `npm run verify:client`.
- [x] Inspect screenshots, rebuild the portable Windows client, commit, push `main`, and verify the remote SHA.
