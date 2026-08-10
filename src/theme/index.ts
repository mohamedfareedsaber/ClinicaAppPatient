import { vars } from 'nativewind';
import { useColorScheme } from 'react-native';

import { useSessionStore } from '@/store/session';

const lightVariables = vars({
  '--color-canvas': '246 249 252',
  '--color-surface': '255 255 255',
  '--color-elevated': '234 242 248',
  '--color-muted': '238 244 248',
  '--color-line': '217 230 240',
  '--color-ink-primary': '13 42 69',
  '--color-ink-secondary': '82 112 138',
  '--color-ink-muted': '128 150 170',
  '--color-accent': '35 102 162',
  '--color-brand-50': '238 248 255',
  '--color-brand-100': '215 239 255',
  '--color-brand-200': '175 225 255',
  '--color-clinical-50': '235 250 247',
  '--color-clinical-100': '206 244 236',
  '--color-clinical-300': '112 224 204',
  '--color-clinical-500': '32 191 163',
  '--color-clinical-600': '21 154 131',
  '--color-clinical-700': '17 117 99',
  '--color-danger': '226 85 104',
  '--color-danger-50': '255 242 244',
  '--color-danger-100': '255 220 225',
  '--color-warning': '242 154 56',
  '--color-warning-50': '255 248 235',
  '--color-warning-100': '255 234 197',
  '--color-warning-200': '249 210 150',
  '--color-warning-300': '245 184 93',
  '--color-warning-700': '174 91 12',
  '--color-warning-800': '130 66 8'
});

const darkVariables = vars({
  '--color-canvas': '3 8 20',
  '--color-surface': '10 24 40',
  '--color-elevated': '17 38 59',
  '--color-muted': '20 43 65',
  '--color-line': '38 67 93',
  '--color-ink-primary': '240 248 255',
  '--color-ink-secondary': '178 202 222',
  '--color-ink-muted': '126 153 177',
  '--color-accent': '125 224 255',
  '--color-brand-50': '13 42 69',
  '--color-brand-100': '18 57 88',
  '--color-brand-200': '31 82 119',
  '--color-clinical-50': '7 55 51',
  '--color-clinical-100': '10 75 68',
  '--color-clinical-300': '112 224 204',
  '--color-clinical-500': '32 191 163',
  '--color-clinical-600': '82 210 187',
  '--color-clinical-700': '154 239 223',
  '--color-danger': '255 130 146',
  '--color-danger-50': '66 28 40',
  '--color-danger-100': '94 39 54',
  '--color-warning': '247 180 95',
  '--color-warning-50': '61 43 20',
  '--color-warning-100': '82 55 23',
  '--color-warning-200': '112 76 31',
  '--color-warning-300': '151 104 43',
  '--color-warning-700': '247 180 95',
  '--color-warning-800': '255 208 138'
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
          canvas: '#030814',
          surface: '#0A1828',
          ink: '#F0F8FF',
          secondary: '#B2CADE',
          muted: '#7E99B1',
          line: '#26435D',
          brand: '#56C7FF',
          icon: '#7DE0FF',
          iconMuted: '#9AB1C5',
          success: '#70E0CC',
          warning: '#F7B45F',
          danger: '#FF8292'
        }
      : {
          canvas: '#F6F9FC',
          surface: '#FFFFFF',
          ink: '#0D2A45',
          secondary: '#52708A',
          muted: '#8096AA',
          line: '#D9E6F0',
          brand: '#2D7EC5',
          icon: '#2D7EC5',
          iconMuted: '#71889D',
          success: '#159A83',
          warning: '#D97B14',
          danger: '#D6455D'
        }
  };
}
