import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  build: { license: { fileName: 'licenses.md' } },
  plugins: [
    vue(),
    viteSingleFile(),
    {
      name: 'embed-license-notices',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const page = bundle['index.html']
          const licenses = bundle['licenses.md']
          if (page?.type !== 'asset' || licenses?.type !== 'asset') return
          const font = readFileSync(
            new URL('./src/assets/fusion-pixel-LICENSE.txt', import.meta.url),
            'utf8',
          )
          const misode = readFileSync(
            new URL('./src/assets/misode-LICENSE.txt', import.meta.url),
            'utf8',
          )
          const text = [licenses.source, font, misode]
            .join('\n\n')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
          page.source = String(page.source).replace(
            '</body>',
            () => '<template id="licenses">' + text + '</template>\n  </body>',
          )
          delete bundle['licenses.md']
        },
      },
    },
  ],
})
