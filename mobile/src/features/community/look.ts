import { colors } from '../../theme';

/** First letter of a name, for the round avatar. "?" when there is nothing to show. */
export function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?';
}

/** The same text always gives the same number, so a person or recipe keeps its colour. */
export function pick<T>(key: string, choices: readonly T[]): T {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 100_003;
  return choices[hash % choices.length];
}

export const AVATAR_COLOURS = [colors.primary, colors.primaryPressed, colors.lavenderText] as const;

// Soft backgrounds for the drawn cover, with an accent for its bubbles and icon.
export const COVERS = [
  { background: colors.blush, bubble: colors.pink, icon: 'heart' },
  { background: colors.pink, bubble: colors.blush, icon: 'sparkles' },
  { background: colors.lavender, bubble: colors.surface, icon: 'flower' },
  { background: '#FFE7DC', bubble: '#FFD3C2', icon: 'restaurant' },
] as const;
