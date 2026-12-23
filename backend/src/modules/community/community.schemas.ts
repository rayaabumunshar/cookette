import { z } from 'zod';

const PAGE_MESSAGE = 'page must be a whole number of 1 or more.';
const LIMIT_MESSAGE = 'limit must be a whole number from 1 to 50.';

/** Query of GET /community/recipes. Values arrive as text, so numbers are converted. */
export const listQuerySchema = z.object({
  q: z.string('q must be text.').trim().max(100, 'Search text is too long (max 100).').optional(),
  page: z.coerce.number(PAGE_MESSAGE).int(PAGE_MESSAGE).min(1, PAGE_MESSAGE).default(1),
  limit: z.coerce
    .number(LIMIT_MESSAGE)
    .int(LIMIT_MESSAGE)
    .min(1, LIMIT_MESSAGE)
    .max(50, LIMIT_MESSAGE)
    .default(20),
});

export type ListQuery = z.infer<typeof listQuerySchema>;
