import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// 순수 정적 사이트 — Cloudflare Pages는 dist/를 직접 서비스하므로 어댑터 불필요.
// SSR/엣지 함수가 필요해지면 @astrojs/cloudflare 어댑터를 추가하세요.
export default defineConfig({
  output: 'static',
  integrations: [mdx()],
});
