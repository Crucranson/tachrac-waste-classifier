# Waste Classifier Web App (Teachable Machine) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% client-side web application for waste classification powered by Google Teachable Machine models, supporting shareable model URLs, local/uploaded model files (`model.json`, `metadata.json`, `weights.bin`), and a built-in demo mode when the user has not trained a model yet.

**Architecture:** Static SPA built with Vite + React + TypeScript + Tailwind CSS. TensorFlow.js (`@teachablemachine/image`) runs inference directly in the browser via WebGL/WASM with zero backend server required. Domain logic (label-to-waste-bin mapping, URL/file validation, model lifecycle, and `localStorage` scan history) is isolated in pure TypeScript modules tested with Vitest, while React components focus on model selection, throttled realtime webcam scanning, image upload, and result presentation.

**Tech Stack:** Vite, React 18/19, TypeScript, Tailwind CSS, `@tensorflow/tfjs`, `@teachablemachine/image`, Vitest, `agent-browser` (UI verification).

**Spec:** Approved user requirements in conversation — Vite + React (client-side SPA), support both Teachable Machine link and uploaded/local model files, adaptive to any class labels (since user has no model yet), clean non-over-engineered codebase (`ponytail`), keep `orchestration` skill.

## Global Constraints

- 100% client-side execution (no Node.js/Express backend server required at runtime).
- Must support 3 model input modes: (1) Teachable Machine shareable URL, (2) uploading 3 model files (`model.json`, `metadata.json`, `weights.bin`), and (3) built-in Demo Mode so the app is immediately testable without a model.
- Must run smoothly on both desktop and mobile browsers (front/back camera switching, responsive layout).
- Vietnamese UI copy, clean visual design (following `impeccable` & `design-taste-frontend` principles), minimal code without over-engineering (`ponytail`) and avoiding unnecessary React re-renders during webcam inference (`vercel-react-best-practices`).
- Keep global skill `orchestration` restored and intact alongside web/dev skills.

## Review Focus

1. **Malformed or variant Teachable Machine URLs** (leading/trailing whitespace, missing trailing `/`, pasted with `/model.json`, or non-HTTP/invalid string) → `normalizeModelUrl` normalizes valid URLs cleanly and throws a clear Vietnamese error for invalid ones (pinned in Task 2).
2. **Incomplete model file uploads** (missing any of `model.json`, `metadata.json`, or `weights.bin`) → `validateModelFiles` identifies the exact missing file(s) instead of crashing inside TF.js (pinned in Task 2).
3. **Unpredictable class names from user-trained models** (mixed case, Vietnamese with/without diacritics, underscores, or generic names like `"Class 1"`) → `resolveWasteGuide` matches common waste types flexibly and returns a safe generic fallback guide for unknown labels (pinned in Task 1).
4. **Low-confidence (< 60%) or empty predictions** → `ResultPanel` displays a clear low-confidence warning prompting better lighting/framing instead of presenting an uncertain guess as fact (pinned in Task 4).
5. **Corrupt `localStorage` JSON or history overflow (> 50 records)** → `historyStorage` recovers safely to an empty array without throwing and caps stored history to the 50 most recent records (pinned in Task 3).

---

## File Structure

```text
c:\Users\epicg\Desktop\nmcntt\
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── public/
│   └── model/                       # Optional drop-in folder for default local model files
├── src/
│   ├── main.tsx                     # React entry point
│   ├── index.css                    # Tailwind CSS entry & theme tokens
│   ├── App.tsx                      # Root layout coordinating model state, scan tabs, results & history
│   ├── types/
│   │   └── waste.ts                 # Shared TypeScript interfaces (ModelSource, PredictionItem, WasteGuide, ScanRecord)
│   ├── data/
│   │   ├── wasteGuides.ts           # Waste category catalog + resolveWasteGuide() label matcher
│   │   └── wasteGuides.test.ts      # Unit tests for label matching & fallback
│   ├── services/
│   │   ├── tmModel.ts               # URL normalization, file validation, loadFromUrl/Files, predict, dispose, demo predict
│   │   ├── tmModel.test.ts          # Unit tests for URL normalization & file validation
│   │   ├── historyStorage.ts        # Safe localStorage read/write/stats with 50-item cap
│   │   └── historyStorage.test.ts   # Unit tests for storage, corruption recovery & cap
│   └── components/
│       ├── ModelSelector.tsx        # Mode switcher: Link URL / Upload 3 files / Demo Mode + export guide
│       ├── CameraScanner.tsx        # Realtime webcam feed, facingMode toggle, 250ms throttled inference
│       ├── ImageUploader.tsx        # Drag-and-drop / file picker for static image classification
│       ├── ResultPanel.tsx          # Top prediction, confidence %, <60% warning, bin color & disposal guide
│       └── ScanHistory.tsx          # Recent scans list + per-category stats + clear button
```

---

### Task 1: Project Scaffolding, Domain Types & Waste Guide Mapper

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx`
- Create: `src/types/waste.ts`
- Create: `src/data/wasteGuides.ts`
- Test: `src/data/wasteGuides.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `src/types/waste.ts`: `ModelMode = 'url' | 'files' | 'demo'`, `WasteCategoryId = 'plastic' | 'paper' | 'glass' | 'metal' | 'organic' | 'hazardous' | 'other'`, `PredictionItem = { className: string; probability: number }`, `WasteGuide = { categoryId: WasteCategoryId; labelVi: string; binName: string; binColor: string; instructions: string[]; tip: string }`, `ScanRecord = { id: string; timestamp: number; className: string; categoryId: WasteCategoryId; probability: number; source: 'camera' | 'image' }`
  - `src/data/wasteGuides.ts`: `resolveWasteGuide(className: string): WasteGuide`, `WASTE_GUIDES: Record<WasteCategoryId, WasteGuide>`

- [ ] **Step 1: Scaffold Vite + React + TypeScript + Tailwind CSS + Vitest project**

Run in `c:\Users\epicg\Desktop\nmcntt`:
- Initialize Vite React TS project, install `@tensorflow/tfjs`, `@teachablemachine/image`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, and dev dependency `vitest`.
- Configure `vite.config.ts` with React + Tailwind plugins and Vitest config; add `"test": "vitest run"` to `package.json`.

- [ ] **Step 2: Create `src/types/waste.ts`**

Define and export `ModelMode`, `WasteCategoryId`, `PredictionItem`, `WasteGuide`, and `ScanRecord` matching the Interfaces block.

- [ ] **Step 3: Write failing tests in `src/data/wasteGuides.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { resolveWasteGuide } from './wasteGuides';

describe('resolveWasteGuide', () => {
  it('matches English and Vietnamese labels case-insensitively and without diacritics', () => {
    expect(resolveWasteGuide('PLASTIC_BOTTLE').categoryId).toBe('plastic');
    expect(resolveWasteGuide('Chai nhựa').categoryId).toBe('plastic');
    expect(resolveWasteGuide('giay carton').categoryId).toBe('paper');
    expect(resolveWasteGuide('Rác hữu cơ').categoryId).toBe('organic');
    expect(resolveWasteGuide('Pin cũ / Nguy hại').categoryId).toBe('hazardous');
    expect(resolveWasteGuide('Lon kim loại').categoryId).toBe('metal');
    expect(resolveWasteGuide('Thủy tinh').categoryId).toBe('glass');
  });

  it('returns safe fallback guide for unknown or generic labels', () => {
    const guide = resolveWasteGuide('Class 1');
    expect(guide.categoryId).toBe('other');
    expect(guide.instructions.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test`
Expected: FAIL (`Cannot find module './wasteGuides'`)

- [ ] **Step 5: Implement `src/data/wasteGuides.ts`**

Implement `WASTE_GUIDES` and `resolveWasteGuide(className: string): WasteGuide` using Unicode NFD diacritic stripping + keyword matching, falling back to `WASTE_GUIDES.other`.

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all `wasteGuides.test.ts` assertions pass)

- [ ] **Step 7: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Vite React TS project and add waste guide mapper"
```

---

### Task 2: Teachable Machine Model Service (`tmModel.ts`)

**Files:**
- Create: `src/services/tmModel.ts`
- Test: `src/services/tmModel.test.ts`

**Interfaces:**
- Consumes: `PredictionItem` from `src/types/waste.ts`
- Produces:
  - `LoadedModel = { kind: 'tm'; model: tmImage.CustomMobileNet; labels: string[] } | { kind: 'demo'; labels: string[] }`
  - `normalizeModelUrl(rawInput: string): { modelUrl: string; metadataUrl: string }`
  - `validateModelFiles(files: File[]): { modelFile: File; weightsFile: File; metadataFile: File }`
  - `loadModelFromUrl(rawInput: string): Promise<LoadedModel>`
  - `loadModelFromFiles(files: File[]): Promise<LoadedModel>`
  - `createDemoModel(): LoadedModel`
  - `predictFromElement(loaded: LoadedModel, element: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement): Promise<PredictionItem[]>`
  - `disposeModel(loaded: LoadedModel | null): void`

- [ ] **Step 1: Write failing tests in `src/services/tmModel.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { normalizeModelUrl, validateModelFiles } from './tmModel';

describe('normalizeModelUrl', () => {
  it('adds trailing slash and appends model.json / metadata.json', () => {
    expect(normalizeModelUrl('  https://teachablemachine.withgoogle.com/models/abc123  ')).toEqual({
      modelUrl: 'https://teachablemachine.withgoogle.com/models/abc123/model.json',
      metadataUrl: 'https://teachablemachine.withgoogle.com/models/abc123/metadata.json',
    });
  });

  it('handles URLs already ending with /model.json', () => {
    expect(normalizeModelUrl('https://example.com/my-model/model.json')).toEqual({
      modelUrl: 'https://example.com/my-model/model.json',
      metadataUrl: 'https://example.com/my-model/metadata.json',
    });
  });

  it('throws clear error for empty or invalid URLs', () => {
    expect(() => normalizeModelUrl('')).toThrow();
    expect(() => normalizeModelUrl('not-a-url')).toThrow();
    expect(() => normalizeModelUrl('ftp://example.com/model')).toThrow();
  });
});

describe('validateModelFiles', () => {
  it('extracts model.json, metadata.json, and weights.bin regardless of order', () => {
    const files = [
      new File(['{}'], 'metadata.json'),
      new File(['bin'], 'weights.bin'),
      new File(['{}'], 'model.json'),
    ];
    const res = validateModelFiles(files);
    expect(res.modelFile.name).toBe('model.json');
    expect(res.weightsFile.name).toBe('weights.bin');
    expect(res.metadataFile.name).toBe('metadata.json');
  });

  it('throws listing exact missing required file names', () => {
    const files = [new File(['{}'], 'model.json')];
    expect(() => validateModelFiles(files)).toThrow(/metadata\.json/);
    expect(() => validateModelFiles(files)).toThrow(/weights\.bin/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL (`Cannot find module './tmModel'`)

- [ ] **Step 3: Implement `src/services/tmModel.ts`**

Implement `normalizeModelUrl`, `validateModelFiles`, `loadModelFromUrl` (via `tmImage.load`), `loadModelFromFiles` (via `tmImage.loadFromFiles`), `createDemoModel` (deterministic mock predictions across 5 common waste classes for testing UI without a model), `predictFromElement` (sorted descending by `probability`), and `disposeModel` (safely calls `model.dispose()` if available).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/tmModel.ts src/services/tmModel.test.ts
git commit -m "feat: add Teachable Machine model loader service with validation"
```

---

### Task 3: Local Scan History Storage (`historyStorage.ts`)

**Files:**
- Create: `src/services/historyStorage.ts`
- Test: `src/services/historyStorage.test.ts`

**Interfaces:**
- Consumes: `ScanRecord`, `WasteCategoryId` from `src/types/waste.ts`
- Produces:
  - `MAX_HISTORY_ITEMS = 50`
  - `loadHistory(storage?: Storage): ScanRecord[]`
  - `appendHistory(record: ScanRecord, storage?: Storage): ScanRecord[]`
  - `clearHistory(storage?: Storage): void`
  - `summarizeByCategory(records: ScanRecord[]): Record<WasteCategoryId, number>`

- [ ] **Step 1: Write failing tests in `src/services/historyStorage.test.ts`**

Write tests verifying:
1. `loadHistory` returns `[]` when storage is empty or contains corrupt JSON.
2. `appendHistory` prepends newest record and caps total length at `50`.
3. `clearHistory` empties stored records.
4. `summarizeByCategory` accurately counts occurrences per `WasteCategoryId`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL (`Cannot find module './historyStorage'`)

- [ ] **Step 3: Implement `src/services/historyStorage.ts`**

Implement all 4 exported functions using a `STORAGE_KEY = 'waste-classifier-history-v1'` and injectable `storage` parameter (defaulting to `window.localStorage`) so unit tests run cleanly in Node without DOM mocks.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/historyStorage.ts src/services/historyStorage.test.ts
git commit -m "feat: add safe localStorage scan history service"
```

---

### Task 4: Model Selector & Result Panel Components

**Files:**
- Create: `src/components/ModelSelector.tsx`
- Create: `src/components/ResultPanel.tsx`

**Interfaces:**
- Consumes: `ModelMode`, `PredictionItem`, `WasteGuide` from `src/types/waste.ts`; `resolveWasteGuide` from `src/data/wasteGuides.ts`; `LoadedModel` from `src/services/tmModel.ts`
- Produces:
  - `ModelSelector({ activeMode, loadedModel, loading, error, onLoadUrl, onLoadFiles, onUseDemo })`
  - `ResultPanel({ predictions, isDemo, onSaveResult })`

- [ ] **Step 1: Implement `src/components/ModelSelector.tsx`**

Provide 3 clean mode tabs:
1. **Link Teachable Machine** — input field (persists last valid URL in `localStorage`) + load button + collapsible 3-step export hint.
2. **Tải file model** — multi-file picker accepting `.json,.bin` showing checklist badges for `model.json`, `metadata.json`, `weights.bin`.
3. **Chế độ Demo** — one-click activation so users without a model can test the full workflow immediately.
Display loaded class labels as compact pills and clear error alerts on failure.

- [ ] **Step 2: Implement `src/components/ResultPanel.tsx`**

Display:
- Empty/idle state when `predictions.length === 0`.
- Low-confidence warning banner when top `probability < 0.6` ("Độ tin cậy thấp — thử đưa vật thể gần hơn hoặc tăng ánh sáng").
- Top matched `WasteGuide` card with bin color indicator, Vietnamese category name, disposal instructions, and recycling tip.
- Compact probability bars for all classes + optional "Lưu vào lịch sử" button.

- [ ] **Step 3: Type-check build**

Run: `npx tsc --noEmit`
Expected: Exit code 0 with zero TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/ModelSelector.tsx src/components/ResultPanel.tsx
git commit -m "feat: add ModelSelector and ResultPanel components"
```

---

### Task 5: Camera Scanner & Image Uploader Components

**Files:**
- Create: `src/components/CameraScanner.tsx`
- Create: `src/components/ImageUploader.tsx`

**Interfaces:**
- Consumes: `LoadedModel`, `predictFromElement` from `src/services/tmModel.ts`; `PredictionItem` from `src/types/waste.ts`
- Produces:
  - `CameraScanner({ loadedModel, onPredictions })`
  - `ImageUploader({ loadedModel, onPredictions, onScanComplete })`

- [ ] **Step 1: Implement `src/components/CameraScanner.tsx`**

- Start/stop webcam stream via `navigator.mediaDevices.getUserMedia({ video: { facingMode } })`.
- Support toggling `facingMode` between `'environment'` (back camera) and `'user'` (front camera).
- Throttle predictions to every `250ms` via `requestAnimationFrame` + timestamp guard so UI stays responsive and avoids excessive React re-renders.
- Always stop all media tracks on unmount or mode switch.
- Show clear Vietnamese error state if camera permission is denied or device has no camera.

- [ ] **Step 2: Implement `src/components/ImageUploader.tsx`**

- Support drag-and-drop and click-to-select for `image/*` files.
- Display image preview using `URL.createObjectURL` (revoking previous object URL on change/unmount to avoid memory leaks).
- Automatically run `predictFromElement` once the `<img>` finishes loading and emit predictions + trigger `onScanComplete`.

- [ ] **Step 3: Type-check build**

Run: `npx tsc --noEmit`
Expected: Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/CameraScanner.tsx src/components/ImageUploader.tsx
git commit -m "feat: add CameraScanner and ImageUploader components"
```

---

### Task 6: Scan History, App Assembly, UI Polish & End-to-End Verification

**Files:**
- Create: `src/components/ScanHistory.tsx`
- Modify: `src/App.tsx`, `src/index.css`, `index.html`

**Interfaces:**
- Consumes: all components & services from Tasks 1–5
- Produces: Complete working application at `npm run dev` and production bundle at `dist/`

- [ ] **Step 1: Implement `src/components/ScanHistory.tsx`**

Display compact category counter chips (using `summarizeByCategory`), list of recent scans with timestamp, label, confidence %, and a clear-history button.

- [ ] **Step 2: Assemble `src/App.tsx` and polish styling**

- Wire `ModelSelector`, scan mode switcher (`Camera` / `Tải ảnh`), `ResultPanel`, and `ScanHistory`.
- Properly call `disposeModel` when switching models or unmounting.
- Apply clean, eco-themed visual hierarchy, generous spacing, high-contrast typography, and responsive mobile layout.

- [ ] **Step 3: Run full unit test suite and production build**

Run: `npm test && npm run build`
Expected: All unit tests PASS and `dist/` builds cleanly with zero errors.

- [ ] **Step 4: Verify live app in real browser**

Start dev server (`npm run dev`), inspect rendered page using `agent-browser` (verify Demo Mode, Image Upload flow, Model Selector URL/File tabs, responsive layout, zero console errors).

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: assemble waste classifier app with history and verified build"
```
