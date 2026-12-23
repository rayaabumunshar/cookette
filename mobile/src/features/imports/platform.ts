import type { SourcePlatform } from '../../api/types';

// Same table as backend/src/modules/imports/platform.ts. It only previews the badge before saving:
// the platform that gets stored is always the one the server detects.
const PLATFORM_HOSTS: { platform: SourcePlatform; hosts: string[] }[] = [
  { platform: 'INSTAGRAM', hosts: ['instagram.com', 'instagr.am'] },
  { platform: 'TIKTOK', hosts: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'] },
  { platform: 'YOUTUBE', hosts: ['youtube.com', 'youtu.be'] },
  { platform: 'PINTEREST', hosts: ['pinterest.com', 'pin.it'] },
  { platform: 'FACEBOOK', hosts: ['facebook.com', 'fb.watch'] },
];

export function previewPlatform(url: string): SourcePlatform {
  const hostname = url.match(/^https?:\/\/(?:[^/?#]*@)?([^/?#:]+)/i)?.[1].toLowerCase() ?? '';
  const match = PLATFORM_HOSTS.find(({ hosts }) =>
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)),
  );
  return match?.platform ?? 'OTHER';
}
