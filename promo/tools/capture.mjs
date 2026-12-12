// Captures high-DPI (1440x900 @2x) screenshots of the real Statecraft app
// plus exact normalized (u, v) button coordinates AND pixel-accurate SVG state/edge curve paths
// for sub-pixel animated cursor & glowing comet choreography.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const LIB = process.env.LIB || path.join(process.env.USERPROFILE || process.env.HOME, 'lemo-opuscar');
const require = createRequire(path.join(LIB, 'package.json'));
const { chromium } = require('playwright-core');

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1'));
const PROMO = path.dirname(HERE);
const OUT = path.join(PROMO, 'assets', 'web');
fs.mkdirSync(OUT, { recursive: true });

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4195';
const W = 1440;
const H = 900;

const anchors = {};

async function recordAnchor(page, name, locator) {
  try {
    const box = await locator.first().boundingBox();
    if (box) {
      anchors[name] = {
        u: +((box.x + box.width / 2) / W).toFixed(4),
        v: +((box.y + box.height / 2) / H).toFixed(4),
      };
    }
  } catch {
    // ignore missing anchor
  }
}

async function snap(page, name) {
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 92 });
  console.log('captured', name);
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

// Suppress cookie banner across all captures
await page.addInitScript(() => {
  try {
    window.localStorage.setItem('statecraft-cookie-consent-v1', 'accepted');
    window.localStorage.setItem('statecraft-theme', 'light');
    window.localStorage.removeItem('statecraft-workspace-v1');
  } catch {}
});

// 1. Real Landing Page (Main Screen)
await page.goto(`${BASE}/?preview=1`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(450);
await recordAnchor(page, 'landingOpenStudio', page.locator('main a[href="/simulator"]').first());
await snap(page, 'landing');

// 2. Studio initial screen (Even 0s & 1s DFA)
await page.goto(`${BASE}/simulator?example=even-0s-1s&preview=1`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(450);
await recordAnchor(page, 'regexInput', page.locator('input[placeholder="(a+b)*aba"]'));
await recordAnchor(page, 'regexBuild', page.locator('button:has-text("Build")'));
await recordAnchor(page, 'regexDfa', page.locator('button:text-is("DFA")').first());
await recordAnchor(page, 'regexNfa', page.locator('button:text-is("NFA")').first());
await recordAnchor(page, 'regexEnfa', page.locator('button:text-is("ε-NFA")').first());
await recordAnchor(page, 'tapePlay', page.locator('button[aria-label="Play simulation"]'));
await recordAnchor(page, 'tapeBack', page.locator('button[aria-label="Step backward"]'));
await recordAnchor(page, 'tapeForward', page.locator('button[aria-label="Step forward"]'));
await recordAnchor(page, 'dockTests', page.locator('button:has-text("Tests")'));
await recordAnchor(page, 'dockTable', page.locator('button:has-text("Table")'));
await recordAnchor(page, 'dockConvert', page.locator('button:has-text("Convert")'));
await recordAnchor(page, 'dockExport', page.locator('button:has-text("Export")'));
await recordAnchor(page, 'dockShare', page.locator('button:has-text("Share")'));
await snap(page, 'studio-home');

// 3. Regex Engine — 25-state textbook DFA
const bigRegex = '(aa+bb)(a+b)*(aba+bab+bbb+aaa)(ab+ba)*(bb+aa)(a+b)*(a*ba*ba*)(bab+bba+bbb+aba)(a+b)*';
await page.locator('input[placeholder="(a+b)*aba"]').fill(bigRegex);
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(750);
await snap(page, 'studio-regex-dfa');

// 4. Regex Engine — NFA & ε-NFA on clean (a+b)*aba
await page.locator('input[placeholder="(a+b)*aba"]').fill('(a+b)*aba');
await page.locator('button:text-is("NFA")').first().click();
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(650);
await snap(page, 'studio-regex-nfa');

await page.locator('button:text-is("ε-NFA")').first().click();
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(650);
await snap(page, 'studio-regex-enfa');

// 5. Exact Pixel-Locked Animated Trace Sequence on Contains "aba" with clean input "aba"
//    Step 0: q0  ->  Step 1 ('a'): q0->q1  ->  Step 2 ('b'): q1->q2  ->  Step 3 ('a'): q2->q3 (Accepted!)
await page.goto(`${BASE}/simulator?example=contains-aba&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(450);

// Click the tape display to edit input cleanly to "aba"
const tapeEditTrigger = page.locator('button[title="Click to edit input string"]');
if (await tapeEditTrigger.count()) {
  await tapeEditTrigger.click();
  await page.waitForTimeout(150);
  const tapeInput = page.locator('input[placeholder="Type input symbols..."]');
  await tapeInput.fill('aba');
  await tapeInput.press('Enter');
  await page.waitForTimeout(300);
}

// Re-record TapeBar anchors now that input is "aba" (exact button x/y for Scene 4 cursor!)
await recordAnchor(page, 'tracePlay', page.locator('button[aria-label="Play simulation"]'));
await recordAnchor(page, 'traceBack', page.locator('button[aria-label="Step backward"]'));
await recordAnchor(page, 'traceForward', page.locator('button[aria-label="Step forward"]'));

// Measure exact pixel-accurate screen coordinates of states q0..q3 AND 24 sampled points along edges t2, t4, t6!
const traceGeo = await page.evaluate(({ W, H }) => {
  const states = {};
  document.querySelectorAll('svg g[data-state-id]').forEach((g) => {
    const id = g.getAttribute('data-state-id');
    const c = g.querySelector('circle');
    if (id && c) {
      const r = c.getBoundingClientRect();
      states[id] = {
        u: +((r.left + r.width / 2) / W).toFixed(5),
        v: +((r.top + r.height / 2) / H).toFixed(5),
      };
    }
  });

  const edges = {};
  document.querySelectorAll('svg g[data-edge-id]').forEach((g) => {
    const from = g.getAttribute('data-edge-from');
    const to = g.getAttribute('data-edge-to');
    const p = g.querySelector('path[data-edge-path="true"]');
    if (!from || !to || !p) return;
    const key = `${from}->${to}`;
    const ctm = p.getScreenCTM();
    if (!ctm) return;
    const len = p.getTotalLength();
    const pts = [];
    const SAMPLES = 24;
    for (let i = 0; i <= SAMPLES; i++) {
      const pt = p.getPointAtLength((len * i) / SAMPLES);
      const sx = ctm.a * pt.x + ctm.c * pt.y + ctm.e;
      const sy = ctm.b * pt.x + ctm.d * pt.y + ctm.f;
      pts.push([+(sx / W).toFixed(5), +(sy / H).toFixed(5)]);
    }
    edges[key] = pts;
  });

  return { states, edges };
}, { W, H });

anchors.traceStates = traceGeo.states;
anchors.traceEdges = traceGeo.edges;

await snap(page, 'trace-0');

const fwdBtn = page.locator('button[aria-label="Step forward"]');
await fwdBtn.click();
await page.waitForTimeout(550);
await snap(page, 'trace-1');

await fwdBtn.click();
await page.waitForTimeout(550);
await snap(page, 'trace-2');

await fwdBtn.click();
await page.waitForTimeout(650);
await snap(page, 'trace-accept');

// 6. Dark Mode Studio — Balanced aⁿbⁿ PDA with Live Stack Frames!
await page.goto(`${BASE}/simulator?example=pda-anbn&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
await page.locator('button[title="Switch to dark mode"]').click();
await page.waitForTimeout(300);
for (let k = 0; k < 3; k++) {
  await page.locator('button[aria-label="Step forward"]').click();
  await page.waitForTimeout(320);
}
await page.waitForTimeout(420);
await snap(page, 'pda-dark');

// 7. Dark Mode Batch Test Suite Modal open
await page.locator('button:has-text("Tests")').click();
await page.waitForTimeout(420);
await snap(page, 'pda-tests');

// 8. Light Mode Formal Toolkit: Convert, Export (PNG/SVG/LaTeX/DOT) & Share Toast
await page.evaluate(() => {
  window.localStorage.setItem('statecraft-theme', 'light');
});
await page.goto(`${BASE}/simulator?regex=${encodeURIComponent(bigRegex)}&type=DFA&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
const lightBtn = page.locator('button[title="Switch to light mode"]');
if (await lightBtn.count()) {
  await lightBtn.click();
  await page.waitForTimeout(220);
}
await page.locator('button:has-text("Convert")').click();
await page.waitForTimeout(280);
await snap(page, 'studio-convert');

await page.getByRole('button', { name: 'Export', exact: true }).click();
await page.waitForTimeout(280);
await snap(page, 'studio-export');

await page.getByRole('button', { name: 'Export', exact: true }).click();
await page.waitForTimeout(160);
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
await page.locator('button:has-text("Share")').click();
await page.waitForTimeout(320);
await snap(page, 'studio-share');

fs.writeFileSync(path.join(OUT, 'anchors.json'), JSON.stringify(anchors, null, 2));
console.log('captured traceStates:', Object.keys(anchors.traceStates), 'traceEdges:', Object.keys(anchors.traceEdges));

await browser.close();
