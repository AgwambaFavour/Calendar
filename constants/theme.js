// Pure monochrome dark theme.
// Every screen/component pulls colors from here only — change the look
// of the whole app by editing this one file.

export const colors = {
  background: '#0A0A0A',   // near-black app background
  surface: '#161616',      // cards, day cells, list rows
  surfaceRaised: '#1F1F1F',// modals, sheets, inputs
  border: '#2A2A2A',       // hairline dividers
  borderStrong: '#3D3D3D', // input outlines, focused borders

  textPrimary: '#F5F5F5',
  textSecondary: '#A0A0A0',
  textTertiary: '#6B6B6B',

  // Monochrome "accent" — pure white used sparingly for the active/selected
  // state and primary buttons, so it still pops without introducing color.
  accent: '#FFFFFF',
  accentText: '#0A0A0A',   // text drawn on top of the white accent

  danger: '#E5484D',       // reserved ONLY for delete/destructive actions
  overlay: 'rgba(0,0,0,0.6)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
};

export const typography = {
  title: { fontSize: 28, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  caption: { fontSize: 12, fontWeight: '400' },
  label: { fontSize: 13, fontWeight: '600' },
};
