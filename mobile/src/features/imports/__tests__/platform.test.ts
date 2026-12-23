import { previewPlatform } from '../platform';

describe('previewPlatform', () => {
  it.each([
    ['https://www.instagram.com/reel/abc/?igsh=1', 'INSTAGRAM'],
    ['https://vm.tiktok.com/abc/', 'TIKTOK'],
    ['HTTPS://WWW.TIKTOK.COM/abc', 'TIKTOK'],
    ['https://youtu.be/abc', 'YOUTUBE'],
    ['https://pin.it/abc', 'PINTEREST'],
    ['https://fb.watch/abc', 'FACEBOOK'],
    ['https://example.com:8080/recipe', 'OTHER'],
    ['https://notinstagram.com/p/abc', 'OTHER'],
    ['https://example.com/?next=https://tiktok.com', 'OTHER'],
  ])('%s -> %s', (url, platform) => {
    expect(previewPlatform(url)).toBe(platform);
  });
});
