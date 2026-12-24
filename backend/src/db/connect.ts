import mongoose from 'mongoose';

/** Fail fast (AC-02): give up on an unreachable server after about 10 seconds. */
export const DEFAULT_CONNECT_TIMEOUT_MS = 10_000;

export class DatabaseConnectionError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'DatabaseConnectionError';
  }
}

/** Removes any user:password@ part so credentials never end up in an error message. */
function redactUri(uri: string): string {
  // Greedy, up to the last "@": a password with an unescaped "@" or "/" must not slip through.
  return uri.replace(/\/\/.*@/, '//<redacted>@');
}

export async function connectDatabase(
  uri: string | undefined = process.env.MONGODB_URI,
  options: { timeoutMs?: number } = {},
): Promise<typeof mongoose> {
  if (!uri) {
    throw new DatabaseConnectionError('MONGODB_URI is not set');
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
  try {
    return await mongoose.connect(uri, {
      serverSelectionTimeoutMS: timeoutMs,
      connectTimeoutMS: timeoutMs,
    });
  } catch (cause) {
    throw new DatabaseConnectionError(
      `Could not connect to MongoDB at ${redactUri(uri)} within ${timeoutMs} ms`,
      { cause },
    );
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

/** True only if the connection is open and the server answers a ping (used by /api/v1/health). */
export async function isDatabaseUp(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return false;
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
