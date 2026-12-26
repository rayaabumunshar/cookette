// Design tokens (00 §12.5). Contrast ratios computed against WCAG 2.x.
export const colors = {
  background: '#FFF5F7', // blush-white, a soft pink cream
  surface: '#FFFFFF',
  blush: '#FDE6EB', // card tint, selected tab bg
  pink: '#F9CFDA', // chips, input focus ring
  primary: '#B4475E', // muted rose: buttons (white text 5.25:1), links on cream (4.99:1)
  primaryPressed: '#9C2F3F',
  coral: '#E8806F', // decorative accents only (never text)
  lavender: '#EDE7F6', // optional badge background
  lavenderText: '#5E4A85', // on lavender 6.21:1
  text: '#3B2A2F', // on cream 12.8:1
  textMuted: '#7A6268', // on cream 5.29:1
  border: '#F5D9E0',
  danger: '#9C2F3F', // on cream 6.91:1
  success: '#2F6B4F',
  successBg: '#E6F4EC', // 5.55:1
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

// Generous, pillowy corners.
export const radius = { sm: 10, md: 18, lg: 26, pill: 999 };

// Titles and headings use DM Serif Display (loaded in app/_layout.tsx) for a warm cookbook feel;
// body text stays on the system font. The serif has a single weight, so no fontWeight on those.
export const fonts = { display: 'DMSerifDisplay_400Regular' } as const;

export const typography = {
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const;

export const shadow = {
  shadowColor: '#B4475E',
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
};

export const touch = { minHeight: 48 };
