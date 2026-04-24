# Contract: 스타일 가이드 YAML 스키마

**Date**: 2026-04-24

`content/style-guide/rules.yml`의 형식 정의. FR-013에 따라 시스템 외부 아티팩트로 유지되며, 빌드 시 textlint 룰로 컴파일된다.

---

## YAML 스키마

```yaml
version: "1.0.0"   # semver, 변경 시 모든 문서 자동 재검증 (FR-016)
rules:
  - id: heading-hierarchy
    severity: error           # error | warning
    target: heading            # heading | term | format | tone | link
    pattern: "no-skip-h2-to-h4"
    message: "h2 다음에는 h3가 와야 합니다 (h4로 건너뛰지 마세요)."
    fixSuggestion: "## 다음 섹션은 ###로 작성하세요."

  - id: terminology-blockchain
    severity: error
    target: term
    pattern: "blockchain|블록체인"   # 통일된 표기 강제
    message: "이 프로젝트의 표준 용어는 '블록체인'(한국어), 'blockchain'(영어)입니다."
    fixSuggestion: "BlockChain → blockchain, 블럭체인 → 블록체인"

  - id: external-link-required-https
    severity: error
    target: link
    pattern: "^http://"
    message: "외부 링크는 HTTPS여야 합니다."
```

---

## zod 검증 (rules.yml 자체의 무결성)

```ts
import { z } from 'zod';

const styleRuleSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  severity: z.enum(['error', 'warning']),
  target: z.enum(['heading', 'term', 'format', 'tone', 'link']),
  pattern: z.string().min(1),
  message: z.string().min(1),
  fixSuggestion: z.string().optional(),
});

export const styleGuideSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'semver required'),
  rules: z.array(styleRuleSchema).superRefine((rules, ctx) => {
    const ids = new Set();
    rules.forEach((r, idx) => {
      if (ids.has(r.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [idx, 'id'],
          message: `duplicate rule id: ${r.id}`,
        });
      }
      ids.add(r.id);
    });
  }),
});
```

---

## 컴파일 흐름 (`tools/style-rules-compiler.ts`)

1. `rules.yml` 파싱 → `styleGuideSchema`로 검증.
2. 각 룰을 textlint 플러그인 형식으로 변환.
3. 빌드된 룰셋을 `tools/.compiled/style-rules.cjs`로 출력.
4. `textlint.config.cjs`에서 컴파일된 룰셋을 import.

---

## 가이드 변경 시 동작 (FR-016)

- `rules.yml`이 변경된 PR이 들어오면 CI가:
  1. 모든 `content/posts/**/*.mdx`에 대해 `validate` 재실행.
  2. 새로 실패한 문서를 수집해 PR 코멘트로 목록 게시.
  3. 머지 시 해당 문서의 frontmatter에 `styleStaleAt: <ISO>` 자동 추가 PR 생성.
- 사이트 빌드는 `styleStaleAt`이 있는 문서에 "스타일 미준수" 배지를 노출.
- 다음 편집 시 검증 통과해야 게시 가능.
