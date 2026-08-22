import { vars } from 'nativewind';
import { useColorScheme } from 'react-native';

import { useSessionStore } from '@/store/session';

export const MA3N = {
  navy: '#007AFF', // iOS System Blue Primary
  blue: '#0A84FF',
  canvas: '#F2F2F7', // iOS Grouped Light Canvas
  darkCanvas: '#000000' // iOS OLED Black
} as const;

const lightVariables = vars({
  '--color-canvas': '242 242 247',
  '--color-surface': '255 255 255',
  '--color-elevated': '242 242 247',
  '--color-muted': '235 235 240',
  '--color-line': '229 229 234',
  '--color-ink-primary': '28 28 30',
  '--color-ink-secondary': '99 99 102',
  '--color-ink-muted': '142 142 147',
  '--color-accent': '0 122 255',
  '--color-brand-50': '235 243 255',
  '--color-brand-100': '204 225 255',
  '--color-brand-200': '153 195 255',
  '--color-clinical-50': '235 250 241',
  '--color-clinical-100': '200 243 216',
  '--color-clinical-300': '120 226 153',
  '--color-clinical-500': '52 199 89',
  '--color-clinical-600': '40 167 71',
  '--color-clinical-700': '26 122 50',
  '--color-danger': '255 45 85',
  '--color-danger-50': '255 238 242',
  '--color-danger-100': '255 204 216',
  '--color-warning': '255 149 0',
  '--color-warning-50': '255 246 235',
  '--color-warning-100': '255 227 194',
  '--color-warning-200': '255 202 140',
  '--color-warning-300': '255 174 80',
  '--color-warning-700': '204 119 0',
  '--color-warning-800': '153 89 0'
});

const darkVariables = vars({
  '--color-canvas': '0 0 0',
  '--color-surface': '28 28 30',
  '--color-elevated': '44 44 46',
  '--color-muted': '58 58 60',
  '--color-line': '56 56 58',
  '--color-ink-primary': '255 255 255',
  '--color-ink-secondary': '235 235 245',
  '--color-ink-muted': '142 142 147',
  '--color-accent': '10 132 255',
  '--color-brand-50': '10 38 71',
  '--color-brand-100': '15 56 107',
  '--color-brand-200': '20 77 148',
  '--color-clinical-50': '10 40 22',
  '--color-clinical-100': '16 64 34',
  '--color-clinical-300': '48 209 88',
  '--color-clinical-500': '48 209 88',
  '--color-clinical-600': '48 209 88',
  '--color-clinical-700': '120 226 153',
  '--color-danger': '255 55 95',
  '--color-danger-50': '64 12 24',
  '--color-danger-100': '92 18 36',
  '--color-warning': '255 159 10',
  '--color-warning-50': '64 38 0',
  '--color-warning-100': '92 56 0',
  '--color-warning-200': '128 78 0',
  '--color-warning-300': '179 110 0',
  '--color-warning-700': '255 183 77',
  '--color-warning-800': '255 204 128'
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
          canvas: '#000000',
          surface: '#1C1C1E',
          ink: '#FFFFFF',
          secondary: '#EBEBF5',
          muted: '#8E8E93',
          line: '#38383A',
          brand: '#0A84FF',
          icon: '#0A84FF',
          iconMuted: '#8E8E93',
          success: '#30D158',
          warning: '#FF9F0A',
          danger: '#FF375F'
        }
      : {
          canvas: '#F2F2F7',
          surface: '#FFFFFF',
          ink: '#1C1C1E',
          secondary: '#636366',
          muted: '#8E8E93',
          line: '#E5E5EA',
          brand: '#007AFF',
          icon: '#007AFF',
          iconMuted: '#8E8E93',
          success: '#34C759',
          warning: '#FF9500',
          danger: '#FF2D55'
        }
  };
}
