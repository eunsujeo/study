import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = process.cwd();
const distDir = join(repoRoot, 'dist');
const seedSlug = 'blockchain/bitcoin-consensus';
const seedTitle = '비트코인 합의 알고리즘 개요';

describe('US1: publish flow', () => {
  beforeAll(() => {
    execSync('npx astro build', { cwd: repoRoot, stdio: 'inherit' });
  }, 120_000);

  it('US1-AS1: published post is rendered at its permanent URL', () => {
    const postPath = join(distDir, 'posts', seedSlug, 'index.html');
    expect(existsSync(postPath)).toBe(true);
    const html = readFileSync(postPath, 'utf8');
    expect(html).toContain(seedTitle);
  });

  it('US1-AS2: published post appears on the home page', () => {
    const homePath = join(distDir, 'index.html');
    expect(existsSync(homePath)).toBe(true);
    const html = readFileSync(homePath, 'utf8');
    expect(html).toContain(seedTitle);
    expect(html).toContain('/posts/' + seedSlug);
  });

  it('US1-AS3: post is filtered into its category page', () => {
    const categoryPath = join(distDir, 'categories', 'blockchain', 'index.html');
    expect(existsSync(categoryPath)).toBe(true);
    const html = readFileSync(categoryPath, 'utf8');
    expect(html).toContain(seedTitle);

    const aiPath = join(distDir, 'categories', 'ai', 'index.html');
    const aiHtml = readFileSync(aiPath, 'utf8');
    expect(aiHtml).not.toContain(seedTitle);
    expect(aiHtml).toContain('이 카테고리에 게시된 문서가 아직 없습니다');
  });
});
