import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'plugins/index': 'src/plugins/index.ts',
    'widgets/index': 'src/widgets/index-export.ts',
    'utils/index': 'src/utils/index-export.ts'
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  minify: false,
  splitting: false,
  treeshake: true,
  external: ['@oxog/types', '@oxog/emitter', '@oxog/plugin', '@oxog/pigment']
})
