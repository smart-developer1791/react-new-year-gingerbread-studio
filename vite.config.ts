import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import { build, defineConfig, type Plugin, type ResolvedConfig } from 'vite'
import { recipeProject } from './src/cookie/presets.ts'
import { runtimeName, scriptFile, startMarker } from './src/runtime/integration.ts'

function portableCookie(): Plugin {
  let config: ResolvedConfig
  let pending: Promise<string> | undefined

  async function compile() {
    const [license, result] = await Promise.all([
      readFile(resolve(config.root, 'LICENSE'), 'utf8'),
      build({
        root: config.root,
        mode: config.mode,
        configFile: false,
        publicDir: false,
        logLevel: 'error',
        build: {
          write: false,
          reportCompressedSize: false,
          lib: { entry: resolve(config.root, 'src/runtime/entry.ts'), name: runtimeName, formats: ['iife'] },
        },
      }),
    ])
    const output = Array.isArray(result) ? result[0] : result
    const chunk = 'output' in output ? output.output.find(asset => asset.type === 'chunk') : undefined
    if (!chunk) throw new Error('The standalone gingerbread cookie could not be built.')
    return '/*!\n' + license.trim() + '\n*/\n' + chunk.code + startMarker + JSON.stringify(recipeProject()) + ');\n'
  }

  return {
    name: 'standalone-new-year-gingerbread',
    configResolved(resolved) { config = resolved },
    configureServer(server) {
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(resolve(config.root, 'src') + sep)) pending = undefined
      })
      server.middlewares.use(async (request, response, next) => {
        if (request.url?.split('?')[0] !== config.base + scriptFile) { next(); return }
        try {
          pending ??= compile()
          response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
          response.setHeader('Cache-Control', 'no-cache')
          response.end(await pending)
        } catch (error) {
          pending = undefined
          next(error)
        }
      })
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: scriptFile, source: await compile() })
    },
  }
}

export default defineConfig({ plugins: [react(), portableCookie()], build: { license: true } })
