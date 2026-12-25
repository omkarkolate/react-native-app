// Design tokens: the named values every screen draws from. Screens reference
// `theme.colors.primary`, never a hex code, so a visual change is made once.
export const theme = {
  colors: {
    primary: '#2563EB',
    text: '#111827',
    textMuted: '#6B7280',
    textOnPrimary: '#FFFFFF',
    border: '#111827',
    danger: '#DC2626',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 20,
  },
  fontSize: {
    body: 16,
    button: 17,
  },
  radius: {
    md: 8,
  },
} as const;
