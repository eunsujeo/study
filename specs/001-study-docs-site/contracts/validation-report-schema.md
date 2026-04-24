# Contract: 검증 리포트 JSON 스키마

**Date**: 2026-04-24

`content/validation-reports/<slug>/<iso-timestamp>.json` 파일 형식. FR-014에 따라 영구 보관 + 저자 조회 가능.

---

## TypeScript / zod 스키마

```ts
import { z } from 'zod';

const failureSchema = z.object({
  ruleId: z.string(),
  severity: z.enum(['error', 'warning']),
  location: z.object({
    line: z.number().int().positive(),
    column: z.number().int().positive(),
  }),
  message: z.string(),
  fixSuggestion: z.string().optional(),
});

const axisResultSchema = z.object({
  passed: z.boolean(),
  failures: z.array(failureSchema),
});

const factsResultSchema = z.object({
  passed: z.boolean(),
  unsourcedClaims: z.array(z.object({
    location: z.object({
      line: z.number().int().positive(),
      column: z.number().int().positive(),
    }),
    excerpt: z.string(),
  })),
  conflictingSources: z.array(z.object({
    claimId: z.string(),
    sourceIds: z.array(z.string()).min(2),
  })),
});

export const validationReportSchema = z.object({
  documentSlug: z.string(),
  runAt: z.string().datetime(),
  styleGuideVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  grammar: axisResultSchema,
  style: axisResultSchema,
  facts: factsResultSchema,
  passed: z.boolean(),
}).superRefine((report, ctx) => {
  // passed는 세 축 모두 error 0건일 때만 true
  const grammarOk = report.grammar.failures.every(f => f.severity !== 'error');
  const styleOk = report.style.failures.every(f => f.severity !== 'error');
  const factsOk = report.facts.passed;
  const expected = grammarOk && styleOk && factsOk;
  if (report.passed !== expected) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['passed'],
      message: `passed flag inconsistent with axis results (expected: ${expected})`,
    });
  }
});
```

---

## 예시 리포트

```json
{
  "documentSlug": "blockchain/bitcoin-consensus",
  "runAt": "2026-04-24T11:30:00Z",
  "styleGuideVersion": "1.0.0",
  "grammar": {
    "passed": false,
    "failures": [
      {
        "ruleId": "ko-spacing",
        "severity": "error",
        "location": { "line": 12, "column": 5 },
        "message": "조사 앞에 불필요한 공백이 있습니다.",
        "fixSuggestion": "비트코인 은 → 비트코인은"
      }
    ]
  },
  "style": {
    "passed": true,
    "failures": []
  },
  "facts": {
    "passed": false,
    "unsourcedClaims": [
      {
        "location": { "line": 25, "column": 1 },
        "excerpt": "전 세계 노드 수는 약 5만 개로 알려져 있다."
      }
    ],
    "conflictingSources": []
  },
  "passed": false
}
```

---

## 게시 차단 판정 (FR-005)

`passed === false`인 문서는:
- `status === 'published'`로 변경 시도 시 빌드 실패.
- PR 머지 차단 (CI 필수 체크).
- 부분 섹션 단위 게시는 지원하지 않음 (Clarifications 답변 A).

## 보관 정책 (FR-014)

- 모든 리포트는 Git 커밋되어 영구 보관.
- 사이트에는 노출되지 않음(저자용 도구 한정).
- 저자 도구(`tools/validate.ts --history <slug>`)로 시간순 조회 가능.
