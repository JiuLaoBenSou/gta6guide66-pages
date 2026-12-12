const map = document.querySelector('[data-map-preview]');
const mapStrings = map.querySelector('[data-map-strings]');
const copy = mapStrings ? JSON.parse(mapStrings.textContent) : {
  copy: 'Copy link', copied: 'Copied', cluster: 'Zoom to {n} places', progress: '{visited} / {total} visited',
  placeOne: '{n} place', placeOther: '{n} places', noMatches: 'No matching places',
  loadError: 'Places could not load. Reload the page to try again.', hideGroup: 'Hide group', showGroup: 'Show group',
  expand: 'Expand map', exitExpand: 'Exit expanded map'
};
const language = map.lang || 'en-US';
const numbers = new Intl.NumberFormat(language);
const plurals = new Intl.PluralRules(language);
const text = (key, values) => copy[key].replace(/\{(\w+)\}/g, (_, name) => numbers.format(values[name]));
const placeCount = count => {
  const plural = plurals.select(count);
  const key = plural === 'one' ? 'placeOne' : plural === 'few' && copy.placeFew ? 'placeFew' : 'placeOther';
  return text(key, { n: count });
};

function redirectMapLanguage() {
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const supported = ['en', 'it', 'ko', 'ru', 'es-es', 'es', 'pt-br', 'fr', 'ja', 'zh-hans', 'zh-hant', 'de', 'pl', 'tr'];
  if (!supported.includes(requested)) return false;
  url.searchParams.delete('lang');
  if (requested === (map.dataset.mapLocale ?? 'en')) {
    history.replaceState(history.state, '', url);
    return false;
  }
  url.pathname = requested === 'en' ? '/map/' : '/' + requested + '/map/';
  location.replace(url);
  return true;
}
const viewport = map.querySelector('.map-viewport');
const image = map.querySelector('.map-image');
const raster = image.querySelector('img');
raster.draggable = false;
const detailLayer = image.querySelector('.map-detail-tiles');
const markers = image.querySelector('.map-markers');
const list = map.querySelector('.map-places');
const query = map.querySelector('#map-query');
const status = map.querySelector('.map-status');
const more = map.querySelector('.map-more');
const details = map.querySelector('.map-selected');
const complete = details.querySelector('[data-map-complete]');
const note = details.querySelector('textarea');
const share = details.querySelector('[data-map-share]');
const shareUrl = details.querySelector('.map-share-url');
const visitFilter = map.querySelector('[data-map-visit]');
const countyFilter = map.querySelector('[data-map-county]');
const borderToggle = map.querySelector('[data-map-borders]');
const boundaries = map.querySelector('.map-boundaries');
const presetSelect = map.querySelector('[data-map-preset]');
const presetName = map.querySelector('[data-map-filter-name]');
const removePreset = map.querySelector('[data-map-remove-filter]');
const progress = map.querySelector('.map-progress');
const filterPanel = map.querySelector('.map-filter-panel');
const zoomOut = map.querySelector('[data-map-zoom="-1"]');
const zoomIn = map.querySelector('[data-map-zoom="1"]');
const zoomLabel = map.querySelector('.map-zoom-level');
const expand = map.querySelector('[data-map-expand]');
const filters = [...map.querySelectorAll('[data-category]')];
const categories = Object.fromEntries(filters.map(button => [button.dataset.category, button.dataset.label]));
const categorySearch = Object.fromEntries(filters.map(button => [button.dataset.category, button.dataset.search]));
const spriteColumns = Number(map.dataset.spriteColumns);
const spriteRows = Number(map.dataset.spriteRows);
const smallScreen = matchMedia('(max-width: 48rem)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const zoomLimit = 24;
const pageSize = 40;
const atlasWidth = Number(raster.getAttribute('width'));
const atlasHeight = Number(raster.getAttribute('height'));
const detailLevels = [
  { density: 2, size: 384, minScale: .85 },
  { density: 8, size: 128, minScale: 2.7 }
];
const detailTiles = new Map();
const pendingDetailTiles = new Map();
let visibleDetailTiles = [];
const tileConcurrency = navigator.connection?.saveData ? 2 : 4;
const pointers = new Map();
const activeTypes = new Set(Object.keys(categories));
const storageKey = 'gta6-guides:leonida-mapgenie:v1';

let stored;
try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Storage can be blocked. */ }
const visited = new Set(Array.isArray(stored?.visited) ? stored.visited : []);
const notes = new Map(Object.entries(stored?.notes ?? {}).filter(([, value]) => typeof value === 'string'));
const presets = new Map(Object.entries(stored?.presets ?? {}).filter(([, value]) => Array.isArray(value?.types)));

let zoom = 1;
let zoomTarget = 1;
let fit = 1;
let left = 0;
let top = 0;
let frameWidth = 0;
let frameHeight = 0;
let animation = 0;
let poseFrame = 0;
let markerTimer = 0;
let markerSignature = '';
let dragging = false;
let skipClick = false;
let velocity = null;
let records = [];
let results = [];
let byId = new Map();
let selected = null;
let shown = pageSize;

const width = () => atlasWidth * fit * zoom;
const height = () => atlasHeight * fit * zoom;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clampOffset = (value, excess) => clamp(value, Math.min(0, excess), Math.max(0, excess));
const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{Diacritic}|['’]/gu, '').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ visited: [...visited], notes: Object.fromEntries(notes), presets: Object.fromEntries(presets) }));
  } catch { /* The map remains usable without persistent storage. */ }
}

function keepInsideMap() {
  left = clampOffset(left, frameWidth - width());
  top = clampOffset(top, frameHeight - height());
}

function positionDetails() {
  if (!selected || smallScreen.matches) return;
  const pointX = left + selected.x * width();
  const pointY = top + selected.y * height();
  const half = Math.min(170, frameWidth / 2);
  details.style.setProperty('--point-x', clamp(pointX, half, frameWidth - half) + 'px');
  details.style.setProperty('--point-y', clamp(pointY, 12, frameHeight - 12) + 'px');
  details.toggleAttribute('data-below', pointY < Math.min(frameHeight * .55, 330));
}

function drawPose() {
  image.style.width = width() + 'px';
  image.style.height = height() + 'px';
  image.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
  zoomOut.disabled = zoom <= 1;
  zoomIn.disabled = zoom >= zoomLimit;
  zoomLabel.value = zoom.toFixed(zoom < 10 && zoom % 1 ? 1 : 0) + '×';
  positionDetails();
}

function queuePose() {
  if (poseFrame) return;
  poseFrame = requestAnimationFrame(() => {
    poseFrame = 0;
    drawPose();
  });
}

function scheduleMarkers() {
  if (markerTimer) return;
  markerTimer = setTimeout(() => {
    markerTimer = 0;
    drawMarkers();
  }, 90);
}

function stopMotion() {
  cancelAnimationFrame(animation);
  animation = 0;
  zoomTarget = zoom;
}

function resize() {
  const centerX = frameWidth ? (frameWidth / 2 - left) / width() : .5;
  const centerY = frameHeight ? (frameHeight / 2 - top) / height() : .5;
  frameWidth = viewport.clientWidth;
  frameHeight = viewport.clientHeight;
  if (!frameWidth || !frameHeight) return;
  fit = Math.min(frameWidth / atlasWidth, frameHeight / atlasHeight);
  left = frameWidth / 2 - centerX * width();
  top = frameHeight / 2 - centerY * height();
  keepInsideMap();
  drawPose();
  drawMarkers();
}

function setZoom(nextZoom, x, y) {
  const ratio = nextZoom / zoom;
  left = x - (x - left) * ratio;
  top = y - (y - top) * ratio;
  zoom = nextZoom;
  keepInsideMap();
}

function animateZoom(nextZoom, x = frameWidth / 2, y = frameHeight / 2) {
  stopMotion();
  zoomTarget = clamp(nextZoom, 1, zoomLimit);
  if (zoom === zoomTarget) return;
  const start = zoom;
  const anchorX = (x - left) / width();
  const anchorY = (y - top) / height();
  if (reducedMotion.matches) {
    setZoom(zoomTarget, x, y);
    drawPose();
    drawMarkers();
    return;
  }
  const began = performance.now();
  let preload = zoomTarget > start;
  const frame = time => {
    if (preload) {
      preload = false;
      const targetWidth = atlasWidth * fit * zoomTarget;
      const targetHeight = atlasHeight * fit * zoomTarget;
      drawDetailTiles(fit * zoomTarget,
        clampOffset(x - anchorX * targetWidth, frameWidth - targetWidth),
        clampOffset(y - anchorY * targetHeight, frameHeight - targetHeight));
    }
    const fraction = clamp((time - began) / 165, 0, 1);
    const ease = 1 - (1 - fraction) ** 3;
    zoom = fraction === 1 ? zoomTarget : start * (zoomTarget / start) ** ease;
    left = x - anchorX * width();
    top = y - anchorY * height();
    keepInsideMap();
    drawPose();
    if (fraction < 1) animation = requestAnimationFrame(frame);
    else {
      animation = 0;
      drawMarkers();
    }
  };
  animation = requestAnimationFrame(frame);
}

function centerOn(x, y, nextZoom) {
  stopMotion();
  zoom = zoomTarget = clamp(nextZoom, 1, zoomLimit);
  left = frameWidth / 2 - x * width();
  top = frameHeight / 2 - y * height();
  keepInsideMap();
  drawPose();
  drawMarkers();
}

function markerIcon(slot) {
  const icon = document.createElement('span');
  icon.className = 'map-marker-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.style.setProperty('--icon-x', slot % spriteColumns * 100 / (spriteColumns - 1) + '%');
  icon.style.setProperty('--icon-y', Math.floor(slot / spriteColumns) * 100 / (spriteRows - 1) + '%');
  return icon;
}

function placeControl(record, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.dataset.place = record.id;
  button.dataset.kind = record.category;
  button.setAttribute('aria-pressed', String(selected === record));
  button.toggleAttribute('data-visited', visited.has(record.id));
  button.append(markerIcon(record.icon));
  return button;
}

async function loadDetailTile({ id, x, y, size, density }, priority) {
  const controller = new AbortController();
  pendingDetailTiles.set(id, controller);
  let objectUrl;
  try {
    const response = await fetch(detailLayer.dataset.src + id + '.webp', { signal: controller.signal, priority });
    if (!response.ok) throw new Error('Map tile unavailable');
    const blob = await response.blob();
    if (controller.signal.aborted) return;
    const tile = document.createElement('img');
    tile.alt = '';
    tile.draggable = false;
    tile.decoding = 'async';
    tile.dataset.density = density;
    tile.style.zIndex = density;
    tile.style.left = x / atlasWidth * 100 + '%';
    tile.style.top = y / atlasHeight * 100 + '%';
    tile.style.width = Math.min(size, atlasWidth - x) / atlasWidth * 100 + '%';
    tile.style.height = Math.min(size, atlasHeight - y) / atlasHeight * 100 + '%';
    objectUrl = URL.createObjectURL(blob);
    tile.src = objectUrl;
    await tile.decode();
    if (controller.signal.aborted) return;
    tile.setAttribute('data-loaded', '');
    detailTiles.set(id, tile);
    detailLayer.append(tile);
  } catch {
    // Keep the overview visible on failure. Retry the tile on a later visit.
    if (!controller.signal.aborted) detailTiles.set(id, null);
  } finally {
    if (objectUrl && detailTiles.get(id)?.src !== objectUrl) URL.revokeObjectURL(objectUrl);
    if (pendingDetailTiles.get(id) === controller) {
      pendingDetailTiles.delete(id);
      loadVisibleDetailTiles();
    }
  }
}

function loadVisibleDetailTiles() {
  const center = visibleDetailTiles[0];
  if (!center) return;
  for (const tile of visibleDetailTiles) {
    if (pendingDetailTiles.size >= tileConcurrency) break;
    if (detailTiles.has(tile.id) || pendingDetailTiles.has(tile.id)) continue;
    loadDetailTile(tile, tile === center ? 'high' : 'low');
  }
}

function tilesInView({ density, size }, scale, viewLeft, viewTop) {
  const screenTile = size * scale;
  const visible = [];
  const firstCol = Math.max(0, Math.floor(-viewLeft / screenTile));
  const firstRow = Math.max(0, Math.floor(-viewTop / screenTile));
  const lastCol = Math.ceil(Math.min(atlasWidth / size, (frameWidth - viewLeft) / screenTile)) - 1;
  const lastRow = Math.ceil(Math.min(atlasHeight / size, (frameHeight - viewTop) / screenTile)) - 1;
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const x = col * size;
      const y = row * size;
      const centerX = viewLeft + (x + Math.min(size, atlasWidth - x) / 2) * scale - frameWidth / 2;
      const centerY = viewTop + (y + Math.min(size, atlasHeight - y) / 2) * scale - frameHeight / 2;
      visible.push({ id: `${density}-${col}-${row}`, density, size, x, y, distance: Math.hypot(centerX, centerY) });
    }
  }
  return visible;
}

function drawDetailTiles(scale = fit * zoom, viewLeft = left, viewTop = top) {
  if (!frameWidth || !frameHeight) return;
  const screenDensity = scale * Math.min(devicePixelRatio, 1.5);
  const level = detailLevels.findLast(detail => screenDensity >= detail.minScale);
  visibleDetailTiles = level ? tilesInView(level, scale, viewLeft, viewTop) : [];
  visibleDetailTiles.sort((a, b) => a.distance - b.distance);
  const requested = new Set(visibleDetailTiles.map(tile => tile.id));
  for (const [id, controller] of pendingDetailTiles) {
    if (requested.has(id)) continue;
    pendingDetailTiles.delete(id);
    controller.abort();
  }

  // Previously loaded medium-resolution tiles can cover the overview while HD tiles arrive.
  const displayed = new Set(requested);
  if (level === detailLevels[1]) {
    for (const { id } of tilesInView(detailLevels[0], scale, viewLeft, viewTop)) displayed.add(id);
  }
  for (const [id, tile] of detailTiles) {
    if (displayed.has(id)) {
      if (tile && !tile.isConnected) {
        detailLayer.append(tile);
        detailTiles.delete(id);
        detailTiles.set(id,tile);
      }
      continue;
    }
    tile?.remove();
    if (!tile || detailTiles.size > 32) {
      if (tile) URL.revokeObjectURL(tile.src);
      detailTiles.delete(id);
    }
  }
  loadVisibleDetailTiles();
}

function drawMarkers() {
  drawDetailTiles();
  if (mapTouch && consumedTouch) return;
  const groups = new Map();
  const cell = 46;
  const scaledWidth = width();
  const scaledHeight = height();
  for (const record of results) {
    const screenX = left + record.x * scaledWidth;
    const screenY = top + record.y * scaledHeight;
    if (screenX < -100 || screenX > frameWidth + 100 || screenY < -100 || screenY > frameHeight + 100) continue;
    const grouped = zoom < 7 && selected !== record;
    const key = grouped ? Math.floor(record.x * scaledWidth / cell) + ',' + Math.floor(record.y * scaledHeight / cell) : record.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  const signature = [...groups.values()].map(group => group.map(record => record.id + (visited.has(record.id) ? 'v' : '')).join(',')).join('|') + ':' + (selected?.id ?? '');
  if (signature === markerSignature) return;
  markerSignature = signature;
  const focused = markers.contains(document.activeElement) ? document.activeElement : null;
  const nodes = document.createDocumentFragment();
  let focusedReplacement;
  for (const group of groups.values()) {
    const [record] = group;
    let { x, y } = record;
    let button;
    if (group.length === 1) {
      button = placeControl(record, 'map-pin');
      const label = [record.name, record.area].filter(Boolean).join(', ');
      button.title = label;
      button.setAttribute('aria-label', label);
      if (focused?.dataset.place === record.id) focusedReplacement = button;
    } else {
      x = group.reduce((sum, place) => sum + place.x, 0) / group.length;
      y = group.reduce((sum, place) => sum + place.y, 0) / group.length;
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'map-cluster';
      button.dataset.cluster = x + ',' + y;
      button.textContent = group.length;
      button.setAttribute('aria-label', text('cluster', { n: group.length }));
      if (focused?.dataset.cluster === button.dataset.cluster) focusedReplacement = button;
    }
    button.style.left = x * 100 + '%';
    button.style.top = y * 100 + '%';
    nodes.append(button);
  }
  markers.replaceChildren(nodes);
  if (focused) (focusedReplacement ?? viewport).focus({ preventScroll: true });
}

function drawList(start = 0) {
  const rows = document.createDocumentFragment();
  for (const record of results.slice(start, shown)) {
    const row = document.createElement('li');
    const button = placeControl(record, 'map-place');
    const label = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = record.name;
    label.append(name);
    if (record.area) {
      const area = document.createElement('small');
      area.textContent = record.area;
      label.append(area);
    }
    button.append(label);
    row.append(button);
    rows.append(row);
  }
  if (!start) list.replaceChildren();
  list.append(rows);
  more.hidden = shown >= results.length;
}

function placeUrl(record) {
  const url = new URL(location.href);
  if (record) url.searchParams.set('place', record.id);
  else url.searchParams.delete('place');
  return url;
}

function syncPlaceLanguageLinks(place) {
  for (const link of document.querySelectorAll('.language-menu a[href]')) {
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/^\/(?:[a-z-]+\/)?map\/$/.test(url.pathname)) continue;
    if (place) url.searchParams.set('place', place);
    else url.searchParams.delete('place');
    link.href = url.pathname + url.search + url.hash;
  }
}

function showPlace(record) {
  selected = record;
  details.hidden = !record;
  history.replaceState(history.state, '', placeUrl(record));
  syncPlaceLanguageLinks(record?.id);
  for (const button of list.querySelectorAll('[data-place]')) {
    button.setAttribute('aria-pressed', String(record?.id === button.dataset.place));
  }
  if (!record) return;
  details.querySelector('h2').textContent = record.name;
  details.querySelector('.map-detail-icon').replaceChildren(markerIcon(record.icon));
  details.querySelector('.map-area').textContent = record.area;
  details.querySelector('.map-place-category').textContent = categories[record.category];
  details.querySelector('.map-uncertain').hidden = !record.unconfirmed;
  details.querySelector('.map-notes').open = false;
  complete.checked = visited.has(record.id);
  note.value = notes.get(record.id) ?? '';
  share.textContent = copy.copy;
  shareUrl.hidden = true;
  positionDetails();
}

function updateResults({ keepList = false } = {}) {
  clearTimeout(searchTimer);
  searchTimer = 0;
  const phrase = normalize(query.value);
  const terms = phrase.split(' ').filter(Boolean);
  const compact = terms.join('');
  const match = record => terms.every(term => record.search.includes(term)) ||
    (compact.length > 1 && record.compact.includes(compact));
  const county = Number(countyFilter.value);
  results = records.filter(record => activeTypes.has(record.category)
    && (!county || record.county === county)
    && (visitFilter.value === 'all' || visited.has(record.id) === (visitFilter.value === 'visited'))
    && match(record));
  if (terms.length) {
    const rank = record => {
      if (record.searchName === phrase || record.compact === compact) return 0;
      if (record.searchName.startsWith(phrase + ' ')) return 1;
      if (record.searchName.startsWith(phrase) || record.compact.startsWith(compact)) return 2;
      return terms.every(term => record.searchName.includes(term)) ? 3 : 4;
    };
    results.sort((a, b) => rank(a) - rank(b));
  }
  if (selected && !results.includes(selected)) showPlace(null);
  if (!keepList) shown = pageSize;
  status.textContent = results.length === 0 ? copy.noMatches : placeCount(results.length);
  progress.textContent = text('progress', { visited: visited.size, total: records.length });
  drawList();
  drawMarkers();
  if (!keepList) map.querySelector('.map-results').scrollTop = 0;
}

function selectRecord(record, fromList) {
  showPlace(record);
  if (fromList) {
    centerOn(record.x, record.y, Math.max(zoom, 3));
    if (smallScreen.matches) viewport.scrollIntoView({ block: 'center' });
  } else {
    drawMarkers();
    viewport.focus({ preventScroll: true });
  }
}

function updateFilters(buttons, enabled) {
  for (const button of buttons) {
    if (enabled) activeTypes.add(button.dataset.category);
    else activeTypes.delete(button.dataset.category);
  }
  drawFilters();
  updateResults();
}

function drawFilters() {
  for (const button of filters) button.setAttribute('aria-pressed', String(activeTypes.has(button.dataset.category)));
  for (const group of map.querySelectorAll('[data-map-filter-group]')) {
    const options = [...group.querySelectorAll('[data-category]:not([hidden])')];
    const toggle = group.querySelector('[data-map-group]');
    const any = options.some(button => activeTypes.has(button.dataset.category));
    toggle.textContent = any ? copy.hideGroup : copy.showGroup;
    toggle.setAttribute('aria-label', group.querySelector('h2').textContent + ': ' + toggle.textContent);
    group.querySelector('[data-group-count]').textContent = options.reduce((sum, option) =>
      sum + (activeTypes.has(option.dataset.category) ? Number(option.querySelector('[data-count]').textContent) : 0), 0);
  }
}

function drawPresets(selectedName = '') {
  presetSelect.options.length = 1;
  for (const name of presets.keys()) presetSelect.add(new Option(name, name));
  presetSelect.value = selectedName;
  removePreset.disabled = !selectedName;
}

let searchTimer = 0;
function queueMapSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => updateResults(), 65);
}
query.addEventListener('input', event => {if (!event.isComposing) queueMapSearch()});
query.addEventListener('compositionend', queueMapSearch);
query.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  if (searchTimer) updateResults();
  if (results.length) {
    if (smallScreen.matches) query.blur();
    selectRecord(results[0], true);
  }
});
visitFilter.addEventListener('change', () => updateResults());
countyFilter.addEventListener('change', () => updateResults());
borderToggle.addEventListener('change', () => {
  if (borderToggle.checked && !boundaries.hasAttribute('src')) boundaries.src = boundaries.dataset.src;
  boundaries.hidden = !borderToggle.checked;
});
presetSelect.addEventListener('change', () => {
  const preset = presets.get(presetSelect.value);
  removePreset.disabled = !preset;
  if (!preset) return;
  activeTypes.clear();
  for (const type of preset.types) if (Object.hasOwn(categories, type)) activeTypes.add(type);
  countyFilter.value = preset.county;
  visitFilter.value = preset.visit;
  drawFilters();
  updateResults();
});
presetName.addEventListener('submit', event => {
  event.preventDefault();
  const input = presetName.querySelector('input');
  const name = input.value.trim();
  if (!name) return;
  presets.set(name, { types: [...activeTypes], county: countyFilter.value, visit: visitFilter.value });
  saveProgress();
  drawPresets(name);
  presetName.hidden = true;
  presetName.reset();
  presetSelect.focus();
});
complete.addEventListener('change', () => {
  if (!selected) return;
  if (complete.checked) visited.add(selected.id);
  else visited.delete(selected.id);
  saveProgress();
  updateResults({ keepList: true });
  if (details.hidden) viewport.focus({ preventScroll: true });
});
note.addEventListener('input', () => {
  if (!selected) return;
  if (note.value.trim()) notes.set(selected.id, note.value);
  else notes.delete(selected.id);
  saveProgress();
});

map.addEventListener('click', async event => {
  if (skipClick && event.detail && viewport.contains(event.target)) return;
  const button = event.target.closest('button');
  if (!button) {
    if (selected && viewport.contains(event.target)) {
      showPlace(null);
      drawMarkers();
    }
    return;
  }
  if (button.dataset.category) {
    updateFilters([button], !activeTypes.has(button.dataset.category));
  } else if (button.hasAttribute('data-map-group')) {
    const options = [...button.closest('[data-map-filter-group]').querySelectorAll('[data-category]:not([hidden])')];
    updateFilters(options, !options.some(option => activeTypes.has(option.dataset.category)));
  } else if (button.dataset.mapFilters) {
    updateFilters(filters.filter(option => !option.hidden), button.dataset.mapFilters === 'show');
  } else if (button.hasAttribute('data-map-save-filter')) {
    presetName.hidden = !presetName.hidden;
    if (!presetName.hidden) presetName.querySelector('input').focus();
  } else if (button === removePreset) {
    presets.delete(presetSelect.value);
    saveProgress();
    drawPresets();
    presetSelect.focus();
  } else if (button.dataset.place) {
    selectRecord(byId.get(button.dataset.place), list.contains(button));
  } else if (button.dataset.cluster) {
    const [x, y] = button.dataset.cluster.split(',').map(Number);
    centerOn(x, y, zoom * 1.9);
    viewport.focus({ preventScroll: true });
  } else if (button.dataset.mapZoom) {
    animateZoom(zoomTarget * 1.55 ** Number(button.dataset.mapZoom));
  } else if (button.hasAttribute('data-map-reset')) {
    centerOn(.5, .5, 1);
  } else if (button === expand) {
    const expanded = map.classList.toggle('map-expanded');
    expand.setAttribute('aria-pressed', String(expanded));
    expand.setAttribute('aria-label', expanded ? copy.exitExpand : copy.expand);
    document.body.classList.toggle('map-expanded-body', expanded);
  } else if (button.hasAttribute('data-map-close')) {
    showPlace(null);
    drawMarkers();
    viewport.focus({ preventScroll: true });
  } else if (button === share && selected) {
    const record = selected;
    const url = placeUrl(record).href;
    try {
      await navigator.clipboard.writeText(url);
      if (selected === record) share.textContent = copy.copied;
    } catch {
      if (selected !== record) return;
      shareUrl.value = url;
      shareUrl.hidden = false;
      shareUrl.select();
    }
  } else if (button === more) {
    const start = shown;
    shown += pageSize;
    drawList(start);
    list.children[start]?.querySelector('button').focus();
  }
});

function pointerPoint(event) {
  const box = viewport.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
}

viewport.addEventListener('wheel', event => {
  event.preventDefault();
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? frameHeight : 1;
  const factor = Math.exp(-clamp(event.deltaY * unit, -400, 400) * .0028);
  animateZoom(zoomTarget * factor, ...pointerPoint(event));
}, { passive: false });

viewport.addEventListener('dblclick', event => {
  if (!event.target.closest('button')) animateZoom(zoomTarget * (event.shiftKey ? .5 : 2), ...pointerPoint(event));
});

map.addEventListener('keydown', event => {
  if (event.key === 'Escape' && map.classList.contains('map-expanded')) {
    expand.click();
    expand.focus({ preventScroll: true });
  } else if (event.key === 'Escape' && selected) {
    details.querySelector('[data-map-close]').click();
  } else if (event.target === viewport) {
    const motion = { ArrowLeft: [55, 0], ArrowRight: [-55, 0], ArrowUp: [0, 55], ArrowDown: [0, -55] }[event.key];
    if (motion) {
      stopMotion();
      left += motion[0];
      top += motion[1];
      keepInsideMap();
      drawPose();
      scheduleMarkers();
    } else if (['+', '=', '-'].includes(event.key)) animateZoom(zoomTarget * (event.key === '-' ? 1 / 1.55 : 1.55));
    else if (event.key === 'Home') centerOn(.5, .5, 1);
    else return;
    event.preventDefault();
  }
});

function startDragging() {
  dragging = true;
  skipClick = true;
  viewport.classList.add('is-dragging');
  for (const id of pointers.keys()) viewport.setPointerCapture(id);
}

viewport.addEventListener('dragstart', event => event.preventDefault());

let mapTouch = null;
let consumedTouch = false;
const touchEvents = 'ontouchstart' in window || typeof TouchEvent !== 'undefined';
// A marker may be replaced by a cluster during the gesture. Keep its touch ID alive.
const mapTouchIds = new Set();
function mapTouches(event) {
  for (const point of Array.from(event.changedTouches)) {
    if (event.type === 'touchstart') mapTouchIds.add(point.identifier);
    else if (event.type !== 'touchmove') mapTouchIds.delete(point.identifier);
  }
  return Array.from(event.touches).filter(point => mapTouchIds.has(point.identifier));
}
function touchSample(touches) {
  const a = touches[0], b = touches[1] || a;
  return { x: (a.clientX+b.clientX)/2, y: (a.clientY+b.clientY)/2,
    span: Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY) };
}
function startMapTouch(event) {
  const points = mapTouches(event);
  if (points.length === 1) {
    consumedTouch = false;
    skipClick = false;
    stopMotion();
  }
  const expanded = map.classList.contains('map-expanded');
  if (!points.length || points.length > 2 || (points.length === 1 && !expanded)) {
    mapTouch = null;
    return;
  }
  const s = touchSample(points);
  const box = viewport.getBoundingClientRect();
  mapTouch = { ...s, count: points.length, left: box.left, top: box.top, initialZoom: zoom, pinch: false };
  if (points.length === 2) {
    if (event.cancelable) event.preventDefault();
    skipClick = consumedTouch = true;
  }
}
function moveMapTouch(event) {
  if (!mapTouch || !event.cancelable) return;
  const touches = mapTouches(event);
  if (touches.length !== mapTouch.count) return;
  event.preventDefault();
  const s = touchSample(touches);
  const g = mapTouch;
  if (!consumedTouch && Math.hypot(s.x-g.x, s.y-g.y) < 5) return;
  skipClick = consumedTouch = true;
  // Ignore small, unintentional changes of span during a parallel pan.
  if (g.count === 2 && g.span > 1) {
    const dead = Math.max(7, Math.min(16, g.span * .065));
    if (!g.pinch && Math.abs(s.span-g.span) > dead) {
      g.pinch = true;
      g.span += Math.sign(s.span-g.span) * dead;
    }
    if (g.pinch) {
      const nextZoom = clamp(g.initialZoom * s.span / g.span, 1, zoomLimit);
      const ratio = nextZoom / zoom;
      const cx = g.x - g.left, cy = g.y - g.top;
      left = cx - (cx-left)*ratio;
      top = cy - (cy-top)*ratio;
      zoom = zoomTarget = nextZoom;
      if (zoom === 1 || zoom === zoomLimit) {
        g.initialZoom = zoom;
        g.span = Math.max(2, s.span);
        g.pinch = false;
      }
    }
  }
  left += s.x-g.x;
  top += s.y-g.y;
  g.x=s.x; g.y=s.y;
  keepInsideMap();
  queuePose();
  scheduleMarkers();
}
function endMapTouch(event) {
  if (consumedTouch && event.cancelable) event.preventDefault();
  mapTouch = null;
  if (consumedTouch) {
    clearTimeout(markerTimer);
    markerTimer = 0;
    drawMarkers();
  }
  // Lift both fingers before switching to single-finger map gestures.
  if (!mapTouches(event).length) consumedTouch = false;
}
if (touchEvents) {
  viewport.addEventListener('touchstart', startMapTouch, {passive:false});
  viewport.addEventListener('touchmove', moveMapTouch, {passive:false});
  viewport.addEventListener('touchend', endMapTouch, {passive:false});
  viewport.addEventListener('touchcancel', endMapTouch);
}
viewport.addEventListener('pointerdown', event => {
  if (touchEvents && event.pointerType === 'touch') return;
  if (event.button !== 0 || pointers.size === 2) return;
  stopMotion();
  if (!pointers.size) {
    skipClick = false;
    velocity = null;
  }
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, time: event.timeStamp });
  if (pointers.size === 2) startDragging();
});

viewport.addEventListener('pointermove', event => {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const dx = event.clientX - previous.x;
  const dy = event.clientY - previous.y;
  if (!dragging && Math.hypot(dx, dy) < 5) return;
  if (!dragging) startDragging();
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    const oldDistance = Math.hypot(previous.x - other.x, previous.y - other.y);
    const distance = Math.hypot(event.clientX - other.x, event.clientY - other.y);
    const box = viewport.getBoundingClientRect();
    if (oldDistance > 1) setZoom(clamp(zoom * distance / oldDistance, 1, zoomLimit), (previous.x + other.x) / 2 - box.left, (previous.y + other.y) / 2 - box.top);
    zoomTarget = zoom;
    velocity = null;
  } else {
    const elapsed = Math.max(10, event.timeStamp - previous.time);
    velocity = { x: clamp(dx / elapsed, -2, 2), y: clamp(dy / elapsed, -2, 2), time: event.timeStamp };
  }
  left += dx / pointers.size;
  top += dy / pointers.size;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, time: event.timeStamp });
  keepInsideMap();
  queuePose();
  scheduleMarkers();
});

function releasePointer(event) {
  if (!pointers.delete(event.pointerId) || pointers.size) return;
  dragging = false;
  viewport.classList.remove('is-dragging');
  drawMarkers();
  const fling = velocity;
  if (event.type !== 'pointerup' || !fling || reducedMotion.matches || event.timeStamp - fling.time > 80 || Math.hypot(fling.x, fling.y) < .12) return;
  const started = performance.now();
  let previous = started;
  const frame = time => {
    const friction = Math.exp(-(time - started) / 100);
    const elapsed = Math.min(time - previous, 32);
    previous = time;
    left += fling.x * friction * elapsed;
    top += fling.y * friction * elapsed;
    keepInsideMap();
    drawPose();
    scheduleMarkers();
    animation = friction > .045 ? requestAnimationFrame(frame) : 0;
  };
  animation = requestAnimationFrame(frame);
}

for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(event, releasePointer);
viewport.addEventListener('pointerleave', event => {
  if (!viewport.hasPointerCapture(event.pointerId)) releasePointer(event);
});

new ResizeObserver(resize).observe(viewport);
resize();
filterPanel.open = !smallScreen.matches;
drawPresets();
for (const control of map.querySelectorAll('[data-map-ui]')) control.hidden = false;

async function loadLandmarks() {
  const initialPlace = new URL(location.href).searchParams.get('place');
  try {
    const response = await fetch(map.dataset.landmarks, {priority:'high'});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    records = data.map(([id, name, category, icon, x, y, county]) => {
      const area = countyFilter.options[county]?.textContent ?? '';
      const countyName = county ? area : '';
      return { id, name, area: countyName, category, icon, x, y, county,
        unconfirmed: name.endsWith('?'),
        search: normalize([name, countyName, categories[category], categorySearch[category]].join(' ')), searchName: normalize(name), compact: normalize(name).replaceAll(' ', '') };
    });
    byId = new Map(records.map(record => [record.id, record]));
    for (const id of visited) if (!byId.has(id)) visited.delete(id);
    const counts = new Map();
    for (const record of records) counts.set(record.category, (counts.get(record.category) ?? 0) + 1);
    for (const button of filters) {
      const count = counts.get(button.dataset.category) ?? 0;
      button.querySelector('[data-count]').textContent = count;
      button.hidden = !count;
    }
    drawFilters();
    updateResults();
    if (byId.has(initialPlace)) selectRecord(byId.get(initialPlace), true);
  } catch {
    status.textContent = copy.loadError;
    query.disabled = true;
    filterPanel.hidden = true;
  }
}

if (!redirectMapLanguage()) {
  syncPlaceLanguageLinks(new URL(location.href).searchParams.get('place'));
  loadLandmarks();
}

;(()=>{const q=document.querySelector("#map-query"),h=document.querySelector(".map-guide-hint");if(!q||!h)return;const check=()=>{h.hidden=!/flaming|flamenc|flamant|fenicott|火烈鸟|火烈鳥|紅鶴|フラミンゴ|플라밍고|фламинг/i.test(q.value)};q.addEventListener("input",check);check()})();
