import type { Config } from 'tailwindcss';
import preset from '@rental-taydo/config/tailwind';

const config: Config = {
  presets: [preset],
  content: ['./src/**/*.{ts,tsx,mdx}'],
};

export default config;
