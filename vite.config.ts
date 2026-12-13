import { createServer, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { getLabsPrerenderTargets, getSeoConfig } from './src/lib/seo'

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Replace one <meta name|property="key"> in the shell, or add it before </head>. */
function setMeta(html: string, key: string, content: string) {
  const attr = key.startsWith('og:') || key.startsWith('article:') ? 'property' : 'name'
  const tag = `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`
  // Whitespace before the attribute name, not \b: inside a template literal \b is a backspace.
  const pattern = new RegExp(`<meta[^>]*?\\s(?:name|property)="${key.replace(/[.:]/g, '\\$&')}"[^>]*?/?>`, 's')
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `    ${tag}\n  </head>`)
}

/** Both development HTML and built route heads use the runtime SEO config. */
function pageHead(shell: string, page: string) {
  const cfg = getSeoConfig(page, '', 'labs')
  let html = shell.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(cfg.title)}</title>`)
  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${escapeAttr(cfg.canonical)}" />`,
  )
  // The hreflang alternates are self-referencing on a single-language site, so on a
  // sub-route they must name that route. Left as the shell's, every page told search
  // engines the English version of itself was the home page — the same claim the
  // canonical was making, in a second place.
  html = html.replace(
    /<link rel="alternate" hreflang="([^"]+)" href="[^"]*" \/>/g,
    (_m, lang) => `<link rel="alternate" hreflang="${lang}" href="${escapeAttr(cfg.canonical)}" />`,
  )
  const tags: Record<string, string> = {
    description: cfg.description,
    robots: cfg.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large',
    'og:title': cfg.title,
    'og:description': cfg.description,
    'og:type': cfg.type,
    'og:url': cfg.canonical,
    'og:image': cfg.image,
    'og:image:width': String(cfg.imageWidth),
    'og:image:height': String(cfg.imageHeight),
    'og:image:alt': cfg.imageAlt,
    'og:site_name': cfg.siteName,
    'twitter:title': cfg.title,
    'twitter:description': cfg.description,
    'twitter:image': cfg.image,
    'twitter:image:alt': cfg.imageAlt,
  }
  if (cfg.keywords) tags.keywords = cfg.keywords
  if (cfg.author) tags.author = cfg.author
  for (const [key, value] of Object.entries(tags)) html = setMeta(html, key, value)
  // data-seo-jsonld marks them so Seo.tsx replaces rather than duplicates them on mount.
  const jsonLd = cfg.jsonLd
    .map((entry) => `    <script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(entry).replace(/</g, '\\u003c')}</script>`)
    .join('\n')
  html = html.replace(/\s*<script type="application\/ld\+json" data-seo-jsonld="true">[\s\S]*?<\/script>/g, '')
  if (jsonLd) html = html.replace('</head>', `${jsonLd}\n  </head>`)
  return html
}

/** Render page components at build time; createRoot replaces them when JS runs. */
function prerenderShells(): Plugin {
  let outDir = 'dist'
  let building = false
  // The preview renderer resolves imported images to /src URLs. Match those
  // to the same content-hashed files the browser build actually shipped.
  const assetUrls = new Map<string, string>()
  return {
    name: 'labs-prerender-shells',
    configResolved(config) { outDir = config.build.outDir; building = config.command === 'build' },
    transformIndexHtml(html) { return pageHead(html, 'labs') },
    generateBundle(_, bundle) {
      assetUrls.clear()
      for (const file of Object.values(bundle)) {
        if (file.type !== 'asset') continue
        for (const original of file.originalFileNames) {
          const name = path.relative(import.meta.dirname, path.resolve(import.meta.dirname, original))
          assetUrls.set('/' + name.split(path.sep).join('/'), '/' + file.fileName)
        }
      }
    },
    async closeBundle() {
      if (!building) return
      const root = path.resolve(import.meta.dirname, outDir)
      const shell = readFileSync(path.join(root, 'index.html'), 'utf8')
      const resolveImages = (markup: string, page: string) => markup.replace(/\b(src|href)="(\/src\/[^"]+)"/g, (_, attribute: string, src: string) => {
        const url = assetUrls.get(src)
        if (!url) throw new Error(`Missing built image for ${src} on ${page}`)
        return `${attribute}="${escapeAttr(url)}"`
      })
      // The error page stays standalone, including for visits without JavaScript.
      const errorPage = path.join(root, '404.html')
      writeFileSync(errorPage, resolveImages(readFileSync(errorPage, 'utf8'), '/404.html'))
      // An isolated Vite module runner transforms TSX and resolves the site's alias.
      // It never listens on a network port and always closes on render failure.
      const renderer = await createServer({
        configFile: false,
        root: import.meta.dirname,
        plugins: [react()],
        resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
        server: { middlewareMode: true, watch: null, hmr: false },
        appType: 'custom',
      })
      try {
        const { renderRoute } = await renderer.ssrLoadModule('/src/prerender.tsx')
        const targets = [{ path: '/', page: 'labs' }, ...getLabsPrerenderTargets()]
        for (const target of targets) {
          let html = pageHead(shell, target.page)
          if (!html.includes('<!--route-body-->')) throw new Error('Missing route body marker')
          const body: string = renderRoute(target.page)
          const resolved = resolveImages(body, target.path)
          html = html.replace('<!--route-body-->', () => resolved)
          const dir = path.join(root, target.path.replace(/^\//, ''))
          mkdirSync(dir, { recursive: true })
          writeFileSync(path.join(dir, 'index.html'), html)
        }
        this.info(`labs-prerender-shells: ${targets.length} complete route bodies and heads written`)
      } finally { await renderer.close() }
    },
  }
}

// Vite otherwise falls back to the homepage for extensionless URLs, hiding
// the actual prerendered pages and replacing the 404 with a successful response.
function staticPreview(): Plugin {
  return {
    name: 'labs-static-preview',
    config(_, { isPreview }) {
      if (isPreview) return { appType: 'mpa' }
    },
    configurePreviewServer({ config, middlewares }) {
      const routes = JSON.parse(readFileSync(path.join(config.root, 'vercel.json'), 'utf8'))
      const pages = new Map<string, string>()
      for (const { source, destination } of routes.rewrites) {
        if (!source.includes(':') && destination.endsWith('.html')) pages.set(source, destination)
      }
      const missing = readFileSync(path.resolve(config.root, config.build.outDir, '404.html'))
      middlewares.use((req, _res, next) => {
        if (req.url && (req.method === 'GET' || req.method === 'HEAD')) {
          const [pathname] = req.url.split('?', 1)
          const target = pages.get(pathname)
          if (target) req.url = target + req.url.slice(pathname.length)
        }
        next()
      })
      // This hook runs after Vite has had a chance to serve real files.
      return () => {
        middlewares.use((req, res, next) => {
          if (!req.headers.accept?.includes('text/html') ||
              (req.method !== 'GET' && req.method !== 'HEAD')) return next()
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(req.method === 'HEAD' ? undefined : missing)
        })
      }
    },
  }
}

export default defineConfig({
  // Every static route uses the entry HTML. Include the page styles there so
  // the prerendered fallback also works before or without the lazy JS chunks.
  build: { cssCodeSplit: false },
  plugins: [react(), prerenderShells(), staticPreview()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
})
