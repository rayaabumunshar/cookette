export interface IncomingLink {
  url: string;
  title?: string;
}

/** Adapter Pattern target: the only shape the screens know, wherever a link comes from. */
export interface ShareSource {
  getLink(): IncomingLink | null;
}

/** The first http(s) link in a text such as "Check this out! https://vm.tiktok.com/abc/.", or null. */
export function extractFirstUrl(text: string): string | null {
  const candidate = text.match(/https?:\/\/\S+/i)?.[0];
  if (!candidate) return null;

  // Punctuation at the end belongs to the sentence, not to the link.
  const url = candidate.replace(/[)\].,!?;:'"”’>]+$/, '');
  return /^https?:\/\/[^\s/?#]/i.test(url) ? url : null;
}
