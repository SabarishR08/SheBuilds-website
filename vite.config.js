import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import sharp from 'sharp'
import { defineConfig, loadEnv } from 'vite'
import { SITE_URL } from './src/siteConfig.js'

// Fills %SITE_URL% (src/siteConfig.js) into index.html, and into the built robots.txt and
// sitemap.xml (files in public/ are copied as they are, so they're rewritten in dist after the
// build).
function siteUrl() {
  let outDir = 'dist'
  return {
    name: 'site-url',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
    async closeBundle() {
      for (const file of ['robots.txt', 'sitemap.xml']) {
        const target = path.join(outDir, file)
        const text = await readFile(target, 'utf8').catch(() => null)
        if (text !== null) await writeFile(target, text.replaceAll('%SITE_URL%', SITE_URL))
      }
    },
  }
}

// Reads intrinsic pixel dimensions for blog images so inline <img> elements reserve space (no CLS).
function blogImageSizes() {
  const virtualId = 'virtual:blog-image-sizes'
  const resolvedId = '\0' + virtualId
  const imageRe = /\.(jpe?g|png|webp|avif)$/i
  let imagesDir = path.resolve(process.cwd(), 'src/content/blogs/images')

  return {
    name: 'blog-image-sizes',
    configResolved(config) {
      imagesDir = path.resolve(config.root, 'src/content/blogs/images')
    },
    resolveId(id) {
      if (id === virtualId) return resolvedId
    },
    async load(id) {
      if (id !== resolvedId) return
      const sizes = {}
      const files = await readdir(imagesDir).catch(() => [])
      await Promise.all(
        files
          .filter((file) => imageRe.test(file))
          .map(async (file) => {
            try {
              const { width, height } = await sharp(path.join(imagesDir, file)).metadata()
              if (width && height) sizes[file] = { width, height }
            } catch {
              // Skip unreadable files; scripts/check-blogs.mjs reports invalid assets
            }
          }),
      )
      return `export default ${JSON.stringify(sizes)}`
    },
    configureServer(server) {
      server.watcher.add(imagesDir)
      const invalidate = (file) => {
        if (path.dirname(path.resolve(file)) !== imagesDir) return
        const mod = server.moduleGraph.getModuleById(resolvedId)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
      server.watcher.on('add', invalidate)
      server.watcher.on('change', invalidate)
      server.watcher.on('unlink', invalidate)
    },
  }
}

// Serves Vercel /api/* routes directly inside Vite dev so local dev shares the exact backend code
function localApiMiddleware() {
  return {
    name: 'local-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        try {
          const { default: apiHandler } = await server.ssrLoadModule('/api/index.js')
          await apiHandler(req, res)
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ success: false, error: err?.message || 'Dev API error' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [react(), tailwindcss(), siteUrl(), blogImageSizes(), localApiMiddleware()],
  }
})
