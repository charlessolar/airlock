import { defineConfig } from 'vitest/config'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { copyFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), {
    name: 'portable-airlock', apply: 'build', enforce: 'post',
    closeBundle(){ copyFileSync('dist/index.html', 'play.html') }
  }],
  server: { host: '127.0.0.1', port: 5186, strictPort: true, hmr: false },
  build: { target: 'es2022', reportCompressedSize: false },
  test: { include: ['tests/**/*.test.ts'], coverage: {
    provider: 'v8', include: ['src/rules/**/*.ts'], thresholds: { lines: 70 }
  } }
})
