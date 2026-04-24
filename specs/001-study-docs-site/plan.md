# Implementation Plan: 스터디 노트 문서 사이트 (Study Notes Documentation Site)

**Branch**: `001-study-docs-site` | **Date**: 2026-04-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-study-docs-site/spec.md`

## Summary

블록체인·AI 등 다양한 주제의 학습 노트를 단일 저자가 작성하고, 문법·사실·스타일의 3축 검증을 모두 통과한 문서만 Cloudflare Pages에 게시하는 정적 문서 사이트를 구축한다. 개념 시각화에는 모션 감소 접근성을 만족하는 웹 표준 애니메이션을 사용한다.

기술 접근: **Astro 5 + MDX 콘텐츠 컬렉션**으로 정적 사이트를 생성하고, 문법 검증은 **textlint** (한국어 + 영어 룰셋), 스타일 검증은 별도 아티팩트인 스타일 가이드를 **YAML 룰셋**으로 표현해 textlint 커스텀 룰로 통합한다. 사실 검증은 MDX frontmatter의 `references` 배열과 본문 내 `<Claim sourceId="...">` 컴포넌트 간 참조 정합성을 빌드 타임에 검증한다. 배포·미리보기 보호·자동 롤백은 Cloudflare Pages + Cloudflare Access의 기본 동작으로 충족한다.

## Technical Context

**Language/Version**: TypeScript 5.4+, Node.js 20 LTS
**Primary Dependencies**: Astro 5, MDX, textlint (+ `textlint-rule-preset-ja-technical-writing` 한국어/영어 변형 룰셋), Vitest, Tailwind CSS 4, Framer Motion (Astro Islands 내 애니메이션 컴포넌트)
**Storage**: Git 리포지토리 내 파일 시스템 (`content/posts/*.mdx`, `content/style-guide/*.yml`, `content/validation-reports/*.json`) — 별도 데이터베이스 없음
**Testing**: Vitest (단위), Playwright (E2E: 게시 흐름·미리보기 보호·모션 감소), textlint 자체가 검증 단계의 통합 테스트 역할
**Target Platform**: Cloudflare Pages (정적 자산 배포) + Cloudflare Access (미리보기 환경 보호); 독자 환경은 모던 브라우저(Chrome/Safari/Firefox 최신 2버전), 모바일 포함
**Project Type**: web (정적 콘텐츠 사이트 + 빌드/검증 CLI)
**Performance Goals**: 애니메이션 포함 페이지 TTI ≤ 3초 (SC-007), 정적 페이지 LCP ≤ 1.5초, 빌드 시간 100문서 기준 ≤ 60초
**Constraints**: Cloudflare Pages 무료 플랜의 빌드 시간(20분)·자산 크기(25MB/파일) 한도 내, 인증/세션 미사용(공개 사이트), 서버 사이드 코드 없음(정적), prefers-reduced-motion 준수
**Scale/Scope**: 단일 저자, 12개월 내 문서 100~300건, 카테고리 5~10개, 동시 독자 수백 명 수준 (Cloudflare CDN이 흡수)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md`는 현재 placeholder 상태로 구체적 게이트(원칙·제약)가 정의되어 있지 않다. 따라서 본 Plan은 다음 일반 원칙을 자체 게이트로 채택하여 적용한다:

- **단순성(YAGNI)**: 정적 사이트로 충분하므로 백엔드/DB 도입 금지 — ✅ 통과
- **검증 가능성**: 모든 FR이 자동 검증 가능한 산출물(빌드 실패/리포트)로 매핑 — ✅ 통과
- **접근성**: WCAG 2.1 AA의 모션 감소 요건을 빌드 타임에 강제 — ✅ 통과 (FR-008)
- **무중단 배포**: Cloudflare Pages 기본 동작으로 직전 성공 빌드 유지 — ✅ 통과 (FR-015)

**위반 사항**: 없음. Complexity Tracking 비움.
**재검토(Phase 1 이후)**: Phase 1 설계 후 동일 원칙으로 재검토 — ✅ 통과 (아래 "Post-Design Re-check" 참고).

## Project Structure

### Documentation (this feature)

```text
specs/001-study-docs-site/
├── plan.md                  # 본 파일 (/speckit-plan 산출물)
├── spec.md                  # 스펙 (이미 존재)
├── research.md              # Phase 0 산출물
├── data-model.md            # Phase 1 산출물
├── quickstart.md            # Phase 1 산출물
├── contracts/               # Phase 1 산출물 (콘텐츠 스키마, CLI 계약)
│   ├── content-schema.md
│   ├── style-guide-schema.md
│   ├── validation-report-schema.md
│   └── cli-commands.md
└── tasks.md                 # /speckit-tasks 단계 산출물 (본 명령은 생성하지 않음)
```

### Source Code (repository root)

```text
content/
├── posts/                   # MDX 학습 노트 (frontmatter: title, category, status, references[])
│   ├── blockchain/
│   └── ai/
├── style-guide/             # 스타일 가이드 룰셋 (YAML, 별도 아티팩트)
│   └── rules.yml
└── validation-reports/      # 빌드 시 생성되는 검증 리포트 (JSON, 커밋됨)
    └── <document-slug>/
        └── <iso-timestamp>.json

src/
├── components/              # 공용 UI (Card, CategoryNav, ConflictingSourcesBox …)
├── components/animations/   # 애니메이션 컴포넌트 (prefers-reduced-motion 처리 내장)
├── content/                 # Astro Content Collections 정의 (zod 스키마)
│   └── config.ts
├── layouts/                 # PostLayout, BaseLayout
├── pages/                   # 라우트 (index.astro, posts/[...slug].astro, categories/[name].astro)
├── lib/                     # 검증·빌드 유틸 (cite-check, status-machine, report-writer)
└── styles/

tools/                       # 빌드/검증 CLI (Node 스크립트)
├── validate.ts              # 통합 검증 진입점 (textlint + style + cite)
├── textlint.config.cjs      # 문법 룰
└── style-rules-compiler.ts  # YAML 스타일 가이드 → textlint 룰

tests/
├── unit/                    # Vitest (lib/*)
├── integration/             # 검증 파이프라인 통합 (의도적 오류 fixture)
└── e2e/                     # Playwright (게시 흐름, 미리보기 인증, reduced-motion)

.github/workflows/
└── ci.yml                   # PR 시 검증 + Preview 배포; main 머지 시 Production 배포

public/                      # 정적 자산 (favicon, og 이미지)
astro.config.mjs
wrangler.toml                # Cloudflare Pages 설정 (Access 정책 참조)
```

**Structure Decision**: 단일 정적 사이트 프로젝트(Astro). 백엔드 없음. 콘텐츠와 코드를 같은 리포지토리에서 관리하여 PR/CI 단일 흐름으로 검증·배포한다. `content/`는 콘텐츠 작성자의 작업 공간, `src/`는 사이트 구조, `tools/`는 검증 CLI로 책임을 분리한다.

## Complexity Tracking

> Constitution Check 위반 없음 — 비움.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (없음) | — | — |

## Phase 0 — Research

`research.md` 참고. 모든 NEEDS CLARIFICATION 해소 완료. 결정 요약:
- SSG: **Astro 5** (대안 VitePress, Docusaurus 검토)
- 콘텐츠 형식: **MDX** (애니메이션 컴포넌트 임베드)
- 문법 검증: **textlint** (한국어 + 영어 룰셋)
- 스타일 가이드 표현: **YAML 룰셋 → textlint 커스텀 룰 컴파일**
- 사실 출처 검증: **frontmatter `references[]` ↔ 본문 `<Claim sourceId>` 정합성 빌드 검증**
- 미리보기 보호: **Cloudflare Access (Email OTP)**
- 자동 롤백: **Cloudflare Pages 기본 동작 (실패 빌드는 배포되지 않음)**
- 가이드 변경 시 재검증: **CI 매트릭스 + 미준수 문서에 `style-stale: true` 마킹 후 사이트 메타에 경고 표시**

## Phase 1 — Design & Contracts

산출물:
- [data-model.md](./data-model.md): Study Document, Category, Style Guide, Validation Report, Animation Asset, Author 엔티티의 필드·관계·상태 전이.
- [contracts/content-schema.md](./contracts/content-schema.md): MDX frontmatter zod 스키마.
- [contracts/style-guide-schema.md](./contracts/style-guide-schema.md): 스타일 가이드 YAML 스키마.
- [contracts/validation-report-schema.md](./contracts/validation-report-schema.md): 검증 리포트 JSON 스키마.
- [contracts/cli-commands.md](./contracts/cli-commands.md): `validate`, `preview`, `publish` CLI 계약.
- [quickstart.md](./quickstart.md): 새 문서 작성 → 검증 → 미리보기 → 게시 5분 가이드.

### Post-Design Re-check (Constitution)
- 단순성: 정적 SSG + 파일 시스템 콘텐츠 유지 — ✅
- 검증 가능성: 모든 FR-001 ~ FR-016이 contracts/CLI/스키마 중 하나로 매핑됨 — ✅
- 접근성: 애니메이션 컴포넌트가 `prefers-reduced-motion`을 컴파일 타임 props로 강제 — ✅
- 무중단 배포: Cloudflare Pages 빌드 실패 시 배포 미적용 정책 채택 — ✅

게이트 모두 통과. Phase 2 (`/speckit-tasks`)로 진행 가능.
