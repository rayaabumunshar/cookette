import type { RecipeStatus } from '../api/types';
import type { BadgeTone } from './Badge';

// Maps a recipe status to its badge colour tone.
export function badgeTone(status: RecipeStatus): BadgeTone {
  return status === 'PUBLISHED' ? 'published' : 'private';
}
