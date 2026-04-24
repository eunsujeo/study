# Contract: 콘텐츠 스키마 (MDX Frontmatter)

**Date**: 2026-04-24

본 문서는 `content/posts/**/*.mdx` 파일의 frontmatter 스키마를 zod 형식으로 정의한다. `src/content/config.ts`에서 import하여 Astro Content Collections가 빌드 타임에 강제한다.

---

## TypeScript / zod 스키마

```ts
import { z, defineCollection } from 'astro:content';

const referenceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'lowercase, digits, hyphen only'),
  title: z.string().min(1),
  url: z.string().url(),
  accessedAt: z.string().date(), // YYYY-MM-DD
});

const animationRefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  staticFallback: z.string().min(1), // image path or text
});

export const postsCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string().min(1).max(200),
    category: z.string(), // validated against categories.yml at build time
    tags: z.array(z.string()).optional().default([]),
    status: z.enum(['draft', 'validating', 'validation-failed', 'published']),
    createdAt: z.string().datetime(),
    publishedAt: z.string().datetime().optional(),
    language: z.enum(['ko', 'en']),
    references: z.array(referenceSchema).optional().default([]),
    animations: z.array(animationRefSchema).optional().default([]),
    styleStaleAt: z.string().datetime().optional(),
  }).superRefine((data, ctx) => {
    if (data.status === 'published' && !data.publishedAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['publishedAt'],
        message: 'publishedAt is required when status is "published"',
      });
    }
    const refIds = new Set(data.references.map(r => r.id));
    if (refIds.size !== data.references.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['references'],
        message: 'reference ids must be unique within a document',
      });
    }
    const animIds = new Set(data.animations.map(a => a.id));
    if (animIds.size !== data.animations.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['animations'],
        message: 'animation ids must be unique within a document',
      });
    }
  }),
});
```

---

## 본문 (MDX) 컴포넌트 계약

### `<Claim>`
사실 주장을 출처와 연결한다.

```mdx
<Claim sourceIds={["nakamoto-2008"]}>
비트코인 백서는 2008년에 발표되었다.
</Claim>
```

**검증 규칙**:
- `sourceIds`의 모든 ID는 frontmatter `references[].id`에 존재해야 함.
- 누락 시 빌드 실패 (FR-005).

### `<ConflictingSourcesBox>`
출처 간 이견을 명시한다 (FR-004 보강 조항).

```mdx
<ConflictingSourcesBox
  claim="블록 생성 평균 시간"
  sources={[
    { id: "src-a", excerpt: "약 10분 (Bitcoin Wiki)" },
    { id: "src-b", excerpt: "9분 30초 (블록체인 통계 사이트, 2024)" }
  ]}
/>
```

**검증 규칙**: `sources[].id`는 frontmatter에 존재해야 함.

### `<Animation>`
임베드 애니메이션.

```mdx
<Animation id="tx-propagation" />
```

**검증 규칙**: `id`는 frontmatter `animations[].id`에 존재해야 함. 컴포넌트는 `respectReducedMotion={true}`가 기본.

---

## 자유 텍스트 사실 주장 감지

본문에 다음 마커 중 하나가 포함되면 빌드가 실패한다 (저자가 명시적 출처 부착을 강제):

- `[citation needed]`
- `<NeedsReview>...</NeedsReview>` 컴포넌트

이는 `tools/validate.ts`의 `unsourcedClaims` 검사로 감지된다 (FR-005).

---

## 예시 문서

```mdx
---
title: "비트코인 합의 알고리즘 개요"
category: blockchain
tags: [pow, consensus]
status: draft
language: ko
createdAt: "2026-04-24T09:00:00+09:00"
references:
  - id: nakamoto-2008
    title: "Bitcoin: A Peer-to-Peer Electronic Cash System"
    url: "https://bitcoin.org/bitcoin.pdf"
    accessedAt: "2026-04-20"
animations:
  - id: tx-propagation
    title: "트랜잭션 전파 시각화"
    staticFallback: "/animations/tx-propagation.png"
---

import { Claim, Animation } from '../../components';

## 작업 증명

<Claim sourceIds={["nakamoto-2008"]}>
비트코인은 SHA-256 기반 작업 증명을 사용한다.
</Claim>

<Animation id="tx-propagation" />
```
