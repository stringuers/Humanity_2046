import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BrowserSession, sleep, startPreviewServer } from './cdp-harness.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = path.resolve(__dirname, '..')
const AUDIT_DIR = path.join(APP_DIR, 'audits', 'game-qa-698c4f5')
const SHOTS_DIR = path.join(AUDIT_DIR, 'screenshots')
const PORT = 5176
const BASE_URL = `http://127.0.0.1:${PORT}/`

async function startFrameSampler(page) {
  await page.evaluate(() => {
    window.__QA_FRAMES__ = []
    window.__QA_SAMPLING__ = true
    let last = performance.now()
    function tick(now) {
      if (!window.__QA_SAMPLING__) return
      window.__QA_FRAMES__.push(now - last)
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

async function stopFrameSampler(page) {
  return page.evaluate(() => {
    window.__QA_SAMPLING__ = false
    const deltas = (window.__QA_FRAMES__ || []).slice(1)
    if (!deltas.length) return { frames: 0, avgFps: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 }
    const totalMs = deltas.reduce((a, b) => a + b, 0)
    const sorted = [...deltas].sort((a, b) => a - b)
    const pct = (p) => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(2)
    const mem = performance.memory
      ? {
          usedMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2),
          totalMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(2),
        }
      : null
    return {
      frames: deltas.length,
      durationMs: Math.round(totalMs),
      avgFps: +((deltas.length / totalMs) * 1000).toFixed(1),
      p50Ms: pct(0.5),
      p95Ms: pct(0.95),
      p99Ms: pct(0.99),
      maxMs: +sorted[sorted.length - 1].toFixed(2),
      memory: mem,
      museumMetrics: window.__MUSEUM_METRICS__ || null,
    }
  })
}

async function dragCanvas(page, startX, startY, endX, endY, steps = 16) {
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: startX, y: startY, button: 'left', clickCount: 1 })
  for (let i = 1; i <= steps; i += 1) {
    const x = startX + ((endX - startX) * i) / steps
    const y = startY + ((endY - startY) * i) / steps
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 })
    await sleep(30)
  }
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: endX, y: endY, button: 'left', clickCount: 1 })
}

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true })
  const server = await startPreviewServer(APP_DIR, PORT)
  const browser = await BrowserSession.launch()
  const report = {
    timestamp: new Date().toISOString(),
    auditedCommit: '698c4f5557a4ffbb2fe2c4f8536ef12e5ed128c4',
    environment: {
      platform: `${os.platform()} ${os.release()} (${os.arch()})`,
      cpu: os.cpus()[0]?.model,
      cores: os.cpus().length,
      memoryGB: +(os.totalmem() / 1073741824).toFixed(1),
      node: process.version,
      browser: browser.versionInfo.Browser,
      webgl: null,
    },
    activeMovementPerformance: {},
    streamingAudit: {},
    viewpoints: [],
    consoleWarnings: [],
    consoleErrors: [],
    pageErrors: [],
  }

  try {
    // Desktop 1440x900 active playtest & architectural viewpoint sweep
    {
      const page = await browser.newPage({ width: 1440, height: 900 })
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      page.resetLogs()
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await sleep(500)

      report.environment.webgl = await page.evaluate(() => {
        const c = document.createElement('canvas')
        const gl = c.getContext('webgl2') || c.getContext('webgl')
        if (!gl) return null
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        return {
          version: gl.getParameter(gl.VERSION),
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        }
      })

      // V01: Entrance
      await page.screenshot(path.join(SHOTS_DIR, 'v01-entrance.png'))
      report.viewpoints.push('v01-entrance.png')

      // V02: Eye-level Central Hall
      await page.clickButtonByText('Enter the museum')
      await sleep(500)
      await page.screenshot(path.join(SHOTS_DIR, 'v02-central-hall-eye-level.png'))
      report.viewpoints.push('v02-central-hall-eye-level.png')

      // Active Performance 1: Continuous camera orbit drag in Hall
      await startFrameSampler(page)
      await dragCanvas(page, 720, 420, 320, 400, 20)
      await sleep(200)
      await dragCanvas(page, 320, 400, 960, 430, 20)
      await sleep(250)
      report.activeMovementPerformance.desktopHallOrbitDrag = await stopFrameSampler(page)

      // V08: Rotated Hall view (shows back/side doorway voids)
      await page.screenshot(path.join(SHOTS_DIR, 'v08-camera-orbit-rotated.png'))
      report.viewpoints.push('v08-camera-orbit-rotated.png')

      // Active Performance 2: Streaming transition Hall -> Collection Walk
      page.resetLogs()
      await startFrameSampler(page)
      const tCol = Date.now()
      await page.clickButtonByText('Enter the Collection Walk')
      await sleep(1900)
      report.activeMovementPerformance.desktopHallToCollectionStream = await stopFrameSampler(page)
      report.streamingAudit.collectionWalk = {
        elapsedMs: Date.now() - tCol,
        requests: page.getRequests().map((r) => ({ url: r.url.replace(BASE_URL, '/'), status: r.status, wireBytes: r.encodedDataLength })),
      }

      // V03: Chronological Corridor
      await page.screenshot(path.join(SHOTS_DIR, 'v03-chronological-corridor.png'))
      report.viewpoints.push('v03-chronological-corridor.png')

      // V04: Historical Exhibit (2007)
      await page.clickButtonByText('The Personal Interface')
      await sleep(1650)
      await page.screenshot(path.join(SHOTS_DIR, 'v04-historical-exhibit-2007.png'))
      report.viewpoints.push('v04-historical-exhibit-2007.png')

      // Active Performance 3: Rapid artifact-to-artifact transition to Future 2035
      await startFrameSampler(page)
      await page.clickSelector('button[aria-label="Collection"]')
      await sleep(250)
      await page.clickButtonByText('The Ocean Commons')
      await sleep(1700)
      report.activeMovementPerformance.desktopExhibitTo2035Transition = await stopFrameSampler(page)

      // V05: Future Exhibition (2035 — Ocean Commons)
      await page.screenshot(path.join(SHOTS_DIR, 'v05-future-exhibit-2035.png'))
      report.viewpoints.push('v05-future-exhibit-2035.png')

      // Close notice -> Hall -> Gallery 01 (V06)
      await page.clickSelector('.artifact-notice__close')
      await sleep(200)
      await page.clickButtonByText('Central Hall')
      await sleep(1650)

      page.resetLogs()
      await startFrameSampler(page)
      const tGal = Date.now()
      await page.clickButtonByText('Archive 01')
      await sleep(1800)
      report.activeMovementPerformance.desktopHallToGallery01Stream = await stopFrameSampler(page)
      report.streamingAudit.gallery01 = {
        elapsedMs: Date.now() - tGal,
        requests: page.getRequests().map((r) => ({ url: r.url.replace(BASE_URL, '/'), status: r.status, wireBytes: r.encodedDataLength })),
      }
      await page.screenshot(path.join(SHOTS_DIR, 'v06-gallery-passage.png'))
      report.viewpoints.push('v06-gallery-passage.png')

      // Back to Hall -> Forum (V07)
      await page.clickButtonByText('Central Hall')
      await sleep(1650)
      page.resetLogs()
      await startFrameSampler(page)
      const tFor = Date.now()
      await page.clickButtonByText('The Forum')
      await sleep(1800)
      report.activeMovementPerformance.desktopHallToForumStream = await stopFrameSampler(page)
      report.streamingAudit.forum = {
        elapsedMs: Date.now() - tFor,
        requests: page.getRequests().map((r) => ({ url: r.url.replace(BASE_URL, '/'), status: r.status, wireBytes: r.encodedDataLength })),
      }
      await page.screenshot(path.join(SHOTS_DIR, 'v07-forum-possibilities.png'))
      report.viewpoints.push('v07-forum-possibilities.png')

      report.consoleWarnings = [...new Set(page.consoleWarnings)]
      report.consoleErrors = [...new Set(page.consoleErrors)]
      report.pageErrors = [...new Set(page.pageErrors)]
      await page.close()
    }

    // Emulated Mobile 390x844 DPR 2 active transition test
    {
      const page = await browser.newPage({ width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 25000, label: 'Mobile ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(400)

      await startFrameSampler(page)
      await page.clickButtonByText('Enter the Collection Walk')
      await sleep(1900)
      report.activeMovementPerformance.mobileEmulatedHallToCollectionStream = await stopFrameSampler(page)
      await page.close()
    }

    const outPath = path.join(AUDIT_DIR, 'game-qa-performance.json')
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2))
    console.log(`Game QA capture complete -> ${outPath}`)
    console.log(JSON.stringify(report.activeMovementPerformance, null, 2))
    console.log('Warnings:', report.consoleWarnings)
    console.log('Errors:', report.consoleErrors, 'PageErrors:', report.pageErrors)
  } finally {
    await browser.close()
    await server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
