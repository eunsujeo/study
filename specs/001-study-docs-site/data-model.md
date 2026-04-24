# Data Model: 스터디 노트 문서 사이트

**Date**: 2026-04-24 | **Plan**: [plan.md](./plan.md)

본 문서는 spec.md의 Key Entities를 구현 친화적 형태로 구체화한다. 저장소는 별도 DB 없이 **Git 리포지토리 내 파일 시스템**이며, 스키마는 zod로 빌드 타임에 강제한다.

---

## 1. Study Document (스터디 문서)

**저장 위치**: `content/posts/<category>/<slug>.mdx`
**식별자**: `slug` (파일명 기반, kebab-case, 카테고리 내 유일)

### Frontmatter 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `title` | string | ✅ | 문서 제목 |
| `category` | enum (categories.yml 정의) | ✅ | 단일 카테고리 |
| `tags` | string[] | ❌ | 보조 태그 |
| `status` | enum: `draft` \| `validating` \| `validation-failed` \| `published` | ✅ | FR-012 상태 |
| `createdAt` | ISO 8601 datetime | ✅ | 작성 일시 |
| `publishedAt` | ISO 8601 datetime | 조건부 | `status==='published'` 시 필수 |
| `language` | enum: `ko` \| `en` | ✅ | 문법 검증 룰셋 결정에 사용 |
| `references` | Reference[] (아래 정의) | ❌ | 사실 검증 출처 목록 |
| `animations` | AnimationRef[] (아래 정의) | ❌ | 임베드 애니메이션 메타 |
| `styleStaleAt` | ISO 8601 datetime | ❌ | 가이드 변경으로 미준수가 된 시점 (FR-016) |

### Reference 서브 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `id` | string (소문자·숫자·하이픈) | ✅ | 본문 `<Claim sourceIds>`에서 참조 |
| `title` | string | ✅ | 출처 제목 |
| `url` | URL | ✅ | 원본 링크 |
| `accessedAt` | ISO 8601 date | ✅ | 저자 확인 일자 |

### AnimationRef 서브 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `id` | string | ✅ | 본문 `<Animation id>`로 참조 |
| `title` | string | ✅ | 애니메이션 설명 |
| `staticFallback` | string (이미지 경로 또는 텍스트) | ✅ | FR-008 모션 감소 대체 콘텐츠 |

### 검증 규칙 (zod + 빌드 검증)

- `slug`는 카테고리 디렉토리 내 유일.
- `status === 'published'`인 경우 `publishedAt` 필수.
- 본문 모든 `<Claim sourceIds=[...]>`의 ID는 `references[].id`에 존재해야 함.
- 본문 모든 `<Animation id="...">`의 ID는 `animations[].id`에 존재해야 함.
- 출처 없는 사실 주장(자유 텍스트)은 `data-needs-review` 마커로 자동 감지되며, 존재 시 `status` 강제 `validation-failed` (FR-005).

### 상태 전이 (FR-012)

```text
draft ──[검증 실행]──▶ validating ──[성공]──▶ published
                          │
                          └─[실패]──▶ validation-failed ──[수정 후 재검증]──▶ validating
```

- 게시 후 가이드 변경으로 재검증 실패 → `published` 유지 + `styleStaleAt` 마킹 (FR-016, 상태 자체는 변경하지 않음).
- 어느 한 검증 항목이라도 실패 시 전체 게시 차단 (FR-005).

---

## 2. Category (카테고리)

**저장 위치**: `content/categories.yml` (단일 마스터 파일)

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `id` | string (kebab-case) | ✅ | URL slug 및 frontmatter `category` 값 |
| `name` | string | ✅ | 표시명 (예: "블록체인") |
| `description` | string | ✅ | 카테고리 설명 (1~3문장) |
| `order` | number | ❌ | 사이트 네비게이션 정렬 순서 |

**관계**: 1 카테고리 ↔ N 스터디 문서 (frontmatter `category` 외래키).

---

## 3. Style Guide (스타일 가이드)

**저장 위치**: `content/style-guide/rules.yml` (FR-013 단일 소스)

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `version` | semver string | ✅ | 가이드 버전 (변경 시 재검증 트리거) |
| `rules` | StyleRule[] | ✅ | 룰 목록 |

### StyleRule 서브 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `id` | string | ✅ | 고유 룰 식별자 (예: `heading-hierarchy`) |
| `severity` | enum: `error` \| `warning` | ✅ | `error`만 게시 차단 |
| `target` | enum: `heading` \| `term` \| `format` \| `tone` \| `link` | ✅ | 적용 영역 |
| `pattern` | string (정규식 또는 textlint 룰명) | ✅ | 매칭 규칙 |
| `message` | string | ✅ | 위반 시 표시 메시지 |
| `fixSuggestion` | string | ❌ | 자동 수정 제안 |

**컴파일 흐름**: `tools/style-rules-compiler.ts`가 이 YAML을 읽어 textlint 커스텀 룰을 빌드 타임에 생성.

---

## 4. Validation Report (검증 리포트)

**저장 위치**: `content/validation-reports/<slug>/<iso-timestamp>.json`

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `documentSlug` | string | ✅ | 대상 문서 slug |
| `runAt` | ISO 8601 datetime | ✅ | 실행 시각 |
| `styleGuideVersion` | semver | ✅ | 검증에 사용된 가이드 버전 |
| `grammar` | AxisResult | ✅ | 문법 결과 |
| `style` | AxisResult | ✅ | 스타일 결과 |
| `facts` | FactsResult | ✅ | 사실 검증 결과 |
| `passed` | boolean | ✅ | 세 축 모두 error 0건일 때 true |

### AxisResult

| 필드 | 타입 | 설명 |
|------|------|------|
| `passed` | boolean | 해당 축 통과 여부 |
| `failures` | Failure[] | 실패 항목 목록 |

### Failure

| 필드 | 타입 | 설명 |
|------|------|------|
| `ruleId` | string | textlint 룰 ID |
| `severity` | `error` \| `warning` | 게시 차단 여부 |
| `location` | `{line: number, column: number}` | 위치 |
| `message` | string | 사람용 설명 |
| `fixSuggestion` | string? | 수정 제안 |

### FactsResult

| 필드 | 타입 | 설명 |
|------|------|------|
| `passed` | boolean | 검증 통과 여부 |
| `unsourcedClaims` | `{location, excerpt}[]` | 출처 없는 주장 (FR-005 차단 사유) |
| `conflictingSources` | `{claimId, sourceIds[]}[]` | 출처 간 이견 박스로 표기될 항목 (FR-004) |

**수명**: 모든 리포트는 영구 보관(Git 히스토리). 사이트에는 최신 리포트만 노출, 저자 도구에서는 과거 조회 가능 (FR-014).

---

## 5. Animation Asset (애니메이션 자산)

**저장 위치**:
- 컴포넌트 코드: `src/components/animations/<id>.astro` 또는 `.tsx`.
- 정적 fallback 자산: `public/animations/<id>.png` 또는 `.svg`.
- 메타데이터는 문서 frontmatter `animations[]`에 인라인 (1번 항목 참조).

**제약**:
- 컴포넌트는 `respectReducedMotion: boolean` props 필수 (기본 `true`).
- `prefers-reduced-motion: reduce` 환경에서는 자동 정적 fallback 렌더 (FR-008).
- 재생/일시정지/재시작 컨트롤이 노출되어야 함 (FR-007).

---

## 6. Author (저자)

**저장 위치**: `content/author.yml` (단일 항목)

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `name` | string | ✅ | 저자 이름 |
| `email` | string | ✅ | Cloudflare Access OTP 수신 주소 |
| `bio` | string | ❌ | 사이트 푸터 등에 노출 |

**범위**: 현재 단일 저자 가정. 다중 저자 확장 시 배열로 일반화 가능.

---

## 관계도 (요약)

```text
Author (1) ──저작──▶ Study Document (N)
Category (1) ──분류──▶ Study Document (N)
Style Guide (1) ──검증 기준──▶ Validation Report (N)
Study Document (1) ──생성──▶ Validation Report (N, 시간순)
Study Document (1) ──참조──▶ Reference (N, frontmatter 인라인)
Study Document (1) ──임베드──▶ AnimationRef (N, frontmatter 인라인)
AnimationRef (1) ──구현──▶ Animation Asset (1)
```
