# Contract: CLI 명령

**Date**: 2026-04-24

저자가 사용하는 작업 명령. 모두 `npm run <name>` 또는 `pnpm <name>` 형태로 노출되며, 내부적으로 `tools/` 스크립트를 실행한다.

---

## `validate`

**용도**: 문법·스타일·사실 3축 검증을 실행하고 JSON 리포트를 생성한다 (FR-002, FR-003, FR-005, FR-014).

**호출**:
```bash
npm run validate                       # 전체 문서
npm run validate -- <slug>             # 특정 문서
npm run validate -- --history <slug>   # 과거 리포트 조회
npm run validate -- --staged           # git staged 변경분만
```

**입력**:
- `content/posts/**/*.mdx` (대상 문서)
- `content/style-guide/rules.yml` (스타일 룰)
- `content/categories.yml` (카테고리 enum)

**출력**:
- `content/validation-reports/<slug>/<iso-timestamp>.json`
- stdout: 사람용 요약 (실패 시 색상 강조)
- exit code: 0 (모든 대상 passed) | 1 (하나라도 실패)

**계약**:
- 출력 JSON은 [validation-report-schema.md](./validation-report-schema.md)와 일치해야 함.
- 출처 없는 사실 주장 발견 시 무조건 exit 1 (FR-005).
- 어느 한 축이라도 `error` severity 실패 시 exit 1 (FR-005).
- `warning` severity는 리포트에는 기록하되 exit code에 영향 없음.

---

## `preview`

**용도**: 로컬 미리보기 서버 실행 (저자만 사용).

**호출**:
```bash
npm run preview              # 로컬 dev server (http://localhost:4321)
npm run preview -- --draft   # status === 'draft' 문서도 포함
```

**계약**:
- 기본은 `status === 'published'` 문서만 빌드.
- `--draft` 플래그 시 모든 상태의 문서 포함.
- 원격 PR 미리보기는 Cloudflare Pages Preview Deployment + Cloudflare Access OTP로 자동 생성 (FR-011).

---

## `publish`

**용도**: 문서 상태 전이 도우미. 검증 통과한 문서의 `status`를 `published`로 변경하고 `publishedAt` 자동 채움.

**호출**:
```bash
npm run publish -- <slug>
```

**계약**:
- 사전에 `validate <slug>` 실행 → `passed === true` 확인 (FR-005).
- 통과하지 않으면 exit 1, frontmatter 변경하지 않음.
- 통과 시 frontmatter `status: published`, `publishedAt: <현재 ISO>`로 갱신하고 stdout에 변경 diff 출력.
- 실제 Cloudflare Pages 배포는 git push → GitHub Actions → Wrangler가 수행 (이 명령은 콘텐츠 메타만 변경).

---

## `style:check`

**용도**: 스타일 가이드 자체의 무결성 검사 + 변경 시 영향받는 문서 미리 식별 (FR-013, FR-016).

**호출**:
```bash
npm run style:check                    # rules.yml zod 스키마 검사
npm run style:check -- --diff <ref>    # 이전 ref 대비 변경 시 재검증 영향 문서 목록
```

**계약**:
- `rules.yml`이 [style-guide-schema.md](./style-guide-schema.md)와 일치하지 않으면 exit 1.
- `--diff` 사용 시 영향받는 문서 slug 목록을 stdout에 출력 (CI에서 PR 코멘트 생성에 사용).

---

## CI 통합

GitHub Actions `.github/workflows/ci.yml`은 PR마다 다음을 실행:

1. `npm run style:check` (가이드 무결성)
2. `npm run validate` (모든 문서)
3. `npm run build` (Astro 빌드, 빌드 실패도 게시 차단)
4. Cloudflare Pages Preview 배포 자동 트리거 (성공 시만, FR-015)

`main` 브랜치 머지 시 위 단계 + Production 배포. 어느 단계든 실패하면 직전 성공 빌드 유지 (FR-015).
