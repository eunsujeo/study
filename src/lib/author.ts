import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { z } from 'zod';

const authorPath = join(process.cwd(), 'content', 'author.yml');

const authorSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  bio: z.string().optional(),
});

export type Author = z.infer<typeof authorSchema>;

const raw = yaml.load(readFileSync(authorPath, 'utf8'));
export const author: Author = authorSchema.parse(raw);
