import type { ShareIntent } from 'expo-share-intent';

import { extractFirstUrl, type IncomingLink, type ShareSource } from './ShareSource';

/** Adapter: turns the share library's ShareIntent (the adaptee) into the ShareSource our screens expect. */
export class ExpoShareIntentAdapter implements ShareSource {
  constructor(private readonly intent: ShareIntent) {}

  getLink(): IncomingLink | null {
    const { text, webUrl, meta } = this.intent;
    // Text first: on Android the library derives webUrl from the text with a pattern that cuts links at
    // characters such as a comma, and that accepts words such as "httpbin.org" as links.
    const url = extractFirstUrl(text ?? '') ?? extractFirstUrl(webUrl ?? '');
    return url ? { url, title: meta?.title ?? undefined } : null;
  }
}
