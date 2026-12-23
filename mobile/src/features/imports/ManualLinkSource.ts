import { extractFirstUrl, type IncomingLink, type ShareSource } from './ShareSource';

/** Text the user pasted on the Links tab. */
export class ManualLinkSource implements ShareSource {
  constructor(private readonly pasted: string) {}

  getLink(): IncomingLink | null {
    const url = extractFirstUrl(this.pasted);
    return url ? { url } : null;
  }
}
