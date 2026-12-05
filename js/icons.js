// Tiny inline-SVG icon set (stroke = currentColor). No library, works offline.
const ICON_PATHS = {
  wheat: '<path d="M12 22V9"/><path d="M12 9c-2.6 0-4.2-2-4.2-4.6C10.4 4.4 12 6.4 12 9z"/><path d="M12 9c2.6 0 4.2-2 4.2-4.6C13.6 4.4 12 6.4 12 9z"/><path d="M12 15c-2.6 0-4.2-2-4.2-4.6 2.6 0 4.2 2 4.2 4.6z"/><path d="M12 15c2.6 0 4.2-2 4.2-4.6-2.6 0-4.2 2-4.2 4.6z"/><path d="M12 21c-2.6 0-4.2-2-4.2-4.6 2.6 0 4.2 2 4.2 4.6z"/><path d="M12 21c2.6 0 4.2-2 4.2-4.6-2.6 0-4.2 2-4.2 4.6z"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5 5l1.9 1.9M17.1 17.1 19 19M19 5l-1.9 1.9M6.9 17.1 5 19"/>',
  farmer: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-4 4.7-5.6 7.5-5.6s6.1 1.6 7.5 5.6"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v5l-5.5 10a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V3"/><path d="M7.5 14h9"/>',
  weather: '<circle cx="7" cy="7" r="2.8"/><path d="M7 2.2v1.3M2.2 7h1.3M3.6 3.6l.9.9M10.4 3.6l-.9.9"/><path d="M9.5 20.5h8a3.6 3.6 0 0 0 .7-7.1 5 5 0 0 0-9.7 1.2 2.9 2.9 0 0 0 1 5.9z"/>',
  sprout: '<path d="M12 21.5v-9"/><path d="M12 12.5c0-3.6 2.9-6 7-6 0 3.9-2.9 6-7 6z"/><path d="M12 12.5c0-3.6-2.9-6-7-6 0 3.9 2.9 6 7 6z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8.4 12.4 2.4 2.4 4.8-5.4"/>',
  alert: '<path d="M12 3.5 2.8 20h18.4L12 3.5z"/><path d="M12 10v4.2"/><path d="M12 17.6v.1"/>',
  waves: '<path d="M2 8c2 0 2.5 1.8 5 1.8S10 8 12 8s2.5 1.8 5 1.8S20 8 22 8"/><path d="M2 13.5c2 0 2.5 1.8 5 1.8s3-1.8 5-1.8 2.5 1.8 5 1.8 3-1.8 5-1.8"/><path d="M2 19c2 0 2.5 1.8 5 1.8s3-1.8 5-1.8 2.5 1.8 5 1.8 3-1.8 5-1.8"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.8 5.8 12.4 12.4"/>',
  drop: '<path d="M12 2.8c3.4 4.2 6 7.2 6 10.6a6 6 0 0 1-12 0c0-3.4 2.6-6.4 6-10.6z"/>',
  mountain: '<path d="m2.5 20 6.2-11 4 6.5 2.6-3.8L21.5 20z"/>',
  thermo: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  bolt: '<path d="M13 2.5 4.8 13.5H11l-.9 8 8.2-11H12l1-8z"/>',
};

function icon(name, size) {
  const s = size || 20;
  const p = ICON_PATHS[name] || "";
  return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

// Replace <i data-ic="name" data-sz="26"></i> placeholders with SVGs.
function hydrateIcons(root) {
  (root || document).querySelectorAll("[data-ic]").forEach(el => {
    el.outerHTML = icon(el.dataset.ic, parseInt(el.dataset.sz || "20", 10));
  });
}
