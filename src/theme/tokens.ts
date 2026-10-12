export const colors = {
  primary: '#101E5A',
  primaryPressed: '#0A1442',
  primarySoft: '#E9EEFA',
  secondary: '#5D80B6',
  background: '#F7F8F9',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F4F8',
  textPrimary: '#191C1D',
  textBrand: '#101E5A',
  textMuted: '#454650',
  textSecondary: '#5F6572',
  borderLight: '#C6C5D1',
  borderStrong: '#ACBDD3',
  border: '#D8DCE5',
  iconSurface: '#EDEEEF',
  disabledPrimary: '#8D97B5',
  ambient: '#D5E3FF',
  subtle: '#F3F4F5',
  divider: '#E1E3E4',
  textSubtle: '#767681',
  placeholder: '#7C8DA1',
  accent: '#A2C5FF',
  link: '#3B5F93',
  warningSurface: '#FFDAD6',
  warningText: '#93000A',
  rating: '#F59E0B',
  alert: '#BA1A1A',
  success: '#22C55E',
  statusText: '#001B3C',
} as const;

export const layout = {
  maxContentWidth: 448,
  screenPadding: 20,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  small: 8,
  medium: 12,
  large: 18,
  pill: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
} as const;
