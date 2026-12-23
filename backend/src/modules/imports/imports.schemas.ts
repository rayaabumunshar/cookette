import { z } from 'zod';

const URL_MESSAGE = 'Enter a valid http(s) link.';

/** The pattern also rejects what `new URL()` would quietly repair, such as "https:example.com" or inner spaces. */
function isHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value) && URL.canParse(value);
}

export const importLinkSchema = z.strictObject({
  url: z.string(URL_MESSAGE).trim().max(2048, URL_MESSAGE).refine(isHttpUrl, URL_MESSAGE),
});

export type ImportLinkInput = z.infer<typeof importLinkSchema>;
