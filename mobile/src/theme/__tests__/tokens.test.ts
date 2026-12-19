import { colors, touch } from '../tokens';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('design tokens', () => {
  // Every text/background pair used by the shared components must reach WCAG AA (4.5:1).
  const textPairs: [string, string, string][] = [
    ['primary button', colors.surface, colors.primary],
    ['primary button (pressed)', colors.surface, colors.primaryPressed],
    ['danger button', colors.surface, colors.danger],
    ['secondary button', colors.primaryPressed, colors.blush],
    ['ghost button', colors.primary, colors.background],
    ['error banner', colors.danger, colors.blush],
    ['private badge', colors.lavenderText, colors.lavender],
    ['published badge', colors.success, colors.successBg],
    ['neutral badge', colors.text, colors.blush],
    ['body text on screen', colors.text, colors.background],
    ['muted text on screen', colors.textMuted, colors.background],
    ['muted text on card', colors.textMuted, colors.surface],
    ['muted text on pressed card', colors.textMuted, colors.blush],
    ['input text', colors.text, colors.surface],
    ['field error on screen', colors.danger, colors.background],
  ];

  it.each(textPairs)('%s has contrast of at least 4.5:1', (_name, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps input borders and focus borders visible (3:1) on white', () => {
    expect(contrast(colors.textMuted, colors.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(colors.primary, colors.surface)).toBeGreaterThanOrEqual(3);
  });

  it('has a minimum touch height of 48', () => {
    expect(touch.minHeight).toBeGreaterThanOrEqual(48);
  });
});
