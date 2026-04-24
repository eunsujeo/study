import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { categoryIds, validateCategoryId } from './lib/categories';

const referenceSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/, 'reference id must be lowercase letters, digits, hyphens'),
  title: z.string().min(1),
  url: z.string().url(),
  accessedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'accessedAt must be YYYY-MM-DD'),
});

const animationRefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  staticFallback: z.string().min(1),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './content/posts' }),
  schema: z
    .object({
      title: z.string().min(1).max(200),
      category: z.enum(categoryIds as [string, ...string[]]).refine(validateCategoryId, {
        message: `category must be one of: ${categoryIds.join(', ')}`,
      }),
      tags: z.array(z.string()).optional().default([]),
      status: z.enum(['draft', 'validating', 'validation-failed', 'published']),
      createdAt: z.string().datetime({ offset: true }),
      publishedAt: z.string().datetime({ offset: true }).optional(),
      language: z.enum(['ko', 'en']),
      references: z.array(referenceSchema).optional().default([]),
      animations: z.array(animationRefSchema).optional().default([]),
      styleStaleAt: z.string().datetime({ offset: true }).optional(),
    })
    .superRefine((data, ctx) => {
      if (data.status === 'published' && !data.publishedAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['publishedAt'],
          message: 'publishedAt is required when status is "published"',
        });
      }
      const refIds = new Set(data.references.map((r) => r.id));
      if (refIds.size !== data.references.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['references'],
          message: 'reference ids must be unique within a document',
        });
      }
      const animIds = new Set(data.animations.map((a) => a.id));
      if (animIds.size !== data.animations.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['animations'],
          message: 'animation ids must be unique within a document',
        });
      }
    }),
});

export const collections = { posts };
