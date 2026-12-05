import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintPluginReact from 'eslint-plugin-react'
import eslintPluginReactHooks from 'eslint-plugin-react-hooks'
import eslintPluginReactRefresh from 'eslint-plugin-react-refresh'

export default tseslint.config(
  { ignores: ['**/node_modules', '**/dist', '**/out', '**/dist-web', 'tailwind.config.js'] },
  tseslint.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat['jsx-runtime'],
  {
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': eslintPluginReactHooks,
      'react-refresh': eslintPluginReactRefresh,
    },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      ...eslintPluginReactRefresh.configs.vite.rules,
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      'react/no-unknown-property': [
        'error',
        {
          // R3F props
          ignore: [
            'position',
            'args',
            'rotation',
            'intensity',
            'castShadow',
            'receiveShadow',
            'shadow-mapSize',
            'shadow-bias',
            'shadow-normalBias',
            'angle',
            'penumbra',
            'attach',
            'emissive',
            'emissiveIntensity',
            'metalness',
            'roughness',
            'transparent',
            'object',
            'attach',
            'args',
            'dispose',
            'map',
            'side',
            'toneMapped',
            'matrix',
            'matrixAutoUpdate',
            'visible',
          ],
        },
      ],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'react/prop-types': 'off',
    },
  },
  eslintConfigPrettier
)
