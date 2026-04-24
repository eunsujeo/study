# Phase 0 Research: 스터디 노트 문서 사이트

**Date**: 2026-04-24 | **Plan**: [plan.md](./plan.md)

본 문서는 Plan의 Technical Context에서 식별된 결정 지점을 해소한다. 각 항목은 Decision / Rationale / Alternatives 형식이다.

---

## R-001. 정적 사이트 생성기(SSG) 선택

**Decision**: **Astro 5**.

**Rationale**:
- Cloudflare Pages가 공식 어댑터를 제공한다 (`@astrojs/cloudflare`).
- Content Collections + zod 스키마가 frontmatter 구조 강제(FR-002, FR-004, FR-012)에 직접 매핑된다.
- Islands Architecture로 애니메이션 컴포넌트만 부분 hydration → SC-007(TTI ≤ 3s) 달성 용이.
- MDX 1급 지원 → 본문에 `<Animation>`, `<Claim>`, `<ConflictingSourcesBox>` 컴포넌트 임베드 가능.
- 프레임워크 종속이 약함(React/Vue/Svelte 임의 선택).

**Alternatives considered**:
- **VitePress**: 문서 사이트에 특화되어 있으나 커스텀 컴포넌트(애니메이션, 사실 박스) 임베드 자유도가 Astro보다 낮고 카테고리 라우팅 커스터마이즈가 번거로움.
- **Docusaurus**: 문서 + 블로그 듀얼 구조라 학습 노트 단일 콘텐츠 모델에 비해 무거움. React 종속.
- **Next.js (정적 export)**: 풀 React 앱이 필요 없는 콘텐츠 사이트에는 과함. 빌드 시간 길어짐.

---

## R-002. 콘텐츠 저작 형식

**Decision**: **MDX** (`.mdx`), Astro Content Collections로 관리.

**Rationale**:
- 마크다운 가정사항 충족 + 본문 내 React/Astro 컴포넌트 임베드(애니메이션, 사실 출처 박스).
- frontmatter로 검증 메타데이터(상태, 카테고리, references) 표현 가능.
- textlint가 MDX 플러그인 지원.

**Alternatives considered**:
- **순수 Markdown(.md)**: 컴포넌트 임베드 시 별도 shortcode 시스템 필요 → 복잡도 증가.
- **AsciiDoc / reStructuredText**: 한국어 학습 노트 생태계 도구 빈약, textlint 호환성 낮음.

---

## R-003. 문법 검증 도구 (한국어 + 영어)

**Decision**: **textlint** + 룰 조합:
- 영어: `textlint-rule-write-good`, `textlint-rule-rousseau`
- 한국어: `textlint-rule-preset-ja-technical-writing`을 기반 골격으로 채택하되 한국어 토크나이저 룰(`textlint-rule-ko-spacing`, `textlint-rule-ko-spell-check` 또는 `textlint-rule-prh`) 추가
- MDX 처리: `textlint-plugin-mdx`

**Rationale**:
- Node 생태계 단일 CLI로 두 언어 통합 → CI/로컬 동일 결과(FR-003).
- 룰 단위 on/off로 점진 도입 가능.
- 출력 포맷이 위치(라인·컬럼)·규칙명·메시지·수정제안을 모두 포함 → FR-003·FR-014에 그대로 매핑.

**Alternatives considered**:
- **LanguageTool (자가 호스팅)**: 정확도는 우수하나 JVM 데몬 + 메모리 요구가 정적 사이트 워크플로우에 과함.
- **Vale 단독**: 영어 스타일 검사에는 강하지만 한국어 문법 룰셋이 빈약.
- **GPT API 호출**: 결정성·재현성 부족, 비용·속도 문제로 빌드 게이트 부적합.

---

## R-004. 스타일 가이드 표현 및 검증

**Decision**: **YAML 룰셋(별도 아티팩트, `content/style-guide/rules.yml`) → 컴파일러로 textlint 커스텀 룰 생성**.

**Rationale**:
- FR-013(스타일 가이드는 별도 아티팩트, 단일 소스)을 자연스럽게 충족.
- YAML은 비개발자도 가독·편집 가능.
- 컴파일러가 동일한 textlint 파이프라인에 룰을 주입 → FR-002·FR-005에서 게시 차단을 단일 도구로 통일.
- FR-016(가이드 변경 시 자동 재검증)은 가이드 파일 변경 시 CI에서 모든 문서를 재실행하면 자동 충족.

**Alternatives considered**:
- **Vale**: 스타일 검사 전용 도구. 별도 파이프라인 도입은 도구 이중화. 추후 영어 비중이 커지면 보조 도구로 추가 가능.
- **Markdownlint**: 서식 규칙만 가능, 용어/톤 규칙 부족.

---

## R-005. 사실 출처 검증 + 충돌 표기

**Decision**: 빌드 타임 정합성 검사 + 본문 컴포넌트.
- frontmatter `references: [{id, title, url, accessedAt}]` 배열 정의.
- 본문 주장에 `<Claim sourceIds={["s1","s2"]}>...</Claim>` 컴포넌트 부착.
- 빌드 타임 검증: `Claim`의 모든 `sourceId`가 frontmatter에 존재하는지, 출처 없는 주장은 `status: "needs-review"`로 표시되어 게시 차단.
- 충돌 표기: `<ConflictingSourcesBox claim="..." sources={[...]}/>` 컴포넌트로 양쪽 출처 모두 렌더(spec FR-004 신규 조항).

**Rationale**:
- 자동 팩트체킹은 범위 밖(Assumptions). 저자 주도 증빙을 구조적으로 강제하는 것이 현실적.
- 검증 리포트 생성기가 Claim ↔ Reference 매핑을 그대로 JSON으로 직렬화 → FR-014와 단일 데이터 흐름.

**Alternatives considered**:
- **본문 자유 인용 + 별도 리뷰**: 누락·오인용 위험, FR-005 게시 차단 자동화 불가.
- **외부 인용 관리 도구(Zotero 등)**: 단일 저자 학습 노트에 과한 도구.

---

## R-006. 애니메이션 구현 + 모션 감소 접근성

**Decision**: **CSS-first + Framer Motion(필요 시)**, 모든 애니메이션 컴포넌트는 `respectReducedMotion` props로 `prefers-reduced-motion: reduce` 환경에서 자동 정적 fallback 렌더.

**Rationale**:
- SVG/Canvas/CSS 우선 → 번들 크기 최소(SC-007).
- Framer Motion은 React Island에 한정 사용. `useReducedMotion()` 훅으로 자동 fallback.
- 컴포넌트 props로 정적 대체 콘텐츠(Static fallback)를 강제 → FR-008 컴파일 타임 강제.

**Alternatives considered**:
- **Lottie**: 파일 크기·런타임 비용. 학습 다이어그램은 SVG가 더 적합.
- **GIF/MP4**: 제어(재생/일시정지/재시작) UI 직접 구현 부담, 접근성 라벨 미흡.

---

## R-007. 미리보기 비공개 보호 (FR-011)

**Decision**: **Cloudflare Pages Preview Deployments + Cloudflare Access (Email OTP 정책)**.

**Rationale**:
- 별도 인증 시스템 구축 없이 저자 본인의 이메일에만 접근 허용.
- PR 단위로 자동 미리보기 URL 생성 → 워크플로우 단순.
- robots.txt에서 `*.pages.dev` 제외 + Access가 검색 봇 차단 → 공개 검색 노출 방지.
- spec Clarification 답변(B)과 일치.

**Alternatives considered**:
- **랜덤 해시 URL만**: 명시적 인증 없음 → 답변(B)과 불일치.
- **HTTP Basic Auth**: 자격증명 공유·로테이션 부담.

---

## R-008. 자동 롤백 / 무중단 배포 (FR-015)

**Decision**: **Cloudflare Pages 기본 동작 활용 + CI에서 `validate` 게이트 실패 시 빌드 중단**.

**Rationale**:
- Pages는 빌드 실패 시 배포를 적용하지 않고 직전 성공 배포를 유지(공식 동작) → 추가 인프라 불필요.
- CI에서 Production 브랜치(`main`) 머지 전에 `validate` 단계가 통과되어야만 빌드가 실행되도록 GitHub Actions 워크플로우 구성.

**Alternatives considered**:
- **외부 Edge 가용성 모니터 + 수동 롤백**: 단일 저자 운영에 과함.
- **Blue/Green 별도 환경**: Cloudflare Pages 모델과 중복.

---

## R-009. 카테고리 분류 (FR-009)

**Decision**: frontmatter `category: string`(단일) + `tags: string[]`(보조). 카테고리 정의 자체는 `content/categories.yml`에 마스터 목록을 두고 zod 스키마가 enum으로 강제.

**Rationale**:
- 분류 일관성 보장(오타·표기 흔들림 방지) → SC-003(30초 내 탐색).
- 마스터 목록을 별도 파일로 분리해 카테고리 추가 변경 추적 용이.

**Alternatives considered**:
- **자유 태그만**: 분류 흔들림으로 탐색성 저하.
- **계층형 카테고리**: 단일 저자 100~300건 규모에 과한 구조.

---

## R-010. 검증 리포트 보관 (FR-014)

**Decision**: **JSON 파일을 리포지토리에 커밋** (`content/validation-reports/<slug>/<iso-timestamp>.json`).

**Rationale**:
- 별도 DB 도입 없이 Git 히스토리가 자연스러운 감사 로그.
- 빌드 결정성 확보(같은 입력 → 같은 리포트).
- 저자가 PR 화면에서 리포트 변경 즉시 검토 가능.

**Alternatives considered**:
- **외부 스토리지(S3/R2)**: 단일 저자 규모에 운영 부담.
- **빌드 산출물 아티팩트만**: 과거 조회 어려움(FR-014 위반).

---

## R-011. 가이드 변경 시 재검증 정책 (FR-016)

**Decision**: 가이드 파일 변경 PR이 들어오면 CI 매트릭스가 모든 문서에 대해 재검증을 실행. 미통과 문서는:
1. 게시 상태 유지 (FR-016 의도).
2. 해당 문서의 frontmatter에 `styleStaleAt: <iso-timestamp>` 자동 추가 PR 코멘트 + 사이트에 "스타일 미준수" 배지 노출.
3. 다음 편집 시 검증 통과 강제 (FR-016).

**Rationale**:
- 단일 저자가 백로그를 가시화하면서 즉시 비공개 처리되지 않도록 균형.
- SC-006의 새/재편집 게시 100% 통과 요건 충족.

**Alternatives considered**:
- **즉시 자동 비공개 처리(옵션 A)**: spec Clarification 답변(B)과 불일치.
- **수동 트리거(옵션 C)**: 가이드 변경 인지 누락 위험.

---

## 결론

모든 NEEDS CLARIFICATION 해소. Phase 1 설계로 진행 가능.
