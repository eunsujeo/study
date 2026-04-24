---
description: "스터디 노트 문서 사이트 구현 작업 목록"
---

# Tasks: 스터디 노트 문서 사이트 (Study Notes Documentation Site)

**Input**: Design documents from `/specs/001-study-docs-site/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: 본 스펙은 명시적 TDD를 요구하지 않으나, 검증 파이프라인(US2)과 모션 감소(US3)는 행동 자체가 테스트로만 검증 가능하므로 핵심 통합 테스트는 포함합니다.

**Organization**: 사용자 스토리(P1/P2/P3) 단위로 단계를 구성해 각 스토리를 독립적으로 구현·검증·배포할 수 있도록 합니다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일을 다루며 선행 작업에 의존하지 않는 병렬 가능 작업
- **[Story]**: 해당 스토리 단계의 작업 (US1, US2, US3)
- 모든 설명에 정확한 파일 경로를 포함

## Path Conventions

`plan.md`의 "Source Code (repository root)"에 따라 단일 정적 사이트 구조를 사용합니다:
- 콘텐츠: `content/**`
- 사이트 코드: `src/**`
- 빌드/검증 CLI: `tools/**`
- 테스트: `tests/**`
- CI: `.github/workflows/**`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Astro 5 프로젝트 초기화와 공통 디렉토리·도구 설치.

- [X] T001 Initialize npm project at repository root with `package.json` (name: `study-notes-site`, type: `module`, engines.node: `>=20`) using `npm init -y` then editing
- [X] T002 Install Astro 5 and core dependencies: `npm install astro @astrojs/mdx @astrojs/cloudflare @astrojs/check typescript zod` and create `astro.config.mjs` with MDX integration and Cloudflare adapter
- [X] T003 [P] Install dev dependencies: `npm install -D vitest @vitest/ui playwright @playwright/test tsx js-yaml @types/js-yaml @types/node`
- [X] T004 [P] Install Tailwind CSS 4 and configure: `npm install tailwindcss @tailwindcss/vite` and add Tailwind plugin to `astro.config.mjs`, create `src/styles/global.css`
- [X] T005 [P] Configure linting/formatting: install `eslint`, `prettier`, `prettier-plugin-astro`, create `.eslintrc.cjs` and `.prettierrc` at repo root
- [X] T006 Create directory skeleton: `content/posts/`, `content/style-guide/`, `content/validation-reports/`, `src/components/`, `src/components/animations/`, `src/content/`, `src/layouts/`, `src/pages/`, `src/lib/`, `src/styles/`, `tools/`, `tests/unit/`, `tests/integration/`, `tests/e2e/`, `public/animations/`, `.github/workflows/`
- [X] T007 [P] Create `tsconfig.json` extending `astro/tsconfigs/strict` with path aliases for `@/*` → `src/*` and `@content/*` → `content/*`
- [X] T008 [P] Create `.gitignore` (node_modules, dist, .astro, .wrangler, playwright-report, test-results, .env*)
- [X] T009 Add npm scripts to `package.json`: `dev`, `build`, `preview`, `validate`, `style:check`, `publish`, `test`, `test:e2e`

**Checkpoint**: `npm run dev`이 빈 Astro 사이트를 띄울 수 있어야 함

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 사용자 스토리가 의존하는 콘텐츠 스키마·마스터 데이터·기본 레이아웃·CI 골격.

**⚠️ CRITICAL**: 본 단계가 끝나기 전에는 어떤 사용자 스토리 단계도 시작할 수 없음

- [X] T010 Create author master data file `content/author.yml` with `name`, `email`, optional `bio` fields (FR + Cloudflare Access 대상 이메일)
- [X] T011 Create category master file `content/categories.yml` with seed entries for `blockchain` and `ai` (each with `id`, `name`, `description`, `order`) per [data-model.md](./data-model.md) §2
- [X] T012 [P] Create initial style guide file `content/style-guide/rules.yml` with `version: "1.0.0"` and minimal seed rules (heading-hierarchy, external-link-required-https) per [contracts/style-guide-schema.md](./contracts/style-guide-schema.md)
- [X] T013 Implement Astro Content Collections config in `src/content.config.ts` (Astro 6 변경된 위치) defining `posts` collection with glob loader + the full zod schema from [contracts/content-schema.md](./contracts/content-schema.md) (frontmatter, references[], animations[], superRefine for status/publishedAt + unique IDs)
- [X] T014 [P] Implement category enum loader in `src/lib/categories.ts` that reads `content/categories.yml` at build time and exports a typed enum + a `validateCategoryId(id)` helper used by the posts schema
- [X] T015 [P] Implement author loader in `src/lib/author.ts` that reads `content/author.yml` and exports a typed `Author` object
- [X] T016 Create base layout `src/layouts/BaseLayout.astro` with `<head>` (charset, viewport, meta description from props, OpenGraph), header with site title, footer with author name, slot for content
- [X] T017 [P] Create `src/styles/global.css` with plain CSS typography defaults (Tailwind v4 + Astro 6 + rolldown 호환성 이슈로 plain CSS로 대체; 추후 Tailwind 재도입 검토)
- [X] T018 [P] Create stub home page `src/pages/index.astro` extending BaseLayout with placeholder "곧 학습 노트가 게시됩니다" message
- [X] T019 Create CI workflow skeleton `.github/workflows/ci.yml` running on PR/push to main: install deps, run `npm run build` (style:check/validate 단계는 Phase 4 활성화 대기 — 코멘트로 표시)
- [X] T020 Create `wrangler.toml` at repo root configuring Cloudflare Pages project name, build output `dist`, and a Cloudflare Access policy reference for preview deployments (FR-011, FR-015) — 콘솔 정책 설정은 사용자 수동 작업
- [X] T021 [P] Add `public/robots.txt` allowing search indexing (preview 도메인 차단은 Cloudflare Access edge에서 담당)

**Checkpoint**: 빈 Astro 사이트가 빌드되고 CI가 (검증 단계는 빈 통과 상태로) 녹색이 됨

---

## Phase 3: User Story 1 - 스터디 노트 게시 (Priority: P1) 🎯 MVP

**Goal**: 검증을 통과한 스터디 문서가 Cloudflare Pages에 게시되어 공개 URL로 접근 가능하고, 독자가 카테고리 단위로 탐색할 수 있다.

**Independent Test**: 블록체인 또는 AI 카테고리에 시범 문서 한 편(`status: published`)을 추가하고 `npm run build` → Cloudflare Pages 배포 후, (1) `/` 홈에서 해당 문서가 노출, (2) `/posts/<slug>` 직접 URL로 접근, (3) `/categories/blockchain`에서 해당 카테고리만 필터링되는지 확인.

### Implementation for User Story 1

- [X] T022 [P] [US1] Create reusable `src/components/PostCard.astro` rendering title, category badge, published date, excerpt
- [X] T023 [P] [US1] Create `src/components/CategoryNav.astro` reading from `src/lib/categories.ts` and rendering nav links to each `/categories/<id>`
- [X] T024 [US1] Create `src/layouts/PostLayout.astro` (extends BaseLayout) rendering title, category, publishedAt, MDX content slot, and a "스타일 미준수" badge when `frontmatter.styleStaleAt` is present (FR-016 표시)
- [X] T025 [US1] Implement post detail route `src/pages/posts/[...slug].astro` using `getCollection('posts', e => e.data.status === 'published')` and `getStaticPaths`, render via PostLayout (FR-010 영속 URL)
- [X] T026 [US1] Implement category detail route `src/pages/categories/[name].astro` listing all published posts whose `category` matches the route param, sorted by `publishedAt` desc (FR-009)
- [X] T027 [US1] Implement homepage `src/pages/index.astro` (replace stub) showing CategoryNav + most recent published posts (max 10) using PostCard (US1-AS2)
- [X] T028 [P] [US1] Author seed content `content/posts/blockchain/bitcoin-consensus.mdx` (a real published article matching the example in [contracts/content-schema.md](./contracts/content-schema.md)) for end-to-end demo and integration testing
- [X] T029 [US1] Add Cloudflare Pages production deploy step to `.github/workflows/ci.yml` (only on main branch, only if validate+build steps passed) using `cloudflare/pages-action` — 사용자 작업 필요: GitHub repo secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` 설정 + Cloudflare Pages 프로젝트 생성
- [X] T030 [US1] Add Cloudflare Pages preview deploy step to `.github/workflows/ci.yml` for PRs — 사용자 작업 필요: Cloudflare Access 정책에 `content/author.yml`의 email 추가
- [X] T031 [US1] Integration test `tests/integration/publish-flow.test.ts` (Vitest): 3 시나리오(US1-AS1/AS2/AS3) 모두 통과

**Checkpoint**: User Story 1 단독으로 동작 — 검증 시스템 없이도 수동으로 작성한 문서를 게시·탐색 가능 (이 시점이 MVP)

---

## Phase 4: User Story 2 - 문법·사실·스타일 품질 검증 (Priority: P2)

**Goal**: 모든 문서가 게시 전 3축(문법·사실·스타일) 검증을 거치고, 하나라도 실패하면 게시가 차단되며, 저자가 위치·규칙·수정 제안을 받는다.

**Independent Test**: (a) 의도적으로 문법 오류·출처 누락·스타일 위반을 포함한 fixture MDX를 만들어 `npm run validate` 실행 시 각각이 식별되고 exit 1, (b) 모든 오류 수정 후 재검증 시 exit 0, (c) `npm run publish -- <slug>`가 검증 실패 문서에 대해 frontmatter 변경을 거부.

### Implementation for User Story 2

- [ ] T032 [P] [US2] Implement style guide schema validator in `tools/style-guide-validator.ts` exporting `loadStyleGuide(): StyleGuide` that parses `content/style-guide/rules.yml` against the zod schema in [contracts/style-guide-schema.md](./contracts/style-guide-schema.md) (with duplicate-id refinement)
- [ ] T033 [P] [US2] Implement style rule compiler in `tools/style-rules-compiler.ts` that converts each `StyleRule` to a textlint plugin entry and writes `tools/.compiled/style-rules.cjs`
- [ ] T034 [US2] Create textlint configuration at repo root `tools/textlint.config.cjs` registering `textlint-plugin-mdx`, `textlint-rule-write-good`, `textlint-rule-rousseau` (English), `textlint-rule-ko-spacing`, `textlint-rule-prh` (Korean), and importing the compiled style rules from `tools/.compiled/style-rules.cjs`; install required textlint packages (`npm install -D textlint textlint-plugin-mdx textlint-rule-write-good textlint-rule-rousseau textlint-rule-ko-spacing textlint-rule-prh`)
- [ ] T035 [US2] Implement `<Claim>` component in `src/components/Claim.astro` accepting `sourceIds: string[]` prop, rendering content with subtle source-link footnote indicators
- [ ] T036 [P] [US2] Implement `<ConflictingSourcesBox>` component in `src/components/ConflictingSourcesBox.astro` rendering a styled callout listing claim + each source excerpt + link (Spec FR-004 보강)
- [ ] T037 [US2] Implement Claim/Reference cross-reference checker in `src/lib/cite-check.ts` that walks an MDX AST extracting `<Claim sourceIds>` and validates each ID exists in `frontmatter.references[].id`, returning `unsourcedClaims` and `referenceMismatches` arrays
- [ ] T038 [US2] Implement unsourced-claim detector in `src/lib/unsourced-claim-detector.ts` scanning MDX text for `[citation needed]` markers and `<NeedsReview>` components, returning location (line/column) and excerpt
- [ ] T039 [US2] Implement validation report writer in `src/lib/report-writer.ts` exporting `writeReport(slug, report)` that writes `content/validation-reports/<slug>/<isoTimestamp>.json` conforming to [contracts/validation-report-schema.md](./contracts/validation-report-schema.md), including the `passed` consistency superRefine
- [ ] T040 [US2] Implement validation entry point CLI `tools/validate.ts` that:
  1. Loads style guide (T032), categories, and target MDX file(s) (`--staged` uses `git diff --cached --name-only`)
  2. Runs textlint (grammar + style axes)
  3. Runs cite-check (T037) and unsourced-claim-detector (T038) for facts axis
  4. Calls report-writer (T039) for each document
  5. Prints human summary to stdout with colors and exits with code 1 if any document has `error` severity failures or `passed: false`
  6. Supports `--history <slug>` flag listing reports sorted by timestamp desc
- [ ] T041 [US2] Implement `tools/style-check.ts` CLI: validates `content/style-guide/rules.yml` integrity via T032, and with `--diff <ref>` runs validation against all posts and prints affected slugs (FR-016 영향 분석)
- [ ] T042 [US2] Implement `tools/publish.ts` CLI: takes `<slug>`, runs validate for that document, and only on `passed: true` rewrites the MDX frontmatter to `status: published` and `publishedAt: <now ISO>` using a YAML frontmatter editor; prints diff
- [ ] T043 [US2] Wire npm scripts in `package.json`: `validate` → `tsx tools/validate.ts`, `style:check` → `tsx tools/style-check.ts`, `publish` → `tsx tools/publish.ts`
- [ ] T044 [US2] Update `.github/workflows/ci.yml` to (a) run `npm run validate` as a required PR check that blocks merge on failure (FR-005), (b) on PRs that modify `content/style-guide/rules.yml`, run validation matrix across all posts and post a comment listing affected slugs (FR-016)
- [ ] T045 [US2] Add a build-time hook in `astro.config.mjs` (or a Vite plugin in `src/lib/build-time-validator.ts`) that fails the build if any `getCollection('posts')` entry with `status === 'published'` does not have a matching latest report with `passed: true` (FR-005 빌드 게이트)
- [ ] T046 [P] [US2] Integration test `tests/integration/validate-grammar.test.ts` (Vitest): fixture MDX with deliberate Korean spacing error → assert validate exits 1 with the specific rule ID (US2-AS1)
- [ ] T047 [P] [US2] Integration test `tests/integration/validate-facts.test.ts`: fixture MDX containing `[citation needed]` → assert validate reports `unsourcedClaims` and exits 1 (US2-AS2)
- [ ] T048 [P] [US2] Integration test `tests/integration/validate-style.test.ts`: fixture MDX violating heading-hierarchy rule → assert validate reports the rule ID and location (US2-AS3)
- [ ] T049 [US2] Integration test `tests/integration/validate-revalidation.test.ts`: fix the fixtures and assert validate exits 0 + publish CLI succeeds (US2-AS4)

**Checkpoint**: User Story 1 + 2가 함께 동작 — 검증 통과 문서만 게시 가능, 모든 결과가 영속 리포트로 보관됨

---

## Phase 5: User Story 3 - 애니메이션으로 개념 시각화 (Priority: P3)

**Goal**: 저자가 개념 시각화 애니메이션을 문서에 임베드하고, 독자는 재생/일시정지/재시작으로 상호작용하며, 모션 감소 환경에서는 정적 fallback이 노출된다.

**Independent Test**: 애니메이션이 포함된 문서 한 편을 게시한 뒤, (a) 일반 환경에서 페이지 로드 시 애니메이션 자동 재생 + 컨트롤 동작, (b) `prefers-reduced-motion: reduce` 환경에서 정적 이미지로 대체.

### Implementation for User Story 3

- [ ] T050 [P] [US3] Define shared Animation component contract in `src/components/animations/types.ts` (TypeScript interface): `id: string`, `respectReducedMotion?: boolean (default true)`, `staticFallback: string`, controls callbacks
- [ ] T051 [P] [US3] Implement `useReducedMotion` hook in `src/lib/use-reduced-motion.ts` (vanilla TS, returns boolean from `window.matchMedia('(prefers-reduced-motion: reduce)')`, SSR-safe with default true to be conservative)
- [ ] T052 [US3] Implement `<AnimationFrame>` wrapper component in `src/components/animations/AnimationFrame.astro` (or `.tsx`) that:
  1. Reads `respectReducedMotion` (default true)
  2. If reduced motion is preferred, renders `<img src={staticFallback} alt={title}>` only (FR-008)
  3. Otherwise renders the slotted animation content + controls toolbar (재생/일시정지/재시작 버튼) (FR-007)
- [ ] T053 [US3] Install Framer Motion for React islands (only if needed): `npm install framer-motion react react-dom @astrojs/react` and add React integration to `astro.config.mjs`
- [ ] T054 [US3] Implement reference animation `src/components/animations/TxPropagation.tsx` (React island) showing simple SVG/Canvas trace of transaction propagation with play/pause/restart, wrapped in `<AnimationFrame>`
- [ ] T055 [P] [US3] Author static fallback assets `public/animations/tx-propagation.png` and `public/animations/tx-propagation.svg` for reduced-motion users
- [ ] T056 [US3] Implement `<Animation>` MDX component dispatcher in `src/components/Animation.astro` that takes `id` prop, looks up the animation in the document frontmatter (`animations[]`), and dynamically renders the matching component from `src/components/animations/<id>.tsx`
- [ ] T057 [US3] Update build-time validator (T045) to also assert: every `<Animation id>` in MDX has a matching `frontmatter.animations[].id`, and the corresponding component file exists at `src/components/animations/<id>.{tsx,astro}`
- [ ] T058 [US3] Update the seed content (T028) to embed `<Animation id="tx-propagation" />` and add the animation entry to its frontmatter
- [ ] T059 [US3] E2E test `tests/e2e/animation-playback.spec.ts` (Playwright): visit the seed post, assert the animation element renders, simulate clicking play/pause/restart and verify state changes (US3-AS1, US3-AS2)
- [ ] T060 [US3] E2E test `tests/e2e/animation-reduced-motion.spec.ts` (Playwright): launch with `--reduced-motion=reduce`, visit the seed post, assert the static fallback image is shown and no animated SVG/Canvas elements are visible (US3-AS3)

**Checkpoint**: 모든 사용자 스토리가 독립적으로 기능 — MVP가 점진적으로 검증·시각화 기능을 모두 포함

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 모든 스토리 완료 후 운영·접근성·성능·문서화 마무리.

- [ ] T061 [P] Add security headers via `public/_headers` (Cloudflare Pages 형식): `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`
- [ ] T062 [P] Add `public/sitemap.xml` generation via `@astrojs/sitemap` integration excluding non-published and preview routes
- [ ] T063 [P] Performance budget E2E in `tests/e2e/performance.spec.ts` (Playwright + Lighthouse): assert TTI ≤ 3s on the animation page (SC-007) and LCP ≤ 1.5s on a static post page
- [ ] T064 [P] Accessibility E2E in `tests/e2e/a11y.spec.ts` (Playwright + `@axe-core/playwright`): scan home, post, and category pages for WCAG 2.1 AA violations
- [ ] T065 [P] Unit tests for `src/lib/cite-check.ts`, `src/lib/unsourced-claim-detector.ts`, `src/lib/report-writer.ts` in `tests/unit/` covering edge cases (duplicate IDs, missing references, malformed timestamps)
- [ ] T066 Update repo README.md (or create `docs/README.md`) summarizing: how to run dev/build/validate/publish, link to [quickstart.md](./quickstart.md), Cloudflare Pages setup notes, Cloudflare Access policy setup
- [ ] T067 Add a feedback widget stub component `src/components/FeedbackButtons.astro` with 좋아요/도움됨 reaction buttons (no backend yet — emits events for future analytics integration to satisfy SC-004 measurement intent)
- [ ] T068 Run [quickstart.md](./quickstart.md) end-to-end as a manual smoke test using a fresh sample post; record any friction points and fix or open follow-up issues

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 의존 없음 — 즉시 시작 가능
- **Foundational (Phase 2)**: Setup 완료 후 시작 — 모든 사용자 스토리를 차단함
- **User Stories (Phase 3+)**: Foundational 완료 후 시작
  - US1 → US2 → US3 순서가 자연스럽지만, US2/US3는 US1과 독립적으로 병렬 가능 (다른 개발자/세션)
- **Polish (Phase 6)**: 채택한 모든 사용자 스토리 완료 후

### User Story Dependencies

- **US1 (P1)**: Foundational 완료 후 시작 — 단독 게시 흐름 (검증·애니메이션 미포함)
- **US2 (P2)**: Foundational 완료 후 시작 — US1의 PostLayout/styleStaleAt 표시(T024)와 연계되지만 검증 자체는 독립적으로 단위 테스트 가능
- **US3 (P3)**: Foundational 완료 후 시작 — `<Animation>` 디스패처(T056)는 Content Collections 스키마(T013)에 의존하나 다른 스토리와 독립

### Within Each User Story

- 모델/스키마 → 서비스/유틸 → UI/라우트 → 통합 테스트 순
- 같은 파일을 만지는 작업은 순차, 다른 파일은 [P] 병렬 가능
- T044(CI 통합)는 T040~T043(CLI 완성) 이후
- T045(빌드 게이트)는 T039(report-writer) 이후

### Parallel Opportunities

- Phase 1: T003·T004·T005·T007·T008 동시 가능 (T002 이후)
- Phase 2: T012·T014·T015·T017·T018·T021 동시 가능 (T010·T011·T013 이후)
- Phase 3: T022·T023·T028 동시 시작 가능
- Phase 4: T032·T033·T036·T046·T047·T048 동시 가능
- Phase 5: T050·T051·T055 동시 가능
- Phase 6: T061·T062·T063·T064·T065 동시 가능

---

## Parallel Example: User Story 1

```bash
# Foundational 완료 후 동시 착수 가능한 US1 작업:
Task: "T022 [P] [US1] Create reusable PostCard component in src/components/PostCard.astro"
Task: "T023 [P] [US1] Create CategoryNav component in src/components/CategoryNav.astro"
Task: "T028 [P] [US1] Author seed content content/posts/blockchain/bitcoin-consensus.mdx"
```

## Parallel Example: User Story 2

```bash
# Validate CLI 골격 직전에 병렬 가능:
Task: "T032 [P] [US2] Implement style guide schema validator in tools/style-guide-validator.ts"
Task: "T033 [P] [US2] Implement style rule compiler in tools/style-rules-compiler.ts"
Task: "T036 [P] [US2] Implement ConflictingSourcesBox component in src/components/ConflictingSourcesBox.astro"

# Validate CLI 완성 후 병렬 가능한 통합 테스트:
Task: "T046 [P] [US2] Integration test for grammar errors in tests/integration/validate-grammar.test.ts"
Task: "T047 [P] [US2] Integration test for unsourced facts in tests/integration/validate-facts.test.ts"
Task: "T048 [P] [US2] Integration test for style violations in tests/integration/validate-style.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1만)

1. Phase 1 Setup 완료
2. Phase 2 Foundational 완료 (모든 스토리 차단 해제)
3. Phase 3 US1 완료
4. **STOP & VALIDATE**: T031 통합 테스트 통과 + 수동으로 시범 문서 1편 게시
5. Cloudflare Pages에 배포·데모

이 시점에서 사이트는 "검증 없이 수동 작성한 문서 게시" 모드로 운영 가능. 핵심 가치(학습 노트 공개)가 전달됨.

### Incremental Delivery

1. Setup + Foundational → 기반 준비 완료
2. + US1 → 게시 가능 (MVP, 데모/배포)
3. + US2 → 품질 자동화 (PR 게이트, 영속 리포트, 가이드 영향 분석)
4. + US3 → 시각화 차별화 (애니메이션, 모션 감소 fallback)
5. + Polish → 보안/접근성/성능/문서

각 단계는 이전 스토리를 깨뜨리지 않고 가치를 누적함.

### Parallel Team Strategy

복수 개발자 시:
1. Setup + Foundational은 함께 완료
2. Foundational 완료 후:
   - 개발자 A: US1 (라우팅·레이아웃·게시 흐름)
   - 개발자 B: US2 (검증 도구·CLI·CI 게이트)
   - 개발자 C: US3 (애니메이션 컴포넌트·접근성)
3. Polish는 통합 후 함께

---

## Notes

- [P] 작업은 서로 다른 파일을 만지며 의존이 없음
- [Story] 라벨은 작업이 어떤 사용자 스토리에 귀속되는지 추적용
- 각 사용자 스토리는 독립적으로 완료·검증 가능해야 함
- 통합 테스트는 fixture를 먼저 만들고 실패를 확인한 뒤 구현 (Red → Green)
- 작업 단위 또는 논리적 묶음마다 커밋 권장 (확장 훅 `speckit-git-commit` 활용 가능)
- 어느 체크포인트에서든 멈추고 해당 스토리를 단독 검증 가능

---

## Task Count Summary

- Phase 1 (Setup): 9 tasks
- Phase 2 (Foundational): 12 tasks
- Phase 3 (US1 - MVP): 10 tasks
- Phase 4 (US2): 18 tasks
- Phase 5 (US3): 11 tasks
- Phase 6 (Polish): 8 tasks
- **Total: 68 tasks**

병렬 가능 작업: 31개 (`[P]` 마커)

**MVP scope**: T001~T031 (Phase 1 + 2 + 3) — 총 31 tasks로 게시 가능한 사이트 완성
