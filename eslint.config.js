// ESLint checks the code's style. For now it checks one thing: every function is written as an
// arrow, `const name = () => ...`, never as `function name() {}` (the game owner's style choice).
// Run it with `npm run lint`.
import babelParser from '@babel/eslint-parser'

// TypeScript 7 has no JavaScript API for ESLint's usual TypeScript reader, so Babel reads the
// files instead. Babel only needs to understand the syntax, which is all these rules look at.
// `plugins` names the syntax a kind of file may hold: .ts files can't hold JSX (there `<T>` starts a type).
const readWith = (plugins) => ({
  parser: babelParser,
  ecmaVersion: 'latest',
  sourceType: 'module',
  parserOptions: { requireConfigFile: false, babelOptions: { babelrc: false, configFile: false, parserOpts: { plugins } } },
})

// The arrow-style rules, the same for every kind of file.
const arrowRules = {
  // No `function name() {}`: write `const name = () => {}`.
  'func-style': ['error', 'expression'],
  // No `function () {}` passed to something else either: write `() => {}`.
  'prefer-arrow-callback': 'error',
  // And no `const name = function () {}`: that's an arrow too. (Class methods are fine.)
  'no-restricted-syntax': ['error', { selector: 'VariableDeclarator > FunctionExpression', message: 'Write this as an arrow: const name = () => ...' }],
}

export default [
  { ignores: ['dist/', 'node_modules/', '.wrangler/', 'public/', 'playwright-report/', 'test-results/', '**/*.d.ts'] },
  { files: ['**/*.ts'], languageOptions: readWith(['typescript']), rules: arrowRules },
  { files: ['**/*.tsx'], languageOptions: readWith(['typescript', 'jsx']), rules: arrowRules },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: readWith([]), rules: arrowRules },
]
