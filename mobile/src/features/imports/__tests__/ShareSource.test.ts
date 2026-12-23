import type { ShareIntent } from 'expo-share-intent';

import { ExpoShareIntentAdapter } from '../ExpoShareIntentAdapter';
import { ManualLinkSource } from '../ManualLinkSource';
import type { ShareSource } from '../ShareSource';

const intent = (fields: Partial<ShareIntent>): ShareIntent => ({
  text: null,
  webUrl: null,
  files: null,
  type: 'text',
  ...fields,
});

const TIKTOK = 'https://vm.tiktok.com/ZMabc123/';

// Both sources must behave the same for the same text, so a screen can use either (LSP).
const sources: [string, (text: string) => ShareSource][] = [
  ['ExpoShareIntentAdapter', (text) => new ExpoShareIntentAdapter(intent({ text }))],
  ['ManualLinkSource', (text) => new ManualLinkSource(text)],
];

describe.each(sources)('%s as a ShareSource', (_name, makeSource) => {
  it.each([
    ['a plain link', TIKTOK, TIKTOK],
    ['spaces around the link', `  ${TIKTOK}\n`, TIKTOK],
    ['TikTok-style text', `Check this out! ${TIKTOK} #recipe`, TIKTOK],
    ['a full stop after the link', 'See https://example.com/soup.', 'https://example.com/soup'],
    ['brackets around the link', '(https://example.com/soup)', 'https://example.com/soup'],
    ['a comma inside the link', 'https://example.com/a,b?x=1', 'https://example.com/a,b?x=1'],
    ['two links', 'https://a.example/1 https://b.example/2', 'https://a.example/1'],
    ['a plain http link', 'http://example.com/soup', 'http://example.com/soup'],
  ])('finds the link in %s', (_label, text, url) => {
    expect(makeSource(text).getLink()?.url).toBe(url);
  });

  it.each([
    ['empty text', ''],
    ['text without a link', 'My favourite soup recipe'],
    ['another protocol', 'ftp://example.com/soup'],
    ['a protocol without a site', 'https://...'],
    ['a word that starts with http', 'httpbin.org'],
  ])('returns null for %s', (_label, text) => {
    expect(makeSource(text).getLink()).toBeNull();
  });
});

describe('ExpoShareIntentAdapter', () => {
  it('uses webUrl when there is no text', () => {
    expect(new ExpoShareIntentAdapter(intent({ webUrl: TIKTOK })).getLink()?.url).toBe(TIKTOK);
  });

  it('ignores a webUrl that is not a real link', () => {
    const shared = intent({ text: 'httpbin.org', webUrl: 'httpbin.org' });
    expect(new ExpoShareIntentAdapter(shared).getLink()).toBeNull();
  });

  it('keeps the whole link when the library cut webUrl short', () => {
    const shared = intent({ text: 'https://example.com/a,b', webUrl: 'https://example.com/a' });
    expect(new ExpoShareIntentAdapter(shared).getLink()?.url).toBe('https://example.com/a,b');
  });

  it('passes the title through', () => {
    const shared = intent({ text: TIKTOK, meta: { title: 'Lentil soup' } });
    expect(new ExpoShareIntentAdapter(shared).getLink()).toEqual({
      url: TIKTOK,
      title: 'Lentil soup',
    });
  });

  it('returns null for a shared file', () => {
    expect(new ExpoShareIntentAdapter(intent({ files: [], type: 'file' })).getLink()).toBeNull();
  });
});
