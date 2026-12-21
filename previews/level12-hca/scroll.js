// The same slide and stage state drives the URL, scroll pages and deck buttons.
const interactive = "dialog, input, select, textarea, [contenteditable=true]";
function ownsScroll(target, delta, page) {
  for (let box = target; box && box !== page; box = box.parentElement) {
    if (box.scrollHeight <= box.clientHeight + 1) continue;
    if (!/^(scroll|auto)$/.test(getComputedStyle(box).overflowY)) continue;
    if (delta < 0 ? box.scrollTop > 1 : box.scrollTop + box.clientHeight < box.scrollHeight - 1) return true;
  }
  const rect = page.getBoundingClientRect();
  return delta < 0 ? rect.top < -2 : rect.bottom > innerHeight + 2;
}

export function mountScroll(pages, current, advance, select) {
  document.documentElement.classList.add("lecture-scroll");
  history.scrollRestoration = "manual";
  // A scrollbar drag, touch scroll or browser Find can also select a page.
  let frame;
  document.addEventListener("scroll", () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const middle = innerHeight / 2;
      const index = pages.findIndex(page => page.getBoundingClientRect().bottom > middle);
      if (index >= 0 && index !== current()) select(index);
    });
  }, {passive: true});

  // Keep the 64 px threshold and 180 ms repeat interval of the Pitch presenter.
  let delta = 0, last = -Infinity, accepted = -Infinity;
  document.addEventListener("wheel", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.target.closest(interactive)) return;
    if (ownsScroll(event.target, event.deltaY, pages[current()])) return;
    event.preventDefault();
    const reversed = Math.sign(delta) !== Math.sign(event.deltaY) && delta !== 0;
    if (reversed || event.timeStamp - last > 180) delta = 0;
    last = event.timeStamp;
    delta += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(delta) < 64 || (!reversed && last - accepted < 180)) return;
    accepted = last;
    advance(Math.sign(delta));
    delta = 0;
  }, {passive:false});

  // A vertical swipe on an overflowing slide reads the slide first. Capture
  // only gestures starting at its edge, never a pan inside a table or plot.
  let start;
  document.addEventListener("touchstart", event => {
    start = undefined;
    if (event.touches.length !== 1 || event.target.closest(interactive + ", a, button, .water-table-wrap")) return;
    const touch = event.touches[0], page = pages[current()];
    start = {x:touch.clientX, y:touch.clientY, page, up:ownsScroll(event.target,-1,page),
      down:ownsScroll(event.target,1,page), captured:false};
  }, {passive:true});
  document.addEventListener("touchmove", event => {
    if (!start || event.touches.length !== 1) { start = undefined; return; }
    const touch = event.touches[0], dy = start.y - touch.clientY;
    if (Math.abs(dy) < Math.abs(start.x - touch.clientX) || (dy < 0 ? start.up : start.down)) return;
    if (event.cancelable) { event.preventDefault(); start.captured = true; }
  }, {passive:false});
  document.addEventListener("touchend", event => {
    const origin = start;
    start = undefined;
    if (!origin?.captured || origin.page !== pages[current()] || event.changedTouches.length !== 1) return;
    const dy = origin.y - event.changedTouches[0].clientY;
    if (Math.abs(dy) >= 50) advance(Math.sign(dy));
  });
  document.addEventListener("touchcancel", () => { start = undefined; });
}

export function mountPrint(pages) {
  document.documentElement.classList.add("lecture-print");
  const bar = document.createElement("nav");
  bar.className = "print-bar";
  const back = document.createElement("a");
  back.href = "./";
  back.textContent = "Back to slides";
  const print = document.createElement("button");
  print.type = "button";
  print.textContent = "Print / Save as PDF";
  print.disabled = true;
  print.addEventListener("click", () => window.print());
  bar.append(back, print);
  document.body.prepend(bar);
  function fit() {
    for (const page of pages) {
      const slide = page.firstElementChild;
      slide.style.transform = "";
      const scale = Math.min(1, page.clientWidth / slide.scrollWidth, page.clientHeight / slide.offsetHeight);
      slide.style.transform = "scale(" + scale + ")";
    }
  }
  window.addEventListener("beforeprint", fit);
  window.addEventListener("resize", fit);
  Promise.all([document.fonts.ready, ...Array.from(document.images, img => img.decode())]).then(() => {
    requestAnimationFrame(() => { fit(); print.disabled = false; });
  });
}
