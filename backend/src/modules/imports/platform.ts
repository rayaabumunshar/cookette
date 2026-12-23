import type { SourcePlatform } from '../../contracts/api-types';

/** To support another platform, add a row. */
const PLATFORM_HOSTS: { platform: SourcePlatform; hosts: string[] }[] = [
  { platform: 'INSTAGRAM', hosts: ['instagram.com', 'instagr.am'] },
  { platform: 'TIKTOK', hosts: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'] },
  { platform: 'YOUTUBE', hosts: ['youtube.com', 'youtu.be'] },
  { platform: 'PINTEREST', hosts: ['pinterest.com', 'pin.it'] },
  { platform: 'FACEBOOK', hosts: ['facebook.com', 'fb.watch'] },
];

/**
 * Names the platform a link comes from, using only its hostname (the page is never fetched).
 * Subdomains count (www.instagram.com), look-alikes do not (notinstagram.com -> OTHER).
 */
export function detectPlatform(url: string): SourcePlatform {
  const hostname = new URL(url).hostname;
  const match = PLATFORM_HOSTS.find(({ hosts }) =>
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)),
  );
  return match?.platform ?? 'OTHER';
}
