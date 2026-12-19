// Design tokens (00 §12.5). Contrast ratios computed against WCAG 2.x.
export const colors = {
  background: '#FFF8F3', // warm cream
  surface: '#FFFFFF',
  blush: '#FBE3E7', // card tint, selected tab bg
  pink: '#F8D7DD', // chips, input focus ring
  primary: '#B4475E', // muted rose: buttons (white text 5.25:1), links on cream (4.99:1)
  primaryPressed: '#9C2F3F',
  coral: '#E8806F', // decorative accents only (never text)
  lavender: '#EDE7F6', // optional badge background
  lavenderText: '#5E4A85', // on lavender 6.21:1
  text: '#3B2A2F', // on cream 12.8:1
  textMuted: '#7A6268', // on cream 5.29:1
  border: '#EFD9DC',
  danger: '#9C2F3F', // on cream 6.91:1
  success: '#2F6B4F',
  successBg: '#E6F4EC', // 5.55:1
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };

// System font; no custom font packages (YAGNI).
export const typography = {
  title: { fontSize: 26, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
} as const;

export const shadow = {
  shadowColor: '#B4475E',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const touch = { minHeight: 48 };
