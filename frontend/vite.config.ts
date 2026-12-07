import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://127.0.0.1:8080'

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('origin')
            })
            proxy.on('error', (_err, _req, res) => {
              if ('writeHead' in res && !res.headersSent) {
                res.writeHead(503, {
                  'Content-Type': 'application/json; charset=utf-8',
                  'X-Proxy-Error': 'BACKEND_UNREACHABLE'
                })
                res.end(
                  JSON.stringify({
                    code: 'BACKEND_UNREACHABLE',
                    message: `无法连接到后端服务 (${backendTarget})，请确认已启动 backend/start.cmd`
                  })
                )
              }
            })
          }
        }
      }
    },
    preview: {
      host: '127.0.0.1',
      port: 4173
    }
  }
})
