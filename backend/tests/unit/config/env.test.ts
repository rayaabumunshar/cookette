import { EnvError, loadEnv, parseEnv } from '../../../src/config/env';

const valid = {
  MONGODB_URI: 'mongodb://localhost:27017/cookette',
  JWT_SECRET: 'a-very-long-secret-with-more-than-32-chars',
};

describe('env', () => {
  it('applies defaults', () => {
    const env = parseEnv(valid);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      JWT_EXPIRES_IN: '7d',
      BCRYPT_ROUNDS: 10,
      SEED_DEMO_DATA: false,
    });
  });

  it('coerces PORT, BCRYPT_ROUNDS and SEED_DEMO_DATA from strings', () => {
    const env = parseEnv({ ...valid, PORT: '5000', BCRYPT_ROUNDS: '4', SEED_DEMO_DATA: 'true' });
    expect(env).toMatchObject({ PORT: 5000, BCRYPT_ROUNDS: 4, SEED_DEMO_DATA: true });
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'too-short' })).toThrow(EnvError);
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('lists every missing variable', () => {
    try {
      parseEnv({});
      throw new Error('should have thrown');
    } catch (error) {
      expect((error as EnvError).problems.join('\n')).toMatch(/MONGODB_URI[\s\S]*JWT_SECRET/);
    }
  });

  it('rejects a malformed JWT_EXPIRES_IN', () => {
    expect(() => parseEnv({ ...valid, JWT_EXPIRES_IN: 'forever' })).toThrow(/JWT_EXPIRES_IN/);
  });

  it('loadEnv prints a readable message and exits with code 1', () => {
    const exit = jest.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('exit');
    }) as never);
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => loadEnv({ JWT_SECRET: 'short' })).toThrow('exit');
    expect(exit).toHaveBeenCalledWith(1);
    expect(log.mock.calls.flat().join('\n')).toContain('JWT_SECRET');
    jest.restoreAllMocks();
  });
});
