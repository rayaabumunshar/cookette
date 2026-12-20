import mongoose from 'mongoose';

// Minimal connection helpers so /health and server.ts work from COOK-18 on.
// Sarah completes this file in COOK-19 (options, logging, test helpers).
export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function isDatabaseUp(): boolean {
  return mongoose.connection.readyState === 1;
}
