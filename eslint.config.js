'use strict';

const fs = require('fs');
const path = require('path');
const js = require('@eslint/js');
const globals = require('globals');

function collectAppGlobals(dir) {
  const names = new Set();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const name of collectAppGlobals(full)) names.add(name);
      continue;
    }
    if (!entry.name.endsWith('.js')) continue;
    for (const line of fs.readFileSync(full, 'utf8').split('\n')) {
      const match =
        /^(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*))/.exec(line);
      if (!match) continue;
      names.add(match[1] || match[2]);
    }
  }
  return names;
}

const appGlobals = Object.fromEntries(
  [...collectAppGlobals(path.join(__dirname, 'src'))].map((name) => [name, 'writable']),
);

const sharedRules = {
  'no-unused-vars': ['error', { vars: 'local', args: 'after-used', argsIgnorePattern: '^_' }],
  'no-undef': 'error',
  'no-redeclare': 'error',
  'no-unreachable': 'error',
};

module.exports = [
  { ignores: ['node_modules/', 'assets/', 'package-lock.json'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, ...appGlobals },
    },
    rules: {
      ...sharedRules,
      'no-redeclare': 'off',
      'no-global-assign': 'off',
    },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      ...sharedRules,
      'no-unused-vars': ['error', { args: 'after-used', argsIgnorePattern: '^_' }],
    },
  },
];
