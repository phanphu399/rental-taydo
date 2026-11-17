import type { Config } from 'tailwindcss';
import preset from '@rental-taydo/config/tailwind';

const config: Config = {
  presets: [preset],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
};

export default config;
