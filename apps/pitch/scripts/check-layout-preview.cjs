#!/usr/bin/env node
/* Trusted local geometry evidence, invoked by fuseki_browser_gate.py:
 * node apps/pitch/scripts/check-layout-preview.cjs job.json output-dir
 * job = {schema:1,url:<local preview>,profiles:["desktop","tablet","phone"],
 *   scenes:[{scene_id:<slug>,runtime_scene_id:<native id>,stage_count:3}]}
 * Explicit legacy counts remain exact (1..11). stage_count:null discovers the
 * complete native Reveal sequence, capped at 64 stages; its tablet is portrait
 * 768x1024 (legacy 1024x768). Desktop 1440x900, phone 390x844 are unchanged.
 * Optional expects_figure:boolean comes from trusted projected scene content;
 * false permits formula/text-only scenes, never missing measurable main content.
 * Real figures still require >=64x48 and >=90% visibility; teaching and footers
 * require >=90% visibility. Visible footer/main overlap fails. No CSS injection.
 * Discovered stages also require visible scene images to decode within 10 seconds
 * with positive intrinsic dimensions, including zero-area imgs in sized figures.
 * result.json retains {schema,ok,complete,job,browserVersion,cases,errors}, raw
 * rectangles and screenshots. Exit 0 only on complete green evidence. No ticket
 * or signature authorizes export; the Python operator binds actual evidence.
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
    keys(scene, ['scene_id', 'runtime_scene_id', 'stage_count',
      ...(Object.hasOwn(scene, 'expects_figure') ? ['expects_figure'] : [])]);
    requireThat(!Object.hasOwn(scene, 'expects_figure') || typeof scene.expects_figure === 'boolean',
      'Invalid projected figure expectation');
    requireThat(typeof scene.scene_id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scene.scene_id)
      && typeof scene.runtime_scene_id === 'string' && scene.runtime_scene_id.length > 0
      && scene.runtime_scene_id.length <= 512 && !/[\s\x00-\x1f]/.test(scene.runtime_scene_id)
      && (scene.stage_count === null || (Number.isInteger(scene.stage_count) && scene.stage_count >= 1 && scene.stage_count <= 11))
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
  const hosts = [...slide.querySelectorAll('[data-presentation-step-count]')];
  const counts = hosts.map(h => Number(h.dataset.presentationStepCount));
  if (counts.some(n => !Number.isInteger(n) || n < 0)) throw Error('Invalid native step count');
  const remaining = fragments.some(f => !f.classList.contains('visible'));
  const hostsComplete = hosts.every((h, i) => Number(h.dataset.presentationStep ?? 0) >= counts[i]);
  const ready = !!slide.closest('.reveal.ready');
  // The actual Reveal fragments are the forward-navigation sequence. A stalled
  // click cannot be mistaken for terminal while a native fragment/host remains.
  return { scene: slide.id, stage: Math.max(fragmentStage, 0, ...svgStages, ...presentationSteps),
    fragmentStage, svgStages, presentationSteps, nativeStageCount: indices.length + 1,
    ready, terminal: ready && !remaining && hostsComplete };
}

async function measure({ id, expectsFigure = true, checkImages = false }) {
  const slide = [...document.querySelectorAll('section.present')].find(s => s.id === id);
  if (!slide) throw Error('Scene left during geometry measurement');
  const rect = r => ({ x: r.x, y: r.y, width: r.width, height: r.height });
  const intersect = (a, b) => ({ x: Math.max(a.x, b.x), y: Math.max(a.y, b.y),
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)) });
  const area = r => r.width * r.height;
  const shown = (el, requireArea = true) => {
    for (let p = el; p; p = p.parentElement) {
      // Closed details can retain descendant rectangles; only its first summary is visible.
      if (p.tagName === 'DETAILS' && !p.open && p !== el) {
        const summary = [...p.children].find(child => child.tagName === 'SUMMARY');
        if (!summary || !summary.contains(el)) return false;
      }
      const s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0 || p.hidden
        || p.getAttribute('data-presentation-disclosure-visible') === 'false'
        || (p.classList.contains('fragment') && !p.classList.contains('visible'))) return false;
    }
    return !requireArea || area(rect(el.getBoundingClientRect())) > 0;
  };
  let viewport = intersect({ x: 0, y: 0, width: innerWidth, height: innerHeight }, rect(slide.getBoundingClientRect()));
  const reveal = slide.closest('.reveal');
  if (reveal) viewport = intersect(viewport, rect(reveal.getBoundingClientRect()));
  const footerSelector = '.pcd-slide-footer, [data-composition-region-container="footer"], [data-composition-region="footer"]';
  const uniqueRoots = elements => elements.filter(el => !elements.some(other => other !== el && other.contains(el)));
  const footers = uniqueRoots([...slide.querySelectorAll(footerSelector)]).filter(el => shown(el));
  const inFooter = el => !!el.closest(footerSelector);
  // Native figure/components, never free-standing SVG teaching/category icons.
  const figures = uniqueRoots([...slide.querySelectorAll('figure, [data-component-kind="visual"], .flow-diagram, .pcd-visual-layout-plot')]
    .filter(el => !inFooter(el) && !el.closest('[aria-hidden="true"], [data-teaching-category]')
      && shown(el)));
  const teachingRoots = uniqueRoots([...slide.querySelectorAll('[data-teaching-content-role], [data-composition-region-container]:not([data-composition-region-container="footer"]) > [data-resource-id], [data-composition-region="main"], [data-component-kind="text"], [data-component-kind="info-surface"], [data-component-kind="data-surface"]')]
    .filter(el => !inFooter(el) && shown(el) && !figures.some(f => f === el || f.contains(el))));
  // Measure nested formula components independently of a large group wrapper.
  const formulas = [...slide.querySelectorAll('[data-component-kind="formula"], .math-block, .katex-display')]
    .filter(el => !inFooter(el) && shown(el));
  const teaching = [...new Set([...teachingRoots, ...formulas])];
  let imageRecords;
  if (checkImages) {
    // Use the same disclosure/fragment visibility as geometry, not document.images.
    // A broken img may have no rectangle while its measurable figure still does.
    const requiredImages = () => [...slide.querySelectorAll('img')].filter(image =>
      shown(image, false) && (shown(image) || figures.some(figure => figure.contains(image))));
    const attempts = new WeakMap();
    const deadline = Date.now() + 10000;
    while (true) {
      imageRecords = requiredImages().map(image => {
        const source = image.currentSrc || image.src;
        let attempt = attempts.get(image);
        if (!attempt || attempt.source !== source
          || (attempt.error && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0)) {
          attempt = { source, decoded: false, error: null };
          attempts.set(image, attempt);
          // Do not await an unbounded decode (notably for lazy/late requests).
          // Poll until the shared deadline, also noticing responsive/src changes.
          image.decode().then(() => { attempt.decoded = true; }, error => {
            attempt.error = error.message || String(error);
          });
        }
        const ready = attempt.decoded && image.complete
          && image.naturalWidth > 0 && image.naturalHeight > 0;
        return { source, resource_id: image.getAttribute('data-resource-id'),
          complete: image.complete, natural_width: image.naturalWidth,
          natural_height: image.naturalHeight, decoded: attempt.decoded, ready,
          diagnostic: ready ? null : attempt.error || 'Image decode/intrinsic dimensions pending' };
      });
      if (imageRecords.every(image => image.ready)) break;
      if (Date.now() >= deadline) {
        imageRecords.filter(image => !image.ready).forEach(image => {
          image.diagnostic = `Image readiness deadline exceeded: ${image.diagnostic}`;
        });
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    // Decode can change intrinsic layout: take the unchanged geometry measurement
    // only after readiness settles, including its original figure/teaching rules.
    return { ...await measure({ id, expectsFigure }),
      images_ready: imageRecords.every(image => image.ready), images: imageRecords };
  }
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
    usable_figure: (expectsFigure ? figureRecords.length > 0 : teachingRecords.length > 0 || figureRecords.length > 0)
      && figureRecords.every(r => r.visible.width >= 64 && r.visible.height >= 48 && r.visible_fraction >= 0.9)
      && teachingRecords.every(r => r.visible_fraction >= 0.9),
    rectangles: { viewport, footers: footerRecords, figures: figureRecords, teaching: teachingRecords, overlaps },
  };
}

async function main() {
  const report = { schema: 1, ok: false, complete: false, job: null, browserVersion: null, cases: [], errors: [] };
  let browser, output;
  const deadline = setTimeout(() => {
    report.errors.push({ kind: 'runtime', message: 'Browser job deadline exceeded' });
    if (browser) void browser.close().catch(() => {});
  }, 240000);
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
        const viewport = scene.stage_count === null && profile === 'tablet'
          ? { width: 768, height: 1024 } : PROFILES[profile];
        const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        page.on('pageerror', error => report.errors.push({ kind: 'runtime', scene_id: scene.scene_id, profile, message: error.message }));
        if (scene.stage_count === null) {
          page.on('response', response => {
            if (response.status() >= 400) report.errors.push({ kind: 'runtime', scene_id: scene.scene_id,
              profile, message: `Preview asset HTTP ${response.status()}: ${response.url()}` });
          });
          page.on('requestfailed', request => report.errors.push({ kind: 'runtime', scene_id: scene.scene_id,
            profile, message: `Preview request failed: ${request.url()}` }));
        }
        // Preview is local; do not let an accidental remote redirect run code.
        await context.route('**/*', route => {
          const url = new URL(route.request().url());
          if (['http:', 'https:'].includes(url.protocol)
            && (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
              || (scene.stage_count === null && url.origin !== new URL(report.job.url).origin))) {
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
          if (scene.stage_count !== null) {
            await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => {}))));
          }
          const initial = await page.evaluate(stageState, scene.runtime_scene_id);
          requireThat(initial.scene === scene.runtime_scene_id && initial.stage === 0, 'Initial stage zero unavailable');
          const discover = scene.stage_count === null;
          const stageLimit = discover ? 64 : scene.stage_count;
          for (let stage = 0; stage < stageLimit; stage++) {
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
            if (discover) requireThat(actual.ready && actual.fragmentStage === stage,
              'Stage is not backed by ready native Reveal markers');
            const geometry = await page.evaluate(measure, { id: scene.runtime_scene_id,
              expectsFigure: scene.expects_figure ?? true, checkImages: discover });
            const screenshot = `${profile}-${scene.scene_id}-${stage}.png`;
            await page.screenshot({ path: path.join(output, screenshot), fullPage: false });
            report.cases.push({ scene_id: scene.scene_id, profile, stage, ...geometry, actual, screenshot });
            if (discover && !geometry.images_ready) {
              report.errors.push({ kind: 'image-readiness', scene_id: scene.scene_id, profile, stage,
                message: 'Required visible images failed decode or intrinsic dimensions',
                images: geometry.images.filter(image => !image.ready) });
            }
            save();
            if (discover && actual.terminal) break;
            requireThat(!discover || stage < stageLimit - 1, 'Native stage discovery limit reached before terminal');
          }
          if (!discover) {
            // Legacy explicit counts remain exact, including the forward probe.
            await page.keyboard.press('ArrowRight');
            await page.waitForTimeout(500);
            const after = await page.evaluate(stageState, scene.runtime_scene_id);
            requireThat(after.scene !== scene.runtime_scene_id
              || (after.stage === scene.stage_count - 1 && after.terminal),
              'Unexpected additional native stage or missed forward command');
          }
        } catch (error) {
          report.errors.push({ kind: 'stage-or-navigation', scene_id: scene.scene_id, profile, message: error.message });
        } finally { await context.close(); }
      }
    }
    report.complete = report.errors.length === 0 && report.job.scenes.every(scene => {
      const groups = report.job.profiles.map(profile => report.cases.filter(c =>
        c.scene_id === scene.scene_id && c.profile === profile));
      return groups.every(cases => cases.length > 0 && cases.every((c, i) => c.stage === i)
        && (scene.stage_count === null
          ? cases.at(-1).actual.terminal && cases.length === cases.at(-1).actual.nativeStageCount
          : cases.length === scene.stage_count))
        && groups.every(cases => cases.length === groups[0].length);
    });
    report.ok = report.complete && report.cases.every(c => c.no_overlap && c.usable_figure);
  } catch (error) {
    report.errors.push({ kind: 'input-or-runner', message: error.message });
  } finally {
    clearTimeout(deadline);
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
