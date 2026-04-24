# Quickstart: 새 스터디 문서 작성 → 게시

**Date**: 2026-04-24

저자가 새 학습 노트 한 편을 작성하고 공개 사이트에 게시하기까지의 표준 흐름. 1영업일 이내 완료를 목표로 한다 (SC-005).

---

## 0. 사전 준비 (최초 1회)

```bash
git clone <repo-url>
cd <repo>
nvm use 20
npm install
```

`content/author.yml`에 본인 이메일을 등록하고 Cloudflare Access 정책에 해당 이메일을 추가한다 (미리보기 OTP 발송 대상).

---

## 1. 새 문서 생성

카테고리 디렉토리 아래에 MDX 파일을 만든다. 파일명은 kebab-case slug.

```bash
mkdir -p content/posts/blockchain
touch content/posts/blockchain/bitcoin-consensus.mdx
```

frontmatter 최소 골격:

```mdx
---
title: "비트코인 합의 알고리즘"
category: blockchain      # categories.yml에 정의된 ID
status: draft
language: ko
createdAt: "2026-04-24T09:00:00+09:00"
references: []
animations: []
---

# 비트코인 합의 알고리즘

(본문...)
```

상세 frontmatter 규격은 [contracts/content-schema.md](./contracts/content-schema.md) 참조.

---

## 2. 본문 작성 (사실 출처 부착)

모든 비자명한 사실 주장은 `<Claim>` 컴포넌트로 감싸고 frontmatter `references`에 출처를 등록한다.

```mdx
---
references:
  - id: nakamoto-2008
    title: "Bitcoin: A Peer-to-Peer Electronic Cash System"
    url: "https://bitcoin.org/bitcoin.pdf"
    accessedAt: "2026-04-20"
---

import { Claim } from '../../components';

<Claim sourceIds={["nakamoto-2008"]}>
비트코인은 SHA-256 작업 증명 기반의 분산 합의를 사용한다.
</Claim>
```

출처를 부착하지 않은 자유 텍스트 사실 주장은 `[citation needed]` 마커를 자동으로 감지하여 빌드 실패시키므로, 학습 중 임시로 미증빙 문장을 넣은 경우 해당 마커를 본문에 함께 적어두면 누락을 방지할 수 있다.

---

## 3. 애니메이션 추가 (선택)

개념 시각화가 도움이 되는 경우:

1. `src/components/animations/<id>.tsx` 또는 `.astro`로 컴포넌트 작성. `respectReducedMotion` props를 받아 정적 fallback 분기.
2. `public/animations/<id>.png`(또는 `.svg`)로 정적 fallback 자산 배치.
3. frontmatter에 등록:
   ```yaml
   animations:
     - id: tx-propagation
       title: "트랜잭션 전파 시각화"
       staticFallback: "/animations/tx-propagation.png"
   ```
4. 본문에 임베드:
   ```mdx
   <Animation id="tx-propagation" />
   ```

`prefers-reduced-motion: reduce` 환경에서는 자동으로 `staticFallback`이 렌더된다 (FR-008).

---

## 4. 검증 실행

```bash
npm run validate -- bitcoin-consensus
```

실패 시 stdout에 위치·룰·수정 제안이 표시되며 `content/validation-reports/<slug>/<timestamp>.json`이 생성된다.

문제를 수정한 뒤 재실행 → `passed: true` 확인.

---

## 5. 로컬 미리보기

```bash
npm run preview -- --draft
```

브라우저에서 `http://localhost:4321/posts/blockchain/bitcoin-consensus`로 접속해 렌더, 애니메이션, 모션 감소 동작(시스템 설정에서 "모션 줄이기" 토글)을 확인.

---

## 6. PR 생성 → 미리보기 URL 검토

```bash
git checkout -b post/bitcoin-consensus
git add content/posts/blockchain/bitcoin-consensus.mdx content/validation-reports/
git commit -m "post: 비트코인 합의 알고리즘 초안"
git push -u origin post/bitcoin-consensus
```

PR 생성 시 GitHub Actions가:
1. `style:check`, `validate`, `build` 실행.
2. 통과 시 Cloudflare Pages Preview 배포 자동 생성.
3. 미리보기 URL은 Cloudflare Access OTP 인증 통과 후 접근 가능 (FR-011).

---

## 7. 게시

검증·빌드가 모두 녹색이면 `status`를 변경한다.

```bash
npm run publish -- bitcoin-consensus
git add content/posts/blockchain/bitcoin-consensus.mdx
git commit -m "publish: 비트코인 합의 알고리즘"
git push
```

PR을 머지하면 `main` 브랜치 워크플로우가 Production 배포를 수행한다. 빌드 실패 시 Cloudflare Pages는 직전 성공 배포를 유지한다 (FR-015).

---

## 트러블슈팅

| 증상 | 원인 / 해결 |
|------|-------------|
| `validate` 실패: "reference id not found" | 본문 `<Claim sourceIds>` ID가 frontmatter `references`에 없음. ID 추가 또는 오타 수정. |
| `validate` 실패: "unsourced claim" | 본문에 `[citation needed]`가 남아있거나 출처 없는 사실 주장이 감지됨. `<Claim>`으로 감싸고 출처 등록. |
| 미리보기 URL 진입 시 OTP 미수신 | `content/author.yml`의 이메일이 Cloudflare Access 정책 화이트리스트에 있는지 확인. |
| 사이트에 "스타일 미준수" 배지 노출 | 가이드 변경(`rules.yml`)으로 재검증 실패. 다음 편집 시 통과 필수 (FR-016). |
| Production 배포 후 사이트 변경 없음 | Cloudflare Pages 빌드가 실패해 직전 성공 배포가 유지되는 상태. Actions 로그 확인. |

---

## 검증되는 Acceptance Scenarios

이 흐름은 다음 시나리오를 자동으로 통과시킨다:
- US1-AS1, US1-AS2, US1-AS3 (게시·홈 노출·카테고리 필터링)
- US2-AS1~4 (3축 검증·재검증)
- US3-AS1~3 (애니메이션·제어·모션 감소)
