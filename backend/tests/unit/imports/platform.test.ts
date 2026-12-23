import { detectPlatform } from '../../../src/modules/imports/platform';

describe('detectPlatform', () => {
  it.each([
    ['https://instagram.com/p/abc', 'INSTAGRAM'],
    ['https://www.instagram.com/reel/abc/?igsh=1', 'INSTAGRAM'],
    ['https://www.tiktok.com/@chef/video/1', 'TIKTOK'],
    ['https://vm.tiktok.com/abc/', 'TIKTOK'],
    ['https://m.youtube.com/watch?v=1', 'YOUTUBE'],
    ['https://youtu.be/abc', 'YOUTUBE'],
    ['https://pin.it/abc', 'PINTEREST'],
    ['https://fb.watch/abc', 'FACEBOOK'],
    ['HTTPS://WWW.TIKTOK.COM/abc', 'TIKTOK'],
    ['https://example.com/recipe', 'OTHER'],
    ['https://notinstagram.com/p/abc', 'OTHER'],
    ['https://instagram.com.example.com/p/abc', 'OTHER'],
    ['https://example.com/?next=https://tiktok.com', 'OTHER'],
  ])('%s -> %s', (url, platform) => {
    expect(detectPlatform(url)).toBe(platform);
  });
});
