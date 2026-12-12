// Captures high-DPI (1440x900 @2x) screenshots of the real Statecraft app
// plus exact normalized (u, v) button coordinates for sub-pixel animated cursor choreography.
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
  await page.waitForTimeout(220);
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
await page.waitForTimeout(400);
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
await recordAnchor(page, 'dockConvert', page.locator('button:has-text("Convert")'));
await recordAnchor(page, 'dockShare', page.locator('button:has-text("Share")'));
await snap(page, 'studio-home');

// 3. Regex Engine — 25-state textbook DFA
const bigRegex = '(aa+bb)(a+b)*(aba+bab+bbb+aaa)(ab+ba)*(bb+aa)(a+b)*(a*ba*ba*)(bab+bba+bbb+aba)(a+b)*';
await page.locator('input[placeholder="(a+b)*aba"]').fill(bigRegex);
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(700);
await snap(page, 'studio-regex-dfa');

// 4. Regex Engine — NFA & ε-NFA on clean (a+b)*aba
await page.locator('input[placeholder="(a+b)*aba"]').fill('(a+b)*aba');
await page.locator('button:text-is("NFA")').first().click();
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(600);
await snap(page, 'studio-regex-nfa');

await page.locator('button:text-is("ε-NFA")').first().click();
await page.locator('button:has-text("Build")').click();
await page.waitForTimeout(600);
await snap(page, 'studio-regex-enfa');

// 5. Animated Trace Sequence on clean Contains "aba" DFA (input "baba" -> 4 clean steps to Accepted!)
await page.goto(`${BASE}/simulator?example=contains-aba&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(450);
await snap(page, 'trace-0');

const fwdBtn = page.locator('button[aria-label="Step forward"]');
await fwdBtn.click();
await page.waitForTimeout(360);
await snap(page, 'trace-1');

await fwdBtn.click();
await page.waitForTimeout(360);
await snap(page, 'trace-2');

await fwdBtn.click();
await page.waitForTimeout(360);
await snap(page, 'trace-3');

// Step through remaining steps until Accepted
for (let k = 0; k < 8; k++) {
  if (await fwdBtn.isDisabled()) break;
  await fwdBtn.click();
  await page.waitForTimeout(220);
}
await page.waitForTimeout(420);
await snap(page, 'trace-accept');

// 6. Dark Mode Studio — Balanced aⁿbⁿ PDA with Live Stack Frames!
await page.goto(`${BASE}/simulator?example=pda-anbn&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
// Toggle dark mode via Studio theme button
await page.locator('button[title="Switch to dark mode"]').click();
await page.waitForTimeout(300);
// Step forward 3 times to push A, A, A onto the PDA stack!
for (let k = 0; k < 3; k++) {
  await page.locator('button[aria-label="Step forward"]').click();
  await page.waitForTimeout(260);
}
await page.waitForTimeout(350);
await snap(page, 'pda-dark');

// 7. Dark Mode Batch Test Suite Modal open
await page.locator('button:has-text("Tests")').click();
await page.waitForTimeout(400);
await snap(page, 'pda-tests');

// 8. Light Mode Convert & Share Toast (reload cleanly in light mode)
await page.evaluate(() => {
  window.localStorage.setItem('statecraft-theme', 'light');
});
await page.goto(`${BASE}/simulator?regex=${encodeURIComponent(bigRegex)}&type=DFA&preview=1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(650);
// Ensure light mode is active
const lightBtn = page.locator('button[title="Switch to light mode"]');
if (await lightBtn.count()) {
  await lightBtn.click();
  await page.waitForTimeout(200);
}
await page.locator('button:has-text("Convert")').click();
await page.waitForTimeout(280);
await snap(page, 'studio-convert');

// Close convert menu & click Share to capture compact share link toast
await page.locator('button:has-text("Convert")').click();
await page.waitForTimeout(150);
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
await page.locator('button:has-text("Share")').click();
await page.waitForTimeout(300);
await snap(page, 'studio-share');

fs.writeFileSync(path.join(OUT, 'anchors.json'), JSON.stringify(anchors, null, 2));
console.log('anchors:', JSON.stringify(anchors));

await browser.close();
