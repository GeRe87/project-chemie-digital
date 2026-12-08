#!/usr/bin/env node
/* Trusted, unsigned CAC geometry evidence; never creates a review receipt.
 * Invoke: node apps/pitch/scripts/check-layout-preview.cjs job.json output-dir
 * job (exact keys): {schema:1, url:"http://127.0.0.1:PORT/authoring.html?...",
 *   scenes:[{scene_id:"receipt-slug", runtime_scene_id:"ex:slug--scene",
 *            stage_count:3}], profiles:["desktop","tablet","phone"]}
 * Scene IDs and stage counts come from the operator's normalized manifest/runtime.
 * Only localhost HTTP(S), Chromium (default) or PLAYWRIGHT_BROWSER=edge. Reuses
 * repository browser-tools / Playwright; no DOM/CSS injection or browser key.
 * Fixed CSS viewports: desktop 1440x900, tablet 1024x768, phone 390x844.
 * output-dir/result.json = {schema,ok,complete,job,browserVersion,cases,errors}.
 * cases contain receipt-shaped scene_id/profile/stage/no_overlap/usable_figure,
 * plus screenshot and rectangles {viewport,footers,figures,teaching,overlaps}.
 * Every measured element includes raw and clipped visible rectangles. Intersect
 * only within the visible scene/reveal viewport and overflow-clipping ancestors;
 * intentional inner horizontal scroll is not treated as figure overflow.
 * usable_figure requires a visible figure, at least 64x48 CSS pixels, with >=90%
 * of its relevant viewport visible. Visible main teaching blocks must likewise
 * be >=90% visible. Footer clipping fails no_overlap as well as intersection.
 * errors are input/navigation/stage/runtime failures, not geometry failures.
 * Exit 0 only for complete green evidence; 1 for red geometry or errors. The
 * trusted operator must bind evidence to the edited revision and sign only a
 * complete green matrix using the Python pilot's unchanged HMAC contract.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
// Do not pass an accidentally inherited operator signing key to browser children.
delete process.env.PCD_LAYOUT_REVIEW_KEY;
// Load lazily inside main so missing Playwright still produces result.json.
const launchBrowser = engine => require('../../../scripts/browser-tools.cjs').launchBrowser(engine);

const PROFILES = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  phone: { width: 390, height: 844 },
};
function requireThat(condition, message) { if (!condition) throw Error(message); }
function keys(value, expected) {
  requireThat(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === expected.sort().join(','), 'Invalid object fields');
}
function readJob(file) {
  const job = JSON.parse(fs.readFileSync(file, 'utf8'));
  keys(job, ['schema', 'url', 'scenes', 'profiles']);
  requireThat(job.schema === 1 && typeof job.url === 'string', 'Invalid schema or URL');
  const url = new URL(job.url);
  requireThat(['http:', 'https:'].includes(url.protocol)
    && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    && !url.username && !url.password, 'Expected credential-free localhost preview URL');
  requireThat(Array.isArray(job.profiles) && job.profiles.length === 3
    && new Set(job.profiles).size === 3
    && job.profiles.every(p => typeof p === 'string' && Object.hasOwn(PROFILES, p)), 'Invalid profiles');
  requireThat(Array.isArray(job.scenes) && job.scenes.length > 0, 'Missing scenes');
  const names = new Set(), runtime = new Set();
  for (const scene of job.scenes) {
    keys(scene, ['scene_id', 'runtime_scene_id', 'stage_count']);
    requireThat(typeof scene.scene_id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scene.scene_id)
      && typeof scene.runtime_scene_id === 'string' && scene.runtime_scene_id.length > 0
      && scene.runtime_scene_id.length <= 512 && !/[\s\x00-\x1f]/.test(scene.runtime_scene_id)
      && Number.isInteger(scene.stage_count) && scene.stage_count >= 1 && scene.stage_count <= 11
      && !names.has(scene.scene_id) && !runtime.has(scene.runtime_scene_id), 'Invalid or duplicate scene');
    names.add(scene.scene_id); runtime.add(scene.runtime_scene_id);
  }
  return job;
}

// Executed in the production renderer. Read only: no synthetic stage events.
function stageState(id) {
  const slide = document.querySelector('.reveal section.present');
  if (!slide || slide.id !== id) return { scene: slide?.id ?? null, stage: null };
  const fragments = [...slide.querySelectorAll('.fragment')];
  const indices = [...new Set(fragments.map(f => Number(f.getAttribute('data-fragment-index'))))].sort((a, b) => a - b);
  if (fragments.some(f => !f.hasAttribute('data-fragment-index')) || indices.some(i => !Number.isInteger(i) || i < 0)) {
    throw Error('Unindexed native fragments');
  }
  const visible = fragments.filter(f => f.classList.contains('visible'));
  const fragmentStage = visible.length ? Math.max(...visible.map(f => indices.indexOf(Number(f.dataset.fragmentIndex)) + 1)) : 0;
  const svgFigures = [...slide.querySelectorAll('[data-svg-stage-active]')]
    .filter(f => getComputedStyle(f).display !== 'none' && f.getClientRects().length);
  const svgStages = svgFigures.map(f => Number(f.dataset.svgStageActive));
  // Native presentation steps may continue after an individual SVG saturates.
  const presentationSteps = svgFigures.filter(f => f.hasAttribute('data-presentation-step'))
    .map(f => Number(f.dataset.presentationStep));
  if ([...svgStages, ...presentationSteps].some(s => !Number.isInteger(s) || s < 0)) throw Error('Invalid authored SVG stage');
  return { scene: slide.id, stage: Math.max(fragmentStage, 0, ...svgStages, ...presentationSteps),
    fragmentStage, svgStages, presentationSteps };
}

function measure(id) {
  const slide = [...document.querySelectorAll('section.present')].find(s => s.id === id);
  if (!slide) throw Error('Scene left during geometry measurement');
  const rect = r => ({ x: r.x, y: r.y, width: r.width, height: r.height });
  const intersect = (a, b) => ({ x: Math.max(a.x, b.x), y: Math.max(a.y, b.y),
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)) });
  const area = r => r.width * r.height;
  const shown = el => {
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0 || p.hidden
        || p.getAttribute('data-presentation-disclosure-visible') === 'false'
        || (p.classList.contains('fragment') && !p.classList.contains('visible'))) return false;
    }
    return area(rect(el.getBoundingClientRect())) > 0;
  };
  let viewport = intersect({ x: 0, y: 0, width: innerWidth, height: innerHeight }, rect(slide.getBoundingClientRect()));
  const reveal = slide.closest('.reveal');
  if (reveal) viewport = intersect(viewport, rect(reveal.getBoundingClientRect()));
  const footerSelector = '.pcd-slide-footer, [data-composition-region-container="footer"], [data-composition-region="footer"]';
  const uniqueRoots = elements => elements.filter(el => !elements.some(other => other !== el && other.contains(el)));
  const footers = uniqueRoots([...slide.querySelectorAll(footerSelector)]).filter(shown);
  const inFooter = el => !!el.closest(footerSelector);
  const mainSelector = '[data-composition-region-container="main"], [data-composition-region="main"]';
  // Native plots may lack a main wrapper; other figures must be in the main region.
  const figures = uniqueRoots([...slide.querySelectorAll('figure, [data-block-kind="diagram"], [data-block-kind="visual"], .flow-diagram, .pcd-visual-layout-plot, svg')]
    .filter(el => (el.matches('.pcd-visual-layout-plot') || el.closest(mainSelector)) && !inFooter(el)
      && !(el.matches('svg') && el.closest('[aria-hidden="true"]')) && shown(el)));
  const teaching = uniqueRoots([...slide.querySelectorAll('[data-teaching-content-role], [data-composition-region-container]:not([data-composition-region-container="footer"]) > [data-resource-id], [data-composition-region="main"]')]
    .filter(el => !inFooter(el) && shown(el) && !figures.some(f => f === el || f.contains(el))));
  function record(el) {
    const raw = rect(el.getBoundingClientRect());
    let visible = intersect(raw, viewport);
    // Relevant content may be intentionally wider than its inner scroll port.
    let relevant = raw;
    for (let p = el; p && p !== slide; p = p.parentElement) {
      const style = getComputedStyle(p), box = rect(p.getBoundingClientRect());
      const clipX = /auto|scroll|hidden|clip/.test(style.overflowX);
      const clipY = /auto|scroll|hidden|clip/.test(style.overflowY);
      const clip = { x: clipX ? box.x : visible.x, y: clipY ? box.y : visible.y,
        width: clipX ? box.width : visible.width, height: clipY ? box.height : visible.height };
      visible = intersect(visible, clip);
      if (/auto|scroll/.test(style.overflowX)) {
        relevant = intersect(relevant, { x: box.x, y: relevant.y, width: box.width, height: relevant.height });
      }
    }
    return { tag: el.tagName, resource_id: el.getAttribute('data-resource-id'), raw, relevant, visible,
      visible_fraction: area(relevant) ? area(visible) / area(relevant) : 0 };
  }
  const footerRecords = footers.map(record), figureRecords = figures.map(record), teachingRecords = teaching.map(record);
  const overlaps = [];
  footerRecords.forEach((footer, f) => [...figureRecords, ...teachingRecords].forEach((main, m) => {
    const intersection = intersect(footer.visible, main.visible);
    if (area(intersection) > 0) overlaps.push({ footer: f, main: m, intersection });
  }));
  return {
    no_overlap: overlaps.length === 0 && footerRecords.every(r => r.visible_fraction >= 0.9),
    usable_figure: figureRecords.length > 0
      && figureRecords.every(r => r.visible.width >= 64 && r.visible.height >= 48 && r.visible_fraction >= 0.9)
      && teachingRecords.every(r => r.visible_fraction >= 0.9),
    rectangles: { viewport, footers: footerRecords, figures: figureRecords, teaching: teachingRecords, overlaps },
  };
}

async function main() {
  const report = { schema: 1, ok: false, complete: false, job: null, browserVersion: null, cases: [], errors: [] };
  let browser, output;
  const save = () => {
    const text = JSON.stringify(report, null, 2) + '\n';
    if (output) fs.writeFileSync(path.join(output, 'result.json'), text);
    return text;
  };
  try {
    requireThat(process.argv.length === 4, 'Usage: check-layout-preview.cjs job.json output-dir');
    output = path.resolve(process.argv[3]);
    fs.mkdirSync(output, { recursive: true });
    save(); // Invalidate any previous green result before reading inputs.
    report.job = readJob(process.argv[2]);
    const engine = process.env.PLAYWRIGHT_BROWSER || 'chromium';
    requireThat(['chromium', 'edge'].includes(engine), 'Chromium or Edge required');
    browser = await launchBrowser(engine);
    report.browserVersion = browser.version();
    for (const profile of report.job.profiles) {
      for (const scene of report.job.scenes) {
        const context = await browser.newContext({ viewport: PROFILES[profile], reducedMotion: 'reduce' });
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        page.on('pageerror', error => report.errors.push({ kind: 'runtime', scene_id: scene.scene_id, profile, message: error.message }));
        // Preview is local; do not let an accidental remote redirect run code.
        await context.route('**/*', route => {
          const url = new URL(route.request().url());
          if (['http:', 'https:'].includes(url.protocol) && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
            report.errors.push({ kind: 'navigation', message: 'Non-local request refused' });
            return route.abort();
          }
          return route.continue();
        });
        try {
          const url = new URL(report.job.url);
          url.hash = '/' + encodeURIComponent(scene.runtime_scene_id);
          await page.goto(url.href, { waitUntil: 'networkidle' });
          await page.waitForFunction(id => document.querySelector('.reveal section.present')?.id === id,
            scene.runtime_scene_id);
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => {}))));
          const initial = await page.evaluate(stageState, scene.runtime_scene_id);
          requireThat(initial.scene === scene.runtime_scene_id && initial.stage === 0, 'Initial stage zero unavailable');
          for (let stage = 0; stage < scene.stage_count; stage++) {
            if (stage) await page.keyboard.press('ArrowRight');
            const deadline = Date.now() + 10000;
            while (true) {
              const state = await page.evaluate(stageState, scene.runtime_scene_id);
              requireThat(state.scene === scene.runtime_scene_id, 'Scene left before expected stage');
              requireThat(state.stage <= stage, 'Unexpected skipped native stage');
              if (state.stage === stage) break;
              requireThat(Date.now() < deadline, 'Unreachable native stage');
              await page.waitForTimeout(50);
            }
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            const actual = await page.evaluate(stageState, scene.runtime_scene_id);
            requireThat(actual.stage === stage, 'Unexpected native stage');
            const geometry = await page.evaluate(measure, scene.runtime_scene_id);
            const screenshot = `${profile}-${scene.scene_id}-${stage}.png`;
            await page.screenshot({ path: path.join(output, screenshot), fullPage: false });
            report.cases.push({ scene_id: scene.scene_id, profile, stage, ...geometry, actual, screenshot });
            save();
          }
          // Probe the next native move: a new stage in this scene is unexpected.
          await page.keyboard.press('ArrowRight');
          await page.waitForTimeout(500);
          const after = await page.evaluate(stageState, scene.runtime_scene_id);
          requireThat(after.scene !== scene.runtime_scene_id || after.stage === scene.stage_count - 1,
            'Unexpected additional native stage');
        } catch (error) {
          report.errors.push({ kind: 'stage-or-navigation', scene_id: scene.scene_id, profile, message: error.message });
        } finally { await context.close(); }
      }
    }
    const expected = report.job.scenes.reduce((n, s) => n + s.stage_count, 0) * report.job.profiles.length;
    report.complete = report.errors.length === 0 && report.cases.length === expected;
    report.ok = report.complete && report.cases.every(c => c.no_overlap && c.usable_figure);
  } catch (error) {
    report.errors.push({ kind: 'input-or-runner', message: error.message });
  } finally {
    if (browser) await browser.close().catch(error => {
      report.ok = report.complete = false;
      report.errors.push({ kind: 'runtime', message: error.message });
    });
    process.stdout.write(save());
    process.exitCode = report.ok ? 0 : 1;
  }
}
main().catch(error => {
  process.stdout.write(JSON.stringify({ schema: 1, ok: false, complete: false, cases: [], errors: [{ kind: 'runner', message: error.message }] }) + '\n');
  process.exitCode = 1;
});
