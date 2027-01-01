import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Vector2, Vector3, Shape, Path, ExtrudeGeometry,
  BufferGeometry, Float32BufferAttribute, Mesh, LineSegments, LineBasicMaterial, MeshLambertMaterial,
  DirectionalLight, AmbientLight, TextureLoader, Raycaster, PCFSoftShadowMap, NoColorSpace,
  OrbitControls, geoEqualEarth, geoPath, feature
} from './lib/vendor.js';
import { RISK, CRISES } from './data.js';
import { needShare } from './population.js';
import { initializeUI, showProfile } from './ui.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth <= 760;
const stage = $('stage');
let viewport = {width: 1, height: 1, inset: 0};

/* 1. COLORS: country color is always the INFORM risk score */
const STEPS = [[0, '#23566b'], [2, '#2f7a80'], [3, '#5fa287'], [4, '#b3b867'], [5, '#f0b445'], [6, '#f5803a'], [7, '#ec4a3f'], [8, '#d3246b']];
const riskColor = s => s === undefined ? '#3d4446' : STEPS.findLast(([min]) => s >= min)[1];
$('ramp').innerHTML = STEPS.map(([n, c], i) => `<i style="background:${c};width:${((STEPS[i+1]?.[0] ?? 10)-n)*10}%" data-n="${n}"></i>`).join('');

/* 2. HEIGHTS: the four things a country's height can show.
      perUnit = map units of height for one unit of data, band = data gap between lines on the walls */
const crisisOf = {};
CRISES.forEach(c => c.iso.forEach(id => crisisOf[id] = c));
const MODES = {
  need: { value: c => c.need, country: id => crisisOf[id]?.need, perUnit: .36, band: 5, text: v => v.toFixed(1) + 'M',
    title: 'People in need', short: 'Need', key: 'Each cliff line = 5 million people. Striped top = estimate.' },
  share: { value: needShare, country: id => needShare(crisisOf[id]), perUnit: .14, band: 10, text: v => v.toFixed(1) + '%',
    title: 'Need as a share of population', short: '% of population', key: 'Need ÷ projected population. Each cliff line = 10 percentage points. Striped top = estimate.' },
  gap: { value: c => c.funded === null ? null : 100 - c.funded, country: id => crisisOf[id] && MODES.gap.value(crisisOf[id]), perUnit: .085, band: 20, text: v => Math.round(v) + '%',
    title: '2026 funding gap', short: 'Gap', key: 'Each cliff line = 20 percentage points of the appeal not funded.' },
  risk: { value: c => Math.max(...c.iso.map(i => RISK[i])), country: id => RISK[id], perUnit: .75, band: 2, text: v => v.toFixed(1),
    title: 'INFORM risk score', short: 'Risk / 10', key: 'Each cliff line = 2 risk points (scale 0–10).' }
};
let mode = 'need';
const BASE = .35;
const heightOf = id => BASE + (MODES[mode].country(id) || 0) * MODES[mode].perUnit;

/* 3. PROJECTION: Equal Earth, so country sizes are fair to compare */
const SCALE = 37, HALF_W = 2.70663 * SCALE, HALF_H = 1.31736 * SCALE;
const proj = geoEqualEarth().scale(SCALE).translate([0, 0]).precision(.05);
const toMap = (lon, lat) => { const [x, y] = proj([lon, lat]); return [x, -y]; };

/* 4. SCENE */
const canvas = $('map');
let renderer;
try { renderer = new WebGLRenderer({ canvas, antialias: true }); }
catch (e) { $('map-loading').textContent = 'This map needs WebGL. Enable hardware acceleration and reload. The country table remains available.'; initializeUI({onSelect: c => showProfile(c,riskColor),onClear: () => showProfile(null,riskColor)}); throw e; }
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
const scene = new Scene();
scene.background = new Color('#000000');
const camera = new PerspectiveCamera(32, 1, 1, 900);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .07, maxPolarAngle: 1.35, minDistance: 22, maxDistance: 700, screenSpacePanning: false, zoomToCursor: true });

scene.add(new AmbientLight('#b8c8ff', 1.15));
const sun = new DirectionalLight('#fff0d8', 2.7);
sun.position.set(-95, 70, 75);           // north-west, same side as the shaded relief
sun.castShadow = true;
sun.shadow.mapSize.set(phone() ? 1024 : 2048, phone() ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 75, bottom: -75, near: 1, far: 320 });
sun.shadow.normalBias = .12;
scene.add(sun);

// Projected 30° graticule beneath the country meshes.
const gridVertices = [];
function gridLine(points) {
  for (let i = 1; i < points.length; i++) {
    const [x0,y0] = toMap(...points[i-1]), [x1,y1] = toMap(...points[i]);
    gridVertices.push(x0,y0,-.04,x1,y1,-.04);
  }
}
for (let lat = -60; lat <= 60; lat += 30)
  gridLine(Array.from({length:181},(_,i)=>[-179.99 + i*359.98/180,lat]));
for (let lon = -150; lon <= 150; lon += 30)
  gridLine(Array.from({length:91},(_,i)=>[lon,-89.99+i*179.98/90]));
const gridGeometry = new BufferGeometry();
gridGeometry.setAttribute('position', new Float32BufferAttribute(gridVertices,3));
scene.add(new LineSegments(gridGeometry,new LineBasicMaterial({color:'#85857e',transparent:true,opacity:.10})));


/* 5. MATERIALS: tops get the terrain, walls get a line for every step of data */
const big = !phone() && renderer.capabilities.maxTextureSize >= 8192;
const relief = new TextureLoader().load(`assets/relief-${big ? '8k' : '4k'}.jpg`, () => dirty = true);
relief.colorSpace = NoColorSpace;
relief.anisotropy = renderer.capabilities.getMaxAnisotropy();
const bandHeight = { value: MODES.need.band * MODES.need.perUnit };
const estimateEnabled = { value: 1 };

function topMaterial(color, estimated = false) {
  const m = new MeshLambertMaterial({ color, map: relief });
  // A separate pattern preserves the INFORM risk color while marking estimated need.
  m.onBeforeCompile = s => {
    if (estimated) {
      s.uniforms.estimateEnabled = estimateEnabled;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float estimateEnabled;');
    }
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>',
      'float r = texture2D(map, vMapUv).r; diffuseColor.rgb *= clamp((r - .575) * 4.6 + .86, .1, 1.9);' +
      (estimated ? `
        float p = (vMapUv.x * ${(2 * HALF_W).toFixed(4)} + vMapUv.y * ${(2 * HALF_H).toFixed(4)}) / 1.25;
        float aa = max(fwidth(p), .005);
        float stripe = 1. - smoothstep(.10 - aa, .10 + aa, abs(fract(p) - .5));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .91, .8), stripe * .65 * estimateEnabled);
      ` : ''));
  };
  m.customProgramCacheKey = () => estimated ? 'top-estimate' : 'top';
  return m;
}
function wallMaterial(color) {
  const m = new MeshLambertMaterial({ color });
  m.onBeforeCompile = s => {
    s.uniforms.band = bandHeight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = (modelMatrix * vec4(position, 1.)).z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ; uniform float band;')
      .replace('#include <color_fragment>', `
        float z = (vZ - ${BASE.toFixed(2)}) / band;
        float d = abs(fract(z + .5) - .5) / max(fwidth(z), 1e-4);
        float line = (1. - smoothstep(.6, 1.6, d)) * step(.5, z);
        diffuseColor.rgb = mix(diffuseColor.rgb * (.6 + .1 * min(z, 4.)), vec3(1., .93, .8), line * .6);`);
  };
  m.customProgramCacheKey = () => 'wall';
  return m;
}

/* 6. COUNTRIES: join the risk table to the polygons by ISO3 code, then extrude them */
const countries = [];
function rings(polygon) {                    // project one polygon into flat map coordinates
  const out = []; let cur;
  geoPath(proj, {
    moveTo: (x, y) => out.push(cur = [[x, -y]]), lineTo: (x, y) => cur.push([x, -y]), closePath() {}, arc() {}, beginPath() {}
  })({ type: 'Polygon', coordinates: polygon });
  return out.filter(r => r.length > 3);
}
const area = r => r.reduce((a, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * y; }, 0) / 2;
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

function build(f) {
  const shapes = [], edge = [];
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) {
    const rs = rings(p).map(r => ({ r, a: area(r) })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
    if (!rs.length) continue;
    const sign = Math.sign(rs[0].a), outers = rs.filter(o => Math.sign(o.a) === sign);
    outers.forEach(o => { o.shape = new Shape(o.r.map(q => new Vector2(...q))); shapes.push(o.shape); });
    rs.filter(o => Math.sign(o.a) !== sign).forEach(h =>
      outers.find(o => inside(h.r[0], o.r))?.shape.holes.push(new Path(h.r.map(q => new Vector2(...q)))));
    rs.forEach(({ r }) => r.forEach((q, i) => { const n = r[(i + 1) % r.length]; edge.push(q[0], q[1], 1, n[0], n[1], 1); }));
  }
  if (!shapes.length) return;
  const geo = new ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false });
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + HALF_W) / (2 * HALF_W), (pos.getY(i) + HALF_H) / (2 * HALF_H));
  const color = riskColor(RISK[f.id]);
  const mesh = new Mesh(geo, [topMaterial(color, Boolean(crisisOf[f.id]?.estimate)), wallMaterial(color)]);
  mesh.castShadow = mesh.receiveShadow = true;
  const lg = new BufferGeometry(); lg.setAttribute('position', new Float32BufferAttribute(edge, 3));
  const line = new LineSegments(lg, new LineBasicMaterial({ color: '#000', transparent: true, opacity: .5 }));
  mesh.add(line);
  mesh.scale.z = BASE;
  const center = geoPath(proj).centroid(f);
  mesh.userData = { id: f.id, name: f.properties.name, center: [center[0], -center[1]], from: BASE, to: BASE, line };
  scene.add(mesh); countries.push(mesh);
}

/* 7. RISE: animate every country to its height */
let rise = 1, riseStart = 0, riseTime = 1;
function setHeights(ms) {
  countries.forEach(m => { m.userData.from = m.scale.z; m.userData.to = heightOf(m.userData.id); });
  bandHeight.value = MODES[mode].band * MODES[mode].perUnit;
  estimateEnabled.value = mode === 'need' || mode === 'share' ? 1 : 0;
  rise = 0; riseStart = performance.now(); riseTime = calm ? 1 : ms;
}

/* 8. CAMERA */
let settle = 0, flight = null, drifting = false, touring = null, dirty = true;
function view(x, y, z, dist, tilt, turn) {     // tilt from straight down, turn from north (radians)
  const t = new Vector3(x, y, z);
  return { t, p: new Vector3(x + dist * Math.sin(tilt) * Math.sin(turn), y - dist * Math.sin(tilt) * Math.cos(turn), z + dist * Math.cos(tilt)) };
}
let topView = false;
const homeView = () => {
  const aspect = (viewport.width - viewport.inset * .92) / viewport.height;
  const distance = Math.max(185, (HALF_W * 2) / (2 * Math.tan(16 * Math.PI / 180) * aspect) * (phone() ? 1.12 : .94));
  return view(0, 0, 0, Math.min(680,distance), topView ? .04 : .68, topView ? 0 : -.08);
};
function fly(v, ms) {
  if (calm) ms = 1;
  flight = { p0: camera.position.clone(), t0: controls.target.clone(), ...v, start: performance.now(), ms };
}
function flyTo(c, i = 0, ms = 1900) {
  const [x, y] = c.mapPoint || toMap(c.lon, c.lat), h = heightOf(c.iso[0]);
  fly(view(x, y, h * .6, (phone() ? 78 : 56), topView ? .04 : .92, topView ? 0 : (i % 2 ? .5 : -.55)), ms);
}
function resize() {
  const w = Math.max(1,stage.clientWidth), h = Math.max(1,stage.clientHeight);
  const inset = phone() || $('explore').classList.contains('ranking-hidden') ? 0 : document.querySelector('.dock').clientWidth;
  if (w === viewport.width && h === viewport.height && inset === viewport.inset) return;
  viewport = {width:w,height:h,inset};
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Reserve the dock's visual footprint, rather than making the map a smaller grid cell.
  if (inset) camera.setViewOffset(w,h,-inset*.43,0,w,h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix(); dirty = true;
  if (!selected && !flight) {
    const v = homeView(); camera.position.copy(v.p); controls.target.copy(v.t); controls.update();
  }
}

/* 9. LIST AND LABELS */
let selected = null;
const rows = CRISES.map(c => {
  const li = document.createElement('li');
  const col = riskColor(Math.max(...c.iso.map(i => RISK[i])));
  li.innerHTML = `<button aria-pressed="false"><b>${c.name}</b><span class="val"></span><span class="track"><span class="bar" style="background:${col}"></span></span></button>`;
  li.firstChild.onclick = () => { stopTour(); select(selected === c ? null : c); };
  const label = document.createElement('div');
  label.innerHTML = `<strong></strong>${c.name}`;
  // Small adjacent polygons need an explicit anchor rather than floating text.
  const callout = ['PSE', 'LBN'].includes(c.iso[0]);
  const leader = callout ? document.createElement('i') : null;
  if (leader) { leader.className = 'label-leader'; $('labels').append(leader); }
  $('labels').append(label);
  return { c, li, label, leader, w: 0 };
});
function ranked() { return rows.filter(r => MODES[mode].value(r.c) !== null).sort((a, b) => MODES[mode].value(b.c) - MODES[mode].value(a.c)); }
function refresh() {
  const M = MODES[mode], order = ranked(), max = M.value(order[0]?.c) || 1;
  rows.forEach(r => { const off = !order.includes(r); r.li.hidden = off; if (off) { r.label.style.opacity = 0; if (r.leader) r.leader.style.opacity = 0; } });   // no data in this view
  order.forEach(r => {
    const v = M.value(r.c);
    r.li.querySelector('.val').textContent = r.label.firstChild.textContent = M.text(v) + ((mode === 'need' || mode === 'share') && r.c.estimate ? ' est.' : '');
    r.w = 0;
    r.li.querySelector('.bar').style.transform = `scaleX(${v / max})`;
    $('list').append(r.li);
  });
  $('key').textContent = M.key;
  $('funding-summary').hidden = mode !== 'gap';
  filterList();
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
}
function filterList() {
  const query = $('search').value.trim().toLowerCase();
  const order = ranked();
  const shown = order.filter(r => r.c.name.toLowerCase().includes(query) || r.c.iso.some(id => id.toLowerCase().includes(query)));
  rows.forEach(r => r.li.hidden = !shown.includes(r));
  $('rank-count').textContent = shown.length+' matching crises';
  $('no-results').hidden = shown.length !== 0;
}
$('search').addEventListener('input',filterList);
function setRankingVisible(visible) {
  $('explore').classList.toggle('ranking-hidden', !visible);
  $('toggle-ranking').setAttribute('aria-pressed',visible);
  $('toggle-ranking').textContent = visible ? 'Hide panel' : 'Show panel';
  resize();
}
$('toggle-ranking').onclick = () => {
  const visible = $('toggle-ranking').getAttribute('aria-pressed') === 'true';
  if (visible && selected) { stopTour(); selected = null; showProfile(null,riskColor); countries.forEach(updateOutline); rows.forEach(r=>{r.li.classList.remove('on');r.li.firstChild.setAttribute('aria-pressed','false');}); dirty=true; }
  setRankingVisible(!visible);
};
function select(c, i = 0, ms) {
  selected = c; drifting = false; dirty = true;
  showProfile(c,riskColor);
  countries.forEach(updateOutline);
  if (c) setRankingVisible(true);
  rows.forEach(r => {
    const on = r.c === c;
    r.li.classList.toggle('on', on);
    r.li.firstChild.setAttribute('aria-pressed', on);
    if (on && !r.li.hidden) { const L = $('list'); L.scrollTo({ top: L.scrollTop + r.li.getBoundingClientRect().top - L.getBoundingClientRect().top - 30, behavior: calm ? 'auto' : 'smooth' }); }
  });
  if (c) flyTo(c, i, ms); else fly(homeView(), 1500);
}
const v3 = new Vector3(), eye = new Raycaster();
let checked = 0;
function hideCovered(now) {                    // a label is off when a mountain stands in front of it
  if (rise < 1 || flight || now - checked < (touring ? 700 : 250)) return; checked = now;
  for (const r of rows) {
    const [x, y] = toMap(r.c.lon, r.c.lat), m = countries.find(m => m.userData.id === r.c.iso[0]);
    if (!m) continue;
    v3.set(x, y, m.scale.z + (r.leader ? 0 : .25));
    const d = v3.distanceTo(camera.position);
    eye.set(camera.position, v3.sub(camera.position).normalize());
    eye.far = r.leader ? d + .15 : d - .5;
    const hits = eye.intersectObjects(countries, false);
    // For the small-country callout, verify that its anchor is on that mesh.
    r.covered = r.leader ? hits[0]?.object !== m : hits.length > 0;
  }
}
function placeLabels() {
  const taken = [];
  const rect = stage.getBoundingClientRect();
  const blocked = ['.dock','.map-controls','#legend'].map(selector => document.querySelector(selector).getBoundingClientRect())
    .filter(b => b.width && b.height)
    .map(b => [b.left-rect.left-5,b.top-rect.top-5,b.right-rect.left+5,b.bottom-rect.top+5]);
  const order = ranked(); if (selected) order.sort((a, b) => (b.c === selected) - (a.c === selected));
  for (const r of order) {
    const m = countries.find(m => m.userData.id === r.c.iso[0]); if (!m) continue;
    const [x, y] = toMap(r.c.lon, r.c.lat);
    v3.set(x, y, m.scale.z + (r.leader ? 0 : .3)).project(camera);
    const sx = (v3.x + 1) / 2 * viewport.width, sy = (1 - v3.y) / 2 * viewport.height;
    const w = (r.w ||= r.label.offsetWidth), h = r.label.offsetHeight;
    const fits = box => box[0] > 4 && box[2] < viewport.width - 5 && box[1] > 4 && box[3] < viewport.height - 4
      && ![...blocked,...taken].some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
    // The text is offset from Gaza and West Bank / Lebanon; the leader points to
    // the correct country top. Hide it if that top is occluded or offscreen.
    const left = [sx-w-20,sy-h-10], right = [sx+20,sy-h-10];
    const candidates = r.leader
      ? (r.c.iso[0] === 'PSE' ? [left,right] : [right,left])
      : [[sx-w/2,sy-h-6]];
    let placement = null;
    if (!r.covered && v3.z > -1 && v3.z < 1 && sx > 0 && sx < viewport.width && sy > 0 && sy < viewport.height && (!r.leader || (rise >= 1 && !flight && checked))) {
      for (const [px,py] of candidates) {
        const box = [px-4,py-4,px+w+4,py+h+4];
        if (fits(box)) { placement = [px,py]; taken.push(box); break; }
      }
    }
    r.label.style.opacity = placement ? 1 : 0;
    if (r.leader) r.leader.style.opacity = 0;
    if (!placement) continue;
    const [px,py] = placement;
    r.label.style.transform = `translate(${px}px, ${py}px)`;
    if (r.leader) {
      const ex = Math.max(px,Math.min(px+w,sx)), ey = py+h;
      const dx = ex-sx, dy = ey-sy;
      r.leader.style.width = `${Math.hypot(dx,dy)}px`;
      r.leader.style.transform = `translate(${sx}px,${sy}px) rotate(${Math.atan2(dy,dx)}rad)`;
      r.leader.style.opacity = '.85';
    }
  }
}

/* 10. FLYOVER: visit the eight tallest crises, then pull back */
function stopTour() { clearTimeout(touring); touring = null; $('tour-text').textContent = 'Flyover'; $('tour-symbol').textContent = '▶'; $('tour').setAttribute('aria-pressed','false'); }
function tour(i = 0) {
  const stops = ranked().slice(0, 8);
  if (i >= stops.length) { stopTour(); return select(null); }
  $('tour-text').textContent = 'Stop flyover'; $('tour-symbol').textContent = '■'; $('tour').setAttribute('aria-pressed','true');
  select(stops[i].c, i, 2100);
  touring = setTimeout(() => tour(i + 1), 3600);
}
$('tour').setAttribute('aria-pressed','false');
$('tour').onclick = () => { if (touring) { stopTour(); flight = null; } else tour(); };
function setTopView(on) {
  topView = on;
  controls.enableRotate = !on;
  $('pitch').setAttribute('aria-pressed', on);
  $('pitch').setAttribute('aria-label', on ? 'Switch to perspective view' : 'Switch to top view');
  $('pitch').textContent = on ? '3D view' : 'Top view';
}
$('pitch').onclick = () => {
  stopTour(); setTopView(!topView);
  if (selected) flyTo(selected,0,850); else fly(homeView(),850);
};
$('home').onclick = () => { stopTour(); setTopView(false); select(null); };
$('modes').onclick = e => { const m = e.target.dataset.mode; if (!m || m === mode) return; stopTour(); mode = m; rows.forEach(r => r.w = 0); refresh(); setHeights(1100); };
controls.addEventListener('start', () => { flight = null; drifting = false; stopTour(); });
controls.addEventListener('change', () => dirty = true);
addEventListener('resize', resize);
new ResizeObserver(resize).observe(stage);
function zoom(factor) {
  stopTour(); flight = null; drifting = false;
  const delta = camera.position.clone().sub(controls.target);
  const d = Math.min(controls.maxDistance, Math.max(controls.minDistance,delta.length()*factor));
  camera.position.copy(controls.target).add(delta.setLength(d)); controls.update(); dirty = true;
}
$('zoom-in').onclick = () => zoom(.8);
$('zoom-out').onclick = () => zoom(1.25);
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) { stopTour(); setTopView(false); select(null); } });
initializeUI({onSelect: c => { stopTour(); select(c); },onClear: () => { stopTour(); select(null); }});

/* 11. HOVER AND CLICK ON THE MAP */
const ray = new Raycaster(), mouse = new Vector2();
let hovered = null, moved = null, down = null;
function pick(e) {
  const rect = canvas.getBoundingClientRect();
  mouse.set((e.clientX-rect.left) / rect.width * 2 - 1, 1 - (e.clientY-rect.top) / rect.height * 2);
  ray.setFromCamera(mouse, camera);
  return ray.intersectObjects(countries, false)[0]?.object || null;
}
function updateOutline(m) {
  const active = selected?.iso.includes(m.userData.id);
  const mat = m.userData.line.material;
  mat.color.set(m === hovered ? '#fff' : active ? '#f1d6ac' : '#000');
  mat.opacity = (m === hovered || active) ? 1 : .5;
}
// Raycasting is only valid over the actual map, not over its interactive overlays.
// elementFromPoint also checks the physical pointer position during pointer capture.
function overMap(e) {
  return !!e && !document.querySelector('dialog[open]') &&
    document.elementFromPoint(e.clientX, e.clientY) === canvas;
}
function clearHover() {
  moved = null;
  hover(null);
}
function hover(m, e) {
  if (m && !overMap(e)) m = null;
  if (m !== hovered) {
    const previous = hovered;
    hovered = m;
    if (previous) updateOutline(previous);
    if (m) updateOutline(m);
    dirty = true;
  }
  const tip = $('tip'); tip.hidden = !m; if (!m) return;
  const { id, name } = m.userData, c = crisisOf[id];
  tip.innerHTML = `<b>${name}</b>${RISK[id] === undefined ? 'No risk score' : `Risk score ${RISK[id].toFixed(1)} out of 10`}${c ? `<br>${c.need.toFixed(1)} million in need${c.estimate ? ' (estimate)' : ''}` : ''}`;
  const rect = stage.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  const blocked = ['.dock', '.map-controls', '#legend'].map(selector => document.querySelector(selector).getBoundingClientRect())
    .filter(b => b.width && b.height)
    .map(b => [b.left-rect.left-5, b.top-rect.top-5, b.right-rect.left+5, b.bottom-rect.top+5]);
  const candidates = [[x+14,y-h-12],[x-w-14,y-h-12],[x+14,y+12],[x-w-14,y+12]];
  const position = candidates.map(([a,b]) => [Math.max(4,Math.min(a, rect.width-w-4)),Math.max(4,Math.min(b, rect.height-h-4))])
    .find(([a,b]) => !blocked.some(r => a < r[2] && a+w > r[0] && b < r[3] && b+h > r[1]));
  if (!position) { tip.hidden = true; return; }
  tip.style.left = position[0] + 'px';
  tip.style.top = position[1] + 'px';
}
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !e.buttons && overMap(e)) moved = e;
  else clearHover();
});
canvas.addEventListener('pointerleave', clearHover);
document.addEventListener('pointermove', e => { if (!overMap(e)) clearHover(); }, {capture:true,passive:true});
document.addEventListener('pointerdown', clearHover, {capture:true,passive:true});
document.addEventListener('focusin', e => { if (e.target !== canvas) clearHover(); });
window.addEventListener('blur', clearHover);
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; clearHover(); });
canvas.addEventListener('pointercancel', () => { down = null; clearHover(); });
canvas.addEventListener('pointerup', e => {
  const start = down;
  down = null;
  if (e.button !== 0 || !start || !overMap(e) || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
  const m = pick(e), c = m && crisisOf[m.userData.id];
  if (c) { stopTour(); select(c); }
  else if (m) {
    stopTour();
    const {id,name,center} = m.userData;
    select({name,iso:[id],mapPoint:center,untracked:true});
  } else clearHover();
});

/* 12. LOOP: only redraw when something changed */
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function frame(now) {
  requestAnimationFrame(frame);
  if (rise < 1) {
    rise = Math.min(1, Math.max(0, now - riseStart) / riseTime);
    const k = 1 - (1 - rise) ** 4;
    countries.forEach(m => m.scale.z = m.userData.from + (m.userData.to - m.userData.from) * k);
    dirty = true; renderer.shadowMap.needsUpdate = true;
  }
  if (flight) {
    const t = Math.min(1, Math.max(0, now - flight.start) / flight.ms), k = ease(t);
    camera.position.lerpVectors(flight.p0, flight.p, k);
    camera.position.z += Math.sin(Math.PI * k) * flight.p0.distanceTo(flight.p) * .12;
    controls.target.lerpVectors(flight.t0, flight.t, k);
    if (t === 1) flight = null;
    dirty = true;
  } else if (drifting || touring) {
    const a = drifting ? Math.cos(now / 5000) * .00035 : .0011;   // slow swing so the relief reads as 3D
    const d = camera.position.clone().sub(controls.target).applyAxisAngle(camera.up, a);
    camera.position.copy(controls.target).add(d); dirty = true;
  }
  controls.update();
  if (moved) { const e = moved; moved = null; hover(overMap(e) ? pick(e) : null, e); }
  if (!dirty) { if (settle && now - settle > 280) { settle = 0; hideCovered(now); placeLabels(); } return; }
  settle = now;
  dirty = false;
  renderer.render(scene, camera);
  hideCovered(now); placeLabels();
  $('needle').style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`;
}

/* START */
renderer.shadowMap.autoUpdate = false;
resize(); refresh();
{ const v = homeView(); camera.position.copy(v.p); controls.target.copy(v.t); controls.update(); }
fetch('assets/countries.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(topo => {
  feature(topo, topo.objects.countries).features.forEach(build);
  setHeights(2200);
  $('map-loading').hidden = true;
  requestAnimationFrame(frame);
}).catch(err => { console.error(err); $('map-loading').textContent = 'The country borders did not load. Refresh the page to try again.'; });
