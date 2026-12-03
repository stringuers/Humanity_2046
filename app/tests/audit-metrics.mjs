import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BrowserSession, sleep, startPreviewServer } from './cdp-harness.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = path.resolve(__dirname, '..')
const AUDIT_DIR = path.join(APP_DIR, 'audits', 'baseline-698c4f5')
const SHOTS_DIR = path.join(AUDIT_DIR, 'screenshots')
const PORT = 5176
const BASE_URL = `http://127.0.0.1:${PORT}/`

function summarizeNetwork(requests) {
  const buckets = { js: 0, css: 0, fonts: 0, glb: 0, olive: 0, other: 0 }
  let totalWireBytes = 0
  let cachedCount = 0
  let swCount = 0
  const items = []

  for (const r of requests) {
    if (r.url.startsWith('data:') || r.url.startsWith('blob:')) continue
    const bytes = r.encodedDataLength || 0
    totalWireBytes += bytes
    if (r.fromDiskCache) cachedCount += 1
    if (r.fromServiceWorker) swCount += 1

    const u = r.url.toLowerCase()
    let cat = 'other'
    if (u.endsWith('.glb')) cat = 'glb'
    else if (u.includes('/models/olive/')) cat = 'olive'
    else if (u.endsWith('.js') || u.endsWith('.mjs')) cat = 'js'
    else if (u.endsWith('.css')) cat = 'css'
    else if (u.endsWith('.woff2') || u.endsWith('.woff')) cat = 'fonts'
    buckets[cat] += bytes
    items.push({
      url: r.url.replace(BASE_URL, '/'),
      status: r.status,
      wireBytes: bytes,
      fromDiskCache: r.fromDiskCache,
      fromServiceWorker: r.fromServiceWorker,
      failed: r.failed,
      cat,
    })
  }
  return {
    requestCount: items.length,
    totalWireBytes,
    cachedCount,
    swCount,
    buckets,
    items,
  }
}

async function measureFps(page, durationMs = 2500) {
  return page.evaluate((ms) => new Promise((resolve) => {
    const deltas = []
    let last = performance.now()
    const start = last
    function tick(now) {
      deltas.push(now - last)
      last = now
      if (now - start < ms) {
        requestAnimationFrame(tick)
      } else {
        const totalMs = now - start
        const fps = (deltas.length / totalMs) * 1000
        const sorted = [...deltas].sort((a, b) => a - b)
        const p95FrameMs = sorted[Math.floor(sorted.length * 0.95)] || 0
        const maxFrameMs = sorted[sorted.length - 1] || 0
        const mem = performance.memory
          ? {
              usedMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2),
              totalMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(2),
            }
          : null
        resolve({
          frames: deltas.length,
          durationMs: Math.round(totalMs),
          avgFps: +fps.toFixed(1),
          p95FrameMs: +p95FrameMs.toFixed(1),
          maxFrameMs: +maxFrameMs.toFixed(1),
          memory: mem,
          museumMetrics: window.__MUSEUM_METRICS__ || null,
        })
      }
    }
    requestAnimationFrame(tick)
  }), durationMs)
}

async function runDomA11yAudit(page, label, checkTouchTargets = false) {
  return page.evaluate((auditLabel, checkTouch) => {
    const probeCanvas = document.createElement('canvas')
    probeCanvas.width = 1
    probeCanvas.height = 1
    const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true })
    function parseCssColor(str) {
      if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return null
      probeCtx.clearRect(0, 0, 1, 1)
      probeCtx.fillStyle = '#000000'
      probeCtx.fillStyle = str
      probeCtx.fillRect(0, 0, 1, 1)
      const [r, g, b, aByte] = probeCtx.getImageData(0, 0, 1, 1).data
      return { r, g, b, a: aByte / 255 }
    }
    function blend(fg, bg) {
      const a = fg.a
      return {
        r: Math.round(fg.r * a + bg.r * (1 - a)),
        g: Math.round(fg.g * a + bg.g * (1 - a)),
        b: Math.round(fg.b * a + bg.b * (1 - a)),
        a: 1,
      }
    }
    function relLum({ r, g, b }) {
      const s = [r, g, b].map((v) => {
        const c = v / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]
    }
    function contrast(c1, c2) {
      const l1 = relLum(c1)
      const l2 = relLum(c2)
      return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2)
    }
    function effectiveBg(el) {
      const layers = []
      let cur = el
      while (cur && cur !== document.documentElement) {
        const bg = parseCssColor(getComputedStyle(cur).backgroundColor)
        if (bg && bg.a > 0) layers.push(bg)
        cur = cur.parentElement
      }
      let out = { r: 244, g: 239, b: 228, a: 1 } // ivory fallback
      for (let i = layers.length - 1; i >= 0; i -= 1) out = blend(layers[i], out)
      return out
    }
    function isVisible(el) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }

    const mains = document.querySelectorAll('main').length
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .filter(isVisible)
      .map((h) => ({ tag: h.tagName, text: (h.textContent || '').trim().slice(0, 60) }))

    const interactive = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="switch"]')]
      .filter(isVisible)

    const missingNames = []
    const smallTouchTargets = []
    for (const el of interactive) {
      const name = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent || '').trim()
      if (!name) missingNames.push(el.outerHTML.slice(0, 120))
      if (checkTouch) {
        const r = el.getBoundingClientRect()
        if (r.width < 44 || r.height < 44) {
          smallTouchTargets.push({
            selector: el.className || el.tagName,
            text: name.slice(0, 40),
            width: Math.round(r.width),
            height: Math.round(r.height),
          })
        }
      }
    }

    const contrastIssues = []
    const textEls = [...document.querySelectorAll('h1,h2,h3,p,span,small,strong,button,a,code,label')].filter(isVisible)
    for (const el of textEls) {
      const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim()
      if (!ownText) continue
      const style = getComputedStyle(el)
      const fg = parseCssColor(style.color)
      if (!fg) continue
      const bg = effectiveBg(el)
      const ratio = contrast(blend(fg, bg), bg)
      const fontSize = parseFloat(style.fontSize)
      const isBold = parseInt(style.fontWeight, 10) >= 700
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && isBold)
      const minRequired = isLarge ? 3.0 : 4.5
      if (ratio < minRequired) {
        contrastIssues.push({
          text: ownText.slice(0, 50),
          className: typeof el.className === 'string' ? el.className : '',
          fontSize: Math.round(fontSize),
          ratio,
          minRequired,
          fg: style.color,
          bg: `rgb(${bg.r},${bg.g},${bg.b})`,
        })
      }
    }

    const horizontalOverflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)

    return {
      label: auditLabel,
      landmarks: { mainCount: mains, nestedMain: mains > 1 },
      headings,
      interactiveCount: interactive.length,
      missingNames,
      smallTouchTargets,
      contrastIssues,
      horizontalOverflowPx,
    }
  }, label, checkTouchTargets)
}

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true })
  const server = await startPreviewServer(APP_DIR, PORT)
  const browser = await BrowserSession.launch()
  const report = {
    timestamp: new Date().toISOString(),
    environment: {
      platform: `${os.platform()} ${os.release()} (${os.arch()})`,
      cpu: os.cpus()[0]?.model,
      cores: os.cpus().length,
      memoryGB: +(os.totalmem() / 1073741824).toFixed(1),
      node: process.version,
      browser: browser.versionInfo.Browser,
      userAgent: browser.versionInfo['User-Agent'],
      webgl: null,
    },
    network: {},
    performance: {},
    accessibility: [],
    keyboardAudit: {},
    consoleErrors: {},
    screenshots: [],
  }

  try {
    // 1. Cold 2D Direct Entry (?mode=2d)
    {
      const page = await browser.newPage({ width: 1440, height: 900 })
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      page.resetLogs()
      const t0 = Date.now()
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D load' })
      const loadMs = Date.now() - t0
      await sleep(500)
      report.network.cold2d = { loadMs, ...summarizeNetwork(page.getRequests()) }
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-2d-hall', false))
      await page.screenshot(path.join(SHOTS_DIR, '10-desktop-2d-mode.png'))
      report.screenshots.push('10-desktop-2d-mode.png')
      report.consoleErrors.cold2d = { consoleErrors: page.consoleErrors, consoleWarnings: page.consoleWarnings, pageErrors: page.pageErrors }
      await page.close()
    }

    // 2. Cold 3D Desktop Journey + Performance + Screenshots + A11y + Keyboard
    {
      const page = await browser.newPage({ width: 1440, height: 900 })
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      page.resetLogs()
      const t0 = Date.now()
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 25000, label: 'Hall ready' })
      const sceneReadyMs = Date.now() - t0
      await sleep(1200)

      report.environment.webgl = await page.evaluate(() => {
        const c = document.createElement('canvas')
        const gl = c.getContext('webgl2') || c.getContext('webgl')
        if (!gl) return null
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        return {
          version: gl.getParameter(gl.VERSION),
          vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        }
      })

      report.network.cold3dHall = { sceneReadyMs, ...summarizeNetwork(page.getRequests()) }
      await page.screenshot(path.join(SHOTS_DIR, '01-desktop-welcome.png'))
      report.screenshots.push('01-desktop-welcome.png')
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-3d-welcome', false))

      // Keyboard Tab test from welcome screen (check skip-link and focus restoration)
      await page.pressKey('Tab')
      const firstFocused = await page.evaluate(() => ({
        tag: document.activeElement?.tagName,
        className: document.activeElement?.className,
        text: document.activeElement?.textContent?.trim(),
      }))

      // Enter museum
      await page.clickButtonByText('Enter the museum')
      await sleep(600)
      await page.screenshot(path.join(SHOTS_DIR, '02-desktop-central-hall.png'))
      report.screenshots.push('02-desktop-central-hall.png')
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-3d-hall', false))
      report.performance.desktopHallIdle = await measureFps(page, 2500)

      // Map modal keyboard/focus test + screenshot
      await page.evaluate(() => document.querySelector('button[aria-label="Map"]').focus())
      await page.clickSelector('button[aria-label="Map"]')
      await sleep(400)
      const mapFocusInside = await page.evaluate(() => Boolean(document.querySelector('.museum-modal')?.contains(document.activeElement)))
      await page.screenshot(path.join(SHOTS_DIR, '08-desktop-map-modal.png'))
      report.screenshots.push('08-desktop-map-modal.png')
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-map-modal', false))
      await page.pressKey('Escape')
      await sleep(300)
      const mapFocusRestored = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Map')

      // Timeline modal screenshot + a11y
      await page.clickSelector('.integrity-pill')
      await sleep(400)
      await page.screenshot(path.join(SHOTS_DIR, '09-desktop-timeline-modal.png'))
      report.screenshots.push('09-desktop-timeline-modal.png')
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-timeline-modal', false))
      await page.pressKey('Escape')
      await sleep(250)

      // Travel to Collection Walk & measure incremental transfer + active FPS
      page.resetLogs()
      const tCol = Date.now()
      await page.clickButtonByText('Enter the Collection Walk')
      const activeColFps = await measureFps(page, 2200)
      await sleep(500)
      report.network.navCollection = { elapsedMs: Date.now() - tCol, ...summarizeNetwork(page.getRequests()) }
      report.performance.desktopCollectionActive = activeColFps
      await page.screenshot(path.join(SHOTS_DIR, '03-desktop-collection-walk.png'))
      report.screenshots.push('03-desktop-collection-walk.png')

      // Open Artifact Notice (2007) -> screenshot + a11y + Escape focus test
      await page.clickButtonByText('The Personal Interface')
      await sleep(1600)
      await page.screenshot(path.join(SHOTS_DIR, '04-desktop-artifact-notice.png'))
      report.screenshots.push('04-desktop-artifact-notice.png')
      report.accessibility.push(await runDomA11yAudit(page, 'desktop-artifact-notice', false))
      // Blur notice and test if Escape still closes ArtifactNotice
      await page.evaluate(() => document.activeElement?.blur?.())
      await page.pressKey('Escape')
      await sleep(250)
      const artifactClosedWhenBlurred = await page.evaluate(() => !document.querySelector('.artifact-notice'))
      if (!artifactClosedWhenBlurred) {
        await page.clickSelector('.artifact-notice__close')
        await sleep(200)
      }

      report.keyboardAudit = {
        firstTabElement: firstFocused,
        mapDialogMovesFocusInside: mapFocusInside,
        mapDialogRestoresFocusOnEscape: mapFocusRestored,
        artifactNoticeClosesOnEscapeWhenUnfocused: artifactClosedWhenBlurred,
      }

      // Return to Hall -> Gallery 01
      await page.clickButtonByText('Central Hall')
      await sleep(1600)
      page.resetLogs()
      const tGal = Date.now()
      await page.clickButtonByText('Archive 01')
      await sleep(1800)
      report.network.navGallery01 = { elapsedMs: Date.now() - tGal, ...summarizeNetwork(page.getRequests()) }
      report.performance.desktopGallery01 = await measureFps(page, 2000)
      await page.screenshot(path.join(SHOTS_DIR, '05-desktop-gallery-01.png'))
      report.screenshots.push('05-desktop-gallery-01.png')

      await page.clickButtonByText('Approach the incomplete memory')
      await sleep(350)
      await page.screenshot(path.join(SHOTS_DIR, '06-desktop-gallery-modal.png'))
      report.screenshots.push('06-desktop-gallery-modal.png')
      await page.clickButtonByText('Return to Central Hall')
      await sleep(1600)

      // Travel to Forum
      page.resetLogs()
      const tFor = Date.now()
      await page.clickButtonByText('The Forum')
      await sleep(1800)
      report.network.navForum = { elapsedMs: Date.now() - tFor, ...summarizeNetwork(page.getRequests()) }
      report.performance.desktopForum = await measureFps(page, 2000)
      await page.screenshot(path.join(SHOTS_DIR, '07-desktop-forum.png'))
      report.screenshots.push('07-desktop-forum.png')

      // Warm-cache reload check (re-enable browser cache & SW)
      await page.send('Network.setBypassServiceWorker', { bypass: false })
      page.resetLogs()
      const tWarm = Date.now()
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Warm reload ready' })
      await sleep(600)
      report.network.warm3dHall = { sceneReadyMs: Date.now() - tWarm, ...summarizeNetwork(page.getRequests()) }
      report.consoleErrors.desktop3d = { consoleErrors: page.consoleErrors, consoleWarnings: page.consoleWarnings, pageErrors: page.pageErrors }
      await page.close()
    }

    // 3. Reduced Motion FPS & behavior
    {
      const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Reduced motion ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(600)
      report.performance.desktopReducedMotionIdle = await measureFps(page, 2000)
      await page.close()
    }

    // 4. Mobile 390x844 (DPR 2, touch) Audit + Screenshots
    {
      const page = await browser.newPage({ width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 25000, label: 'Mobile ready' })
      await sleep(800)
      await page.screenshot(path.join(SHOTS_DIR, '11-mobile-welcome.png'))
      report.screenshots.push('11-mobile-welcome.png')
      report.accessibility.push(await runDomA11yAudit(page, 'mobile-3d-welcome', true))
      report.performance.mobileHallIdle = await measureFps(page, 2500)

      await page.clickButtonByText('Enter the museum')
      await sleep(500)
      // Enable Guided mode via Settings (Guide icon hidden on mobile)
      await page.clickSelector('button[aria-label="Visit preferences"]')
      await sleep(300)
      await page.clickButtonByText('Guided suggestions')
      await page.clickSelector('.modal-close')
      await sleep(400)
      await page.screenshot(path.join(SHOTS_DIR, '12-mobile-guided-overlap.png'))
      report.screenshots.push('12-mobile-guided-overlap.png')

      // Mobile Map modal (check touch targets!)
      await page.clickSelector('button[aria-label="Map"]')
      await sleep(350)
      await page.screenshot(path.join(SHOTS_DIR, '14-mobile-map-modal.png'))
      report.screenshots.push('14-mobile-map-modal.png')
      report.accessibility.push(await runDomA11yAudit(page, 'mobile-map-modal', true))
      await page.pressKey('Escape')
      await sleep(250)

      // Open artifact on mobile via Guided chip
      await page.clickSelector('.guided-next')
      await sleep(1700)
      await page.screenshot(path.join(SHOTS_DIR, '13-mobile-artifact-notice.png'))
      report.screenshots.push('13-mobile-artifact-notice.png')
      report.accessibility.push(await runDomA11yAudit(page, 'mobile-artifact-notice', true))

      // Switch to 2D on mobile
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: 'Mobile 2D' })
      await sleep(400)
      await page.screenshot(path.join(SHOTS_DIR, '15-mobile-2d-mode.png'))
      report.screenshots.push('15-mobile-2d-mode.png')
      report.accessibility.push(await runDomA11yAudit(page, 'mobile-2d-hall', true))
      report.consoleErrors.mobile = { consoleErrors: page.consoleErrors, pageErrors: page.pageErrors }
      await page.close()
    }

    // 5. WebGL Disabled Fallback Screenshot
    {
      const page = await browser.newPage({ width: 1440, height: 900 })
      await page.clearCacheAndStorage(BASE_URL)
      await page.addInitScript(`
        const origGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
          return origGetContext.call(this, type, ...args);
        };
      `)
      await page.goto(BASE_URL)
      await sleep(1200)
      await page.screenshot(path.join(SHOTS_DIR, '16-desktop-webgl-fallback.png'))
      report.screenshots.push('16-desktop-webgl-fallback.png')
      await page.close()
    }

    const outPath = path.join(AUDIT_DIR, 'metrics-and-a11y.json')
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2))
    console.log(`Audit complete -> ${outPath}`)
    console.log('Environment:', JSON.stringify(report.environment))
    console.log('Cold 2D:', JSON.stringify({ ...report.network.cold2d, items: undefined }))
    console.log('Cold 3D Hall:', JSON.stringify({ ...report.network.cold3dHall, items: undefined }))
    console.log('Warm 3D Hall:', JSON.stringify({ ...report.network.warm3dHall, items: undefined }))
    console.log('Nav Collection:', JSON.stringify({ ...report.network.navCollection, items: undefined }))
    console.log('Nav Gallery 01:', JSON.stringify({ ...report.network.navGallery01, items: undefined }))
    console.log('Nav Forum:', JSON.stringify({ ...report.network.navForum, items: undefined }))
    console.log('Performance:', JSON.stringify(report.performance))
    console.log('Keyboard:', JSON.stringify(report.keyboardAudit))
  } finally {
    await browser.close()
    await server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
