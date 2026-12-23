import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: [
      'dist/',
      '.astro/',
      '.cloudflare/',
      '.claude/',
      'chemexpertz-assets/',
      'playwright-report/',
      'test-results/',
    ],
  },
  tseslint.configs.recommended,
  tseslint.configs.stylistic,
  astro.configs.recommended,
  {
    rules: {
      eqeqeq: 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      // Text from people or files is only ever placed as text, never as HTML.
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Use textContent, or build it in an .astro file.' },
        { property: 'outerHTML', message: 'Use textContent, or build it in an .astro file.' },
        { property: 'insertAdjacentHTML', message: 'Use textContent instead.' },
      ],
    },
  },
);
