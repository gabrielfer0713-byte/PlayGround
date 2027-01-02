#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"
export CAPTURE_URL CAPTURE_DIR

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

/usr/bin/time -p node --input-type=module - <<'NODE'
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const url = process.env.CAPTURE_URL;
const outputDir = resolve(process.env.CAPTURE_DIR);
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
if (process.platform === 'linux') {
  const display = readFileSync(join(runtime, 'display'), 'utf8').trim();
  process.env.DISPLAY ||= `:${display}`;
}

const NAVIGATION_TIMEOUT = 120000;
const RENDER_TIMEOUT = 120000;
const SCREENSHOT_TIMEOUT = 120000;
const TRANSIENT_HTTP = new Set([408, 429, 500, 502, 503, 504]);
const VIEWS = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: 'mobile', width: 390, height: 844, mobile: true },
];

// Software WebGL on this worker is slow. Pace animation frames, disable
// antialiasing, and let the page finish queued GPU work before screenshotting.
function paceFrames() {
  const request = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const pending = new Map();
  const contexts = new Set();
  const held = new Set();
  let count = 0;
  let gap = 0;
  let holding = document.readyState !== 'complete';
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const webgl = /webgl/.test(String(args[0]));
    if (webgl) args[1] = { ...args[1], antialias: false };
    const context = getContext.apply(this, args);
    if (context && webgl) contexts.add(context);
    return context;
  };
  const gpu = navigator.gpu;
  const requestAdapter = gpu?.requestAdapter;
  if (requestAdapter) gpu.requestAdapter = (...args) => {
    window.__omgithubWebGpu = true;
    return requestAdapter.apply(gpu, args);
  };
  const settle = () => {
    for (const gl of contexts) {
      try { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
      catch { contexts.delete(gl); }
    }
  };
  window.__omgithubHoldFrames = (on) => {
    holding = on;
    if (on) return settle();
    for (const draw of held) draw();
    held.clear();
  };
  if (holding) window.addEventListener('load', () => setTimeout(() => window.__omgithubHoldFrames(false), 0), { once: true });
  window.requestAnimationFrame = (callback) => {
    const id = ++count;
    const draw = () => {
      if (holding) {
        held.add(draw);
        pending.set(id, { draw });
        return;
      }
      pending.set(id, {
        frame: request((time) => {
          if (holding) return draw();
          pending.delete(id);
          const started = performance.now();
          try { callback(time); }
          finally {
            settle();
            const took = performance.now() - started;
            gap = took > 100 ? Math.min(30000, took * 2) : 0;
          }
        }),
      });
    };
    if (gap) pending.set(id, { timer: setTimeout(draw, gap) });
    else draw();
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const entry = pending.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    if (entry.frame) cancel(entry.frame);
    if (entry.draw) held.delete(entry.draw);
    pending.delete(id);
  };
}

const fail = (message, exitCode) => Object.assign(new Error(message), { exitCode });
const logTiming = (label, startedAt) => console.log(`[timing] ${label}: ${Math.round(performance.now() - startedAt)} ms`);

const lightArgs = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--disable-gpu-compositing',
  '--disable-gpu-rasterization',
  '--enable-unsafe-webgpu',
];
const launchOptions = process.platform === 'linux'
  ? { ...config.browser.launchOptions, args: lightArgs }
  : config.browser.launchOptions;

mkdirSync(outputDir, { recursive: true });
let browser;
let exitCode = 0;

try {
  let startedAt = performance.now();
  browser = await chromium.launch({ ...launchOptions, timeout: 30000 }).catch((error) => {
    throw fail(`Browser launch failed: ${error.message}`, 75);
  });
  logTiming('browser launch', startedAt);

  for (const view of VIEWS) {
    startedAt = performance.now();
    const context = await browser.newContext({
      viewport: { width: view.width, height: view.height },
      deviceScaleFactor: 1,
      ...(view.mobile ? { isMobile: true, hasTouch: true } : {}),
    }).catch((error) => {
      throw fail(`Could not create ${view.name} browser context: ${error.message}`, 75);
    });
    let page;
    try {
      page = await context.newPage().catch((error) => {
        throw fail(`Could not open ${view.name} page: ${error.message}`, 75);
      });
      page.setDefaultTimeout(RENDER_TIMEOUT);
      await page.addInitScript(paceFrames);

      const defects = [];
      page.on('pageerror', (error) => {
        console.error(`[${view.name}] page error: ${error.message}`);
        defects.push(error.message);
      });
      page.on('response', (response) => {
        const status = response.status();
        if (status < 400) return;
        let origin = '';
        try { origin = new URL(response.url()).origin; } catch { return; }
        if (origin !== new URL(url).origin) return;
        const message = `HTTP ${status}: ${response.url()}`;
        console.error(`[${view.name}] ${message}`);
        defects.push(message);
      });

      let response;
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT });
      } catch (error) {
        throw fail(`Navigation failed for ${view.name} (${url}): ${error.message}`, 75);
      }
      if (!response) throw fail(`Navigation returned no response for ${view.name} (${url})`, 75);
      if (!response.ok()) {
        const status = response.status();
        throw fail(`HTTP ${status} loading ${url} (${view.name})`, TRANSIENT_HTTP.has(status) ? 75 : 1);
      }

      try {
        await page.waitForFunction(() => {
          const boot = document.getElementById('boot');
          const canvases = [...document.querySelectorAll('canvas')];
          return document.body.classList.contains('ready')
            && document.fonts.status === 'loaded'
            && (!boot || boot.classList.contains('boot--hidden'))
            && canvases.every((canvas) => canvas.width > 0 && canvas.height > 0);
        }, null, { timeout: RENDER_TIMEOUT });
      } catch (error) {
        if (error.name === 'TimeoutError') {
          throw fail(`Rendered content did not appear for ${view.name} at ${url}: ${error.message}`, 1);
        }
        throw fail(`Readiness check failed for ${view.name}: ${error.message}`, 75);
      }

      await page.waitForTimeout(500);
      if (defects.length) {
        throw fail(`Page failed to render cleanly (${view.name}): ${defects.join('; ')}`, 1);
      }

      await page.evaluate(() => window.__omgithubHoldFrames?.(true)).catch((error) => {
        throw fail(`Could not settle graphics before ${view.name} screenshot: ${error.message}`, 75);
      });

      const path = join(outputDir, `final-${view.name}.png`);
      try {
        await page.screenshot({ path, type: 'png', scale: 'css', timeout: SCREENSHOT_TIMEOUT });
      } catch (error) {
        const transient = error.name === 'TimeoutError' || !browser.isConnected();
        throw fail(`Screenshot failed for ${view.name}: ${error.message}`, transient ? 75 : 1);
      }
      if (!existsSync(path) || statSync(path).size === 0) {
        throw fail(`Screenshot was not written for ${view.name}: ${path}`, 1);
      }
      logTiming(`capture ${view.name} (${view.width}x${view.height})`, startedAt);
    } finally {
      await context.close().catch(() => {});
    }
  }
} catch (error) {
  exitCode = Number.isInteger(error.exitCode) ? error.exitCode : 1;
  console.error(error.message || String(error));
} finally {
  if (browser) {
    const startedAt = performance.now();
    await browser.close().catch((error) => {
      console.error(`Browser close failed: ${error.message}`);
      if (!exitCode) exitCode = 75;
    });
    logTiming('browser close', startedAt);
  }
}

process.exitCode = exitCode;
NODE
