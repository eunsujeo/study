import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { z } from 'zod';

const categoriesPath = join(process.cwd(), 'content', 'categories.yml');

const categorySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().optional(),
});

export type Category = z.infer<typeof categorySchema>;

const raw = yaml.load(readFileSync(categoriesPath, 'utf8'));
const parsed = z.array(categorySchema).parse(raw);

export const categories: readonly Category[] = Object.freeze(parsed);
export const categoryIds = categories.map((c) => c.id) as [string, ...string[]];

export function validateCategoryId(id: string): boolean {
  return categoryIds.includes(id);
}

export function getCategory(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
