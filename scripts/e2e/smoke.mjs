/**
 * BilTAG Chrome CDP E2E Duman Testi & 3D Performans Ölçümü (T-30, T-32)
 * Playwright olmadan Node 24 yerleşik WebSocket + Chrome DevTools Protocol kullanır.
 */
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const CHROME_BIN =
  process.env.CHROME_BIN ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 4174
const BASE_URL = `http://127.0.0.1:${PORT}`

const ROUTES = [
  '/',
  '/map',
  '/area/room',
  '/area/kitchen',
  '/area/transit',
  '/area/school',
  '/area/library',
  '/area/cafe',
  '/area/pizzeria',
  '/area/market',
  '/area/gym',
  '/area/pharmacy',
  '/leaderboard',
  '/wardrobe',
  '/teacher',
  '/temalar',
  '/profil',
]

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {
      // retry
    }
    await delay(250)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.nextId = 1
    this.pending = new Map()
    this.events = []
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data))
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      } else if (msg.method) {
        this.events.push(msg)
      }
    })
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Runtime evaluation error')
    }
    return res.result?.value
  }

  drainErrors() {
    const errs = []
    for (const ev of this.events) {
      if (ev.method === 'Runtime.exceptionThrown') {
        errs.push(ev.params?.exceptionDetails?.text || 'Uncaught exception')
      } else if (
        ev.method === 'Runtime.consoleAPICalled' &&
        ev.params?.type === 'error'
      ) {
        const text = (ev.params.args || [])
          .map((a) => a.value ?? a.description ?? '')
          .join(' ')
        errs.push(text || 'console.error')
      }
    }
    this.events.length = 0
    return errs
  }

  close() {
    this.ws.close()
  }
}

async function launchChrome(cdpPort, extraArgs = []) {
  const userDir = `/tmp/biltag-cdp-${cdpPort}`
  rmSync(userDir, { recursive: true, force: true })
  const proc = spawn(
    CHROME_BIN,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,800',
      ...extraArgs,
      'about:blank',
    ],
    { stdio: 'ignore' },
  )

  await waitForHttp(`http://127.0.0.1:${cdpPort}/json/version`, 15000)
  const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json()
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0]
  const client = new CdpClient(pageTarget.webSocketDebuggerUrl)
  await client.connect()
  await client.send('Page.enable')
  await client.send('Runtime.enable')
  return { proc, client, userDir }
}

async function checkEmulatorRunning() {
  try {
    const res = await fetch('http://127.0.0.1:9000/.json', {
      signal: AbortSignal.timeout(1200),
    })
    return res.ok || res.status < 500
  } catch {
    return false
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.webmanifest': 'application/manifest+json',
}

function startDistServer(port) {
  const distDir = resolve('dist')
  const indexHtml = readFileSync(join(distDir, 'index.html'))
  const server = createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0]
    const cleanPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '')
    const candidate = resolve(distDir, cleanPath)
    if (
      candidate.startsWith(distDir) &&
      existsSync(candidate) &&
      statSync(candidate).isFile()
    ) {
      const ext = extname(candidate)
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
      res.end(readFileSync(candidate))
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(indexHtml)
  })
  return new Promise((resolvePromise) => {
    server.listen(port, '127.0.0.1', () => resolvePromise(server))
  })
}

async function main() {
  mkdirSync('scripts/e2e', { recursive: true })
  const server = await startDistServer(PORT)

  let chrome1
  let chrome2
  try {
    await waitForHttp(BASE_URL, 5000)
    chrome1 = await launchChrome(9229)

    const routeResults = []
    for (const route of ROUTES) {
      chrome1.client.drainErrors()
      await chrome1.client.send('Page.navigate', { url: `${BASE_URL}${route}` })
      await delay(1100)
      const state = await chrome1.client.eval(`(() => {
        const root = document.querySelector('#root');
        const textLen = (root?.innerText || '').trim().length;
        const hasCanvas = Boolean(document.querySelector('canvas'));
        const hasLiteImg = Boolean(document.querySelector('img'));
        return { textLen, hasCanvas, hasLiteImg, url: location.pathname };
      })()`)
      const errors = chrome1.client.drainErrors().filter(
        (e) => !e.includes('Failed to load resource: the server responded with a status of 404'),
      )
      routeResults.push({
        route,
        ok: state.textLen > 0 && errors.length === 0,
        textLen: state.textLen,
        hasCanvas: state.hasCanvas,
        hasLiteImg: state.hasLiteImg,
        errors,
      })
    }

    // T-32: Measure FPS on /area/room (with 3D scene)
    await chrome1.client.send('Page.navigate', { url: `${BASE_URL}/area/room` })
    await delay(1500)
    const fpsResult = await chrome1.client.eval(`new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      function tick(now) {
        frames++;
        if (now - start >= 2000) {
          const fps = Math.round((frames * 1000) / (now - start));
          const canvasCount = document.querySelectorAll('canvas').length;
          resolve({ fps, frames, canvasCount });
          return;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })`)

    // T-30: --disable-gpu Lite mode fallback check
    chrome2 = await launchChrome(9230, ['--disable-gpu', '--disable-webgl'])
    await chrome2.client.send('Page.navigate', { url: `${BASE_URL}/area/room` })
    await delay(1400)
    const gpuDisabledState = await chrome2.client.eval(`(() => {
      const glTest = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      return {
        webglAvailable: Boolean(glTest),
        hasCanvas: Boolean(document.querySelector('canvas')),
        textLen: (document.querySelector('#root')?.innerText || '').trim().length,
      };
    })()`)

    const emulatorAvailable = await checkEmulatorRunning()

    const lines = [
      '# BilTAG E2E Duman Testi & 3D Performans Raporu (T-30, T-32)',
      '',
      `- Tarih: ${new Date().toISOString()}`,
      `- Hedef URL: ${BASE_URL}`,
      `- Toplam Rota: ${routeResults.length} · Başarılı: ${routeResults.filter((r) => r.ok).length}`,
      '',
      '## 1. Rota Duman Testi (T-30)',
      '',
      '| Rota | Durum | Metin Uzunluğu | Canvas | Hata |',
      '| :--- | :--- | :---: | :---: | :--- |',
      ...routeResults.map(
        (r) =>
          `| \`${r.route}\` | ${r.ok ? '✅ OK' : '❌ HATA'} | ${r.textLen} | ${r.hasCanvas ? 'Evet' : 'Hayır'} | ${r.errors.length === 0 ? 'Yok' : r.errors.join('; ')} |`,
      ),
      '',
      '## 2. 3D Performans Ölçümü (T-32)',
      '',
      `- Sahne: \`/area/room\``,
      `- Ölçülen Ortalama FPS (2 sn): **${fpsResult.fps} FPS** (${fpsResult.frames} kare, ${fpsResult.canvasCount} Canvas)`,
      `- Hedef Bütçe (≥ 40 FPS): ${fpsResult.fps >= 40 ? '✅ Hedefin üzerinde' : '⚠️ Optimizasyon gerekli'}`,
      '',
      '## 3. `--disable-gpu` & Emülatör Kontrolleri',
      '',
      `- \`--disable-gpu --disable-webgl\` ile \`/area/room\`: WebGL=${gpuDisabledState.webglAvailable ? 'Açık' : 'Kapalı'}, Canvas=${gpuDisabledState.hasCanvas ? 'Evet' : 'Hayır (2D Hafif Mod)'}, Sayfa Metin=${gpuDisabledState.textLen} karakter (${gpuDisabledState.textLen > 0 && !gpuDisabledState.hasCanvas ? '✅ Hafif Mod aktif' : '⚠️ kontrol et'})`,
      `- Yerel Firebase Emülatörü (Düello 2-istemci akışı): ${emulatorAvailable ? 'Çalışıyor' : '⏭️ ATLANDI (yerel emülatör çalışmıyor)'}`,
      '',
    ]

    writeFileSync('scripts/e2e/report.md', lines.join('\n'), 'utf8')
    console.log('E2E report written to scripts/e2e/report.md')
    console.log(`Routes OK: ${routeResults.filter((r) => r.ok).length}/${routeResults.length} | FPS: ${fpsResult.fps}`)
  } finally {
    chrome1?.client?.close()
    chrome1?.proc?.kill('SIGKILL')
    if (chrome1?.userDir) rmSync(chrome1.userDir, { recursive: true, force: true })
    chrome2?.client?.close()
    chrome2?.proc?.kill('SIGKILL')
    if (chrome2?.userDir) rmSync(chrome2.userDir, { recursive: true, force: true })
    server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
