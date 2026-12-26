import { connectDatabase } from '../../../src/db/connect';

describe('connectDatabase failures (no database needed)', () => {
  it('AC-02: fails with a clear error when the URI is unreachable', async () => {
    const started = Date.now();
    await expect(
      connectDatabase('mongodb://user:secret@127.0.0.1:1/cookette', { timeoutMs: 1_500 }),
    ).rejects.toThrow(/Could not connect to MongoDB.*within 1500 ms/);
    expect(Date.now() - started).toBeLessThan(10_000);
  });

  it('never leaks credentials in the error message', async () => {
    const error = await connectDatabase('mongodb://user:secret@127.0.0.1:1/cookette', {
      timeoutMs: 500,
    }).catch((e: Error) => e);
    expect((error as Error).message).not.toContain('secret');
  });

  it.each(['Head@TailSecret', 'Head/TailSecret'])(
    'never leaks an unescaped password (%s)',
    async (password) => {
      const error = await connectDatabase(`mongodb://user:${password}@127.0.0.1:1/cookette`, {
        timeoutMs: 500,
      }).catch((e: Error) => e);
      expect((error as Error).message).not.toMatch(/Head|Tail/);
    },
  );

  it('fails clearly when MONGODB_URI is missing', async () => {
    await expect(connectDatabase(undefined)).rejects.toThrow('MONGODB_URI is not set');
  });
});
