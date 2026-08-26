import { vars } from 'nativewind';
import { useColorScheme } from 'react-native';

import { useSessionStore } from '@/store/session';

/** Ma3n clinic brand — cool teal medical glass system (not sage) */
export const MA3N = {
  navy: '#06315B',
  blue: '#1780B0',
  teal: '#2B96C4',
  soft: '#EAF4F9',
  glass: 'rgba(255,255,255,0.78)',
  canvas: '#EEF4F8',
  darkCanvas: '#071018'
} as const;

export const glassShadow = (dark: boolean) =>
  ({
    shadowColor: dark ? '#000000' : MA3N.navy,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: dark ? 0.4 : 0.08,
    shadowRadius: 28,
    elevation: 4
  }) as const;

const lightVariables = vars({
  '--color-canvas': '238 244 248',
  '--color-surface': '255 255 255',
  '--color-elevated': '244 249 252',
  '--color-muted': '226 236 243',
  '--color-line': '214 228 238',
  '--color-ink-primary': '6 49 91',
  '--color-ink-secondary': '74 99 120',
  '--color-ink-muted': '120 142 162',
  '--color-accent': '23 128 176',
  '--color-brand-50': '234 244 249',
  '--color-brand-100': '199 228 242',
  '--color-brand-200': '151 205 230',
  '--color-clinical-50': '232 248 240',
  '--color-clinical-100': '196 237 214',
  '--color-clinical-300': '110 210 160',
  '--color-clinical-500': '34 168 110',
  '--color-clinical-600': '28 140 92',
  '--color-clinical-700': '22 110 72',
  '--color-danger': '220 64 82',
  '--color-danger-50': '255 240 242',
  '--color-danger-100': '255 210 216',
  '--color-warning': '230 150 40',
  '--color-warning-50': '255 247 235',
  '--color-warning-100': '255 230 196',
  '--color-warning-200': '255 210 150',
  '--color-warning-300': '245 180 80',
  '--color-warning-700': '180 100 16',
  '--color-warning-800': '140 78 12'
});

const darkVariables = vars({
  '--color-canvas': '7 16 24',
  '--color-surface': '16 30 42',
  '--color-elevated': '24 42 58',
  '--color-muted': '34 54 72',
  '--color-line': '42 64 84',
  '--color-ink-primary': '240 246 252',
  '--color-ink-secondary': '186 204 220',
  '--color-ink-muted': '120 148 170',
  '--color-accent': '75 175 212',
  '--color-brand-50': '8 36 56',
  '--color-brand-100': '12 52 78',
  '--color-brand-200': '18 78 112',
  '--color-clinical-50': '10 36 28',
  '--color-clinical-100': '16 56 40',
  '--color-clinical-300': '64 200 140',
  '--color-clinical-500': '52 200 130',
  '--color-clinical-600': '52 200 130',
  '--color-clinical-700': '120 226 170',
  '--color-danger': '255 90 110',
  '--color-danger-50': '52 18 28',
  '--color-danger-100': '78 28 40',
  '--color-warning': '255 176 60',
  '--color-warning-50': '48 32 8',
  '--color-warning-100': '72 48 12',
  '--color-warning-200': '100 68 16',
  '--color-warning-300': '150 100 24',
  '--color-warning-700': '255 190 100',
  '--color-warning-800': '255 210 140'
});

export function useAppTheme() {
  const preference = useSessionStore((state) => state.theme);
  const systemScheme = useColorScheme();
  const dark =
    preference === 'dark' ||
    (preference === 'system' && systemScheme === 'dark');

  return {
    dark,
    variables: dark ? darkVariables : lightVariables,
    colors: dark
      ? {
          canvas: MA3N.darkCanvas,
          surface: '#101E2A',
          ink: '#F0F6FC',
          secondary: '#BACCDC',
          muted: '#7894AA',
          line: '#2A4054',
          brand: '#4BAFD4',
          icon: '#4BAFD4',
          iconMuted: '#7894AA',
          success: '#34C882',
          warning: '#FFB03C',
          danger: '#FF5A6E',
          glass: 'rgba(16,30,42,0.82)'
        }
      : {
          canvas: MA3N.canvas,
          surface: '#FFFFFF',
          ink: MA3N.navy,
          secondary: '#4A6378',
          muted: '#788EA2',
          line: '#D6E4EE',
          brand: MA3N.blue,
          icon: MA3N.blue,
          iconMuted: '#788EA2',
          success: '#22A86E',
          warning: '#E69628',
          danger: '#DC4052',
          glass: MA3N.glass
        }
  };
}
