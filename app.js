(function loadGoogleFont() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  const host = ['fonts', 'googleapis', 'com'].join('.');
  link.href = 'https://' + host + '/css2?family=JetBrains+Mono:wght@400;700;800&display=swap';
  document.head.appendChild(link);
})();

let isWallpaperPaused = false;
let rafId = null;
let clockIntervalId = null;
let activeWorkspace = '1';

function updateClock() {
  const el = document.getElementById('clock-pill');
  if (el) el.textContent = new Date().toLocaleTimeString('ru-RU');
}

function startClock() {
  if (!clockIntervalId) {
    updateClock();
    clockIntervalId = setInterval(updateClock, 1000);
  }
}

function stopClock() {
  if (clockIntervalId) {
    clearInterval(clockIntervalId);
    clockIntervalId = null;
  }
}
startClock();

function switchWorkspace(wsId) {
  if (wsId !== '1' && wsId !== '2') return;
  activeWorkspace = wsId;
  document.querySelectorAll('.workspace').forEach(w => w.classList.remove('active'));
  document.querySelectorAll('.ws-btn').forEach(b => b.classList.remove('active'));

  const target = document.getElementById('ws-' + wsId);
  const btn = document.querySelector(`.ws-btn[data-ws="${wsId}"]`);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');

  if (wsId === '1' && !isWallpaperPaused && rafId === null) {
    rafId = requestAnimationFrame(renderInvokerOrbs);
  }
}

document.querySelectorAll('.ws-btn').forEach(btn => {
  btn.addEventListener('click', () => switchWorkspace(btn.dataset.ws));
});

function setAccent(hex, glow) {
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-glow', glow);
  document.documentElement.style.setProperty('--win-border', glow);
}

function applyWallpaper(url) {
  const layer = document.getElementById('wallpaper-layer');
  if (layer) layer.style.backgroundImage = `url('${url}')`;
}

function copyTextSafe(text, buttonEl) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
  const old = buttonEl.textContent;
  buttonEl.textContent = 'COPIED!';
  setTimeout(() => { buttonEl.textContent = old; }, 1200);
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
}

let currentGhHandle = ['github', 'com/EvanWr1ght'].join('.');
let currentTgHandle = 'magistraaaaal.t.me';

document.getElementById('gh-copy').addEventListener('click', function () {
  copyTextSafe(currentGhHandle, this);
});

document.getElementById('tg-copy').addEventListener('click', function () {
  copyTextSafe(currentTgHandle, this);
});

// =========================================================================
// ИНВОКЕР: 3D ORBS + 10 ЗАКЛИНАНИЙ + ДЕТЕКТОР СЕРИИ ПРОКАСТОВ
// =========================================================================
const SPELL_BOOK = {
  'QQQ': { name: 'COLD SNAP', color: '#38bdf8' },
  'QQW': { name: 'GHOST WALK', color: '#60a5fa' },
  'QQE': { name: 'ICE WALL', color: '#22d3ee' },
  'WWW': { name: 'E.M.P.', color: '#c084fc' },
  'QWW': { name: 'TORNADO', color: '#a855f7' },
  'WWE': { name: 'ALACRITY', color: '#e879f9' },
  'EEE': { name: 'SUN STRIKE', color: '#f97316' },
  'QEE': { name: 'FORGE SPIRIT', color: '#fb923c' },
  'WEE': { name: 'CHAOS METEOR', color: '#ef4444' },
  'QWE': { name: 'DEAFENING BLAST', color: '#facc15' }
};

const COMBO_RECIPES = [
  {
    seq: ['TORNADO', 'E.M.P.', 'CHAOS METEOR', 'DEAFENING BLAST'],
    title: '★ CATACLYSM TEAMWIPE // 4-SPELL GODLIKE COMBO! ★'
  },
  {
    seq: ['SUN STRIKE', 'CHAOS METEOR', 'DEAFENING BLAST'],
    title: '★ EUL ONE-SHOT // SUN STRIKE + METEOR + BLAST! ★'
  },
  {
    seq: ['TORNADO', 'CHAOS METEOR', 'DEAFENING BLAST'],
    title: '★ CLASSIC 3-SPELL // TORNADO + METEOR + BLAST! ★'
  },
  {
    seq: ['TORNADO', 'E.M.P.', 'ICE WALL'],
    title: '★ MANA DRAIN LOCKDOWN // TORNADO + EMP + ICE WALL! ★'
  },
  {
    seq: ['FORGE SPIRIT', 'COLD SNAP', 'ALACRITY'],
    title: '★ PHYSICAL MELTDOWN // SPIRITS + COLD SNAP + ALACRITY! ★'
  },
  {
    seq: ['TORNADO', 'COLD SNAP', 'SUN STRIKE'],
    title: '★ SNIPER PICKOFF // TORNADO + COLD SNAP + SUN STRIKE! ★'
  },
  {
    seq: ['ICE WALL', 'CHAOS METEOR', 'DEAFENING BLAST'],
    title: '★ NO ESCAPE // ICE WALL + METEOR + BLAST! ★'
  }
];

let activeOrbs = ['Q', 'W', 'E'];
let spellHistory = new Array(0);
let invokeCount = 0;
let comboCount = 0;
let invokeSurge = 0;
let orbitAngle = 0;
let comboTimerId = null;
let weSpeedMultiplier = 1.0;

const stageEl = document.getElementById('invoker-stage');
const orbsPill = document.getElementById('orbs-pill');
const castsPill = document.getElementById('casts-pill');
const combosPill = document.getElementById('combos-pill');
const spellBanner = document.getElementById('spell-banner');
const comboAlertEl = document.getElementById('combo-alert');
const chainBarEl = document.getElementById('chain-bar');
const flashEl = document.getElementById('invoke-flash');

function updateOrbDisplay() {
  orbsPill.textContent = '[ ' + activeOrbs.join(' - ') + ' ]';
}

function pushOrb(orb) {
  activeOrbs.shift();
  activeOrbs.push(orb);
  updateOrbDisplay();
  invokeSurge = Math.min(1.0, invokeSurge + 0.35);

  if (orb === 'Q') setAccent('#38bdf8', 'rgba(56, 189, 248, 0.38)');
  if (orb === 'W') setAccent('#c084fc', 'rgba(192, 132, 252, 0.38)');
  if (orb === 'E') setAccent('#f97316', 'rgba(249, 115, 22, 0.38)');
}

function checkSpellCombos() {
  for (let i = 0; i < COMBO_RECIPES.length; i++) {
    const recipe = COMBO_RECIPES[i];
    const len = recipe.seq.length;
    if (spellHistory.length < len) continue;

    let match = true;
    const offset = spellHistory.length - len;
    for (let j = 0; j < len; j++) {
      if (spellHistory[offset + j] !== recipe.seq[j]) {
        match = false;
        break;
      }
    }

    if (match) {
      comboCount++;
      combosPill.textContent = String(comboCount);
      invokeSurge = 2.2;
      setAccent('#facc15', 'rgba(250, 204, 21, 0.55)');

      stageEl.classList.add('combo-hit');
      comboAlertEl.textContent = recipe.title;

      if (comboTimerId) clearTimeout(comboTimerId);
      comboTimerId = setTimeout(() => {
        stageEl.classList.remove('combo-hit');
        comboAlertEl.textContent = 'READY // CAST 3-4 SPELL COMBO';
      }, 2400);

      spellHistory.length = 0;
      return true;
    }
  }
  return false;
}

function triggerInvoke() {
  const key = activeOrbs.slice().sort().join('');
  const spell = SPELL_BOOK[key] || { name: 'DEAFENING BLAST', color: '#facc15' };

  invokeCount++;
  castsPill.textContent = String(invokeCount);
  invokeSurge = 1.6;

  if (spellHistory.length === 0 || spellHistory[spellHistory.length - 1] !== spell.name) {
    spellHistory.push(spell.name);
    if (spellHistory.length > 4) spellHistory.shift();
  }

  chainBarEl.textContent = 'CHAIN: ' + spellHistory.join(' → ');
  setAccent(spell.color, spell.color + '66');
  spellBanner.textContent = `${spell.name} // [ ${activeOrbs.join(' - ')} ]`;

  checkSpellCombos();

  flashEl.classList.add('active');
  setTimeout(() => flashEl.classList.remove('active'), 160);
}

document.querySelectorAll('.orb-btn[data-orb]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    pushOrb(btn.dataset.orb);
  });
});

document.getElementById('btn-invoke').addEventListener('click', (e) => {
  e.stopPropagation();
  triggerInvoke();
});

stageEl.addEventListener('click', triggerInvoke);

document.addEventListener('keydown', (e) => {
  if (e.key === '1' || e.key === '2') {
    switchWorkspace(e.key);
    return;
  }
  if (activeWorkspace !== '1') return;

  const code = e.code;
  if (code === 'KeyQ') pushOrb('Q');
  else if (code === 'KeyW') pushOrb('W');
  else if (code === 'KeyE') pushOrb('E');
  else if (code === 'KeyR' || code === 'Space') {
    e.preventDefault();
    triggerInvoke();
  }
});
// 3D ASCII-рендер трех сфер Инвокера (Zero-GC)
const WIDTH = 66;
const HEIGHT = 26;
const TOTAL_CELLS = WIDTH * HEIGHT;
const zBuffer = new Float32Array(TOTAL_CELLS);
const charBuffer = new Uint8Array(TOTAL_CELLS);
const CHARS = ' .,-~:;=!*#$@';
const CHARS_MAX = CHARS.length - 1;
const canvasEl = document.getElementById('ascii-canvas');

function renderInvokerOrbs() {
  if (isWallpaperPaused || activeWorkspace !== '1') {
    rafId = null;
    return;
  }

  zBuffer.fill(0);
  charBuffer.fill(0);

  const halfW = WIDTH * 0.5;
  const halfH = HEIGHT * 0.5;
  const orbitR = 1.38 + invokeSurge * 0.16;
  const tiltX = 0.34;
  const cosT = Math.cos(tiltX);
  const sinT = Math.sin(tiltX);

  const lx = 0.42, ly = 0.58, lz = 0.70;

  for (let k = 0; k < 3; k++) {
    const thetaOrb = orbitAngle + k * 2.094395;
    const cx = Math.cos(thetaOrb) * orbitR;
    const cy0 = Math.sin(thetaOrb * 2.0) * 0.14;
    const cz0 = Math.sin(thetaOrb) * orbitR;

    const cy = cy0 * cosT - cz0 * sinT;
    const cz = cy0 * sinT + cz0 * cosT;

    const orbType = activeOrbs[k];
    const sphereR = (orbType === 'E' ? 0.46 : (orbType === 'W' ? 0.42 : 0.44)) + invokeSurge * 0.04;

    for (let phi = 0; phi <= 3.1416; phi += 0.065) {
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const y = cy + cosP * sphereR;

      for (let th = 0; th < 6.2832; th += 0.065) {
        const nx = sinP * Math.cos(th);
        const nz = sinP * Math.sin(th);
        const x = cx + nx * sphereR;
        const z = cz + nz * sphereR + 4.3;

        if (z <= 0.1) continue;
        const ooz = 1 / z;
        const xp = (halfW + 52.0 * ooz * x) | 0;
        const yp = (halfH - 26.0 * ooz * y) | 0;

        if (xp >= 0 && xp < WIDTH && yp >= 0 && yp < HEIGHT) {
          const idx = xp + yp * WIDTH;
          if (ooz > zBuffer[idx]) {
            zBuffer[idx] = ooz;
            let pattern = 0;
            if (orbType === 'Q') pattern = Math.cos(phi * 6.0) * Math.cos(th * 6.0) * 0.14;
            else if (orbType === 'W') pattern = Math.sin(th * 8.0 + orbitAngle * 4.0) * 0.16;
            else pattern = Math.sin(phi * 5.0 - orbitAngle * 3.0) * 0.15;

            const diff = Math.max(0.2, nx * lx + cosP * ly + nz * lz + pattern + invokeSurge * 0.2);
            charBuffer[idx] = Math.max(1, Math.min(CHARS_MAX, (diff * CHARS_MAX) | 0));
          }
        }
      }
    }
  }

  for (let a = 0; a < 6.2832; a += 0.03) {
    const x = Math.cos(a) * orbitR;
    const y0 = Math.sin(a * 3.0 + orbitAngle * 2.0) * 0.05;
    const z0 = Math.sin(a) * orbitR;

    const y = y0 * cosT - z0 * sinT;
    const z = y0 * sinT + z0 * cosT + 4.3;
    if (z <= 0.1) continue;

    const ooz = 1 / z;
    const xp = (halfW + 52.0 * ooz * x) | 0;
    const yp = (halfH - 26.0 * ooz * y) | 0;

    if (xp >= 0 && xp < WIDTH && yp >= 0 && yp < HEIGHT) {
      const idx = xp + yp * WIDTH;
      if (ooz > zBuffer[idx]) {
        zBuffer[idx] = ooz;
        charBuffer[idx] = invokeSurge > 0.3 ? CHARS_MAX : 4;
      }
    }
  }

  let frame = '';
  for (let row = 0; row < HEIGHT; row++) {
    const offset = row * WIDTH;
    let line = '';
    for (let col = 0; col < WIDTH; col++) {
      line += CHARS.charAt(charBuffer[offset + col]);
    }
    frame += line + '\n';
  }
  canvasEl.textContent = frame;

  const speed = (0.034 + invokeSurge * 0.075) * weSpeedMultiplier;
  orbitAngle += speed;
  invokeSurge *= 0.92;
  if (invokeSurge < 0.01) invokeSurge = 0;

  rafId = requestAnimationFrame(renderInvokerOrbs);
}

rafId = requestAnimationFrame(renderInvokerOrbs);

// Системный аудиовизуализатор CAVA
const BANDS = 36;
const eqContainer = document.getElementById('cava-eq');
const barElements = Array.from({ length: BANDS }, () => {
  const bar = document.createElement('i');
  eqContainer.appendChild(bar);
  return bar;
});
const smoothedValues = new Float32Array(BANDS).fill(0.06);
let audioGain = 1.8;

const statusEl = document.getElementById('cava-status');
const peakEl = document.getElementById('cava-peak');

function handleSystemAudio(audioArray) {
  if (isWallpaperPaused || activeWorkspace !== '2' || !Array.isArray(audioArray) || audioArray.length < 128) return;

  let maxVal = 0;
  for (let i = 0; i < BANDS; i++) {
    const idx = ((i / BANDS) * 64) | 0;
    const left = Number.isFinite(audioArray[idx]) ? audioArray[idx] : 0;
    const right = Number.isFinite(audioArray[idx + 64]) ? audioArray[idx + 64] : 0;
    const raw = ((left + right) * 0.5) * audioGain;
    const target = Math.min(1.0, Math.max(0.06, raw));

    if (target > smoothedValues[i]) {
      smoothedValues[i] = target;
    } else {
      smoothedValues[i] = Math.max(0.06, smoothedValues[i] * 0.82);
    }

    barElements[i].style.transform = `scaleY(${smoothedValues[i].toFixed(3)})`;
    if (smoothedValues[i] > maxVal) maxVal = smoothedValues[i];
  }

  if (maxVal > 0.1) {
    statusEl.textContent = 'STREAM: ACTIVE';
    peakEl.textContent = `PEAK: ${Math.round(maxVal * 100)}%`;
  } else {
    statusEl.textContent = 'IDLE // SILENCE';
    peakEl.textContent = 'PEAK: 0%';
  }
}

if (window.wallpaperRegisterAudioListener) {
  window.wallpaperRegisterAudioListener(handleSystemAudio);
}

// Настройки Wallpaper Engine
window.wallpaperPropertyListener = {
  applyUserProperties: function (p) {
    if (!p) return;
    if (p.schemecolor && p.schemecolor.value) {
      const rgb = p.schemecolor.value.split(' ').map(c => Math.min(255, Math.max(0, Math.ceil(parseFloat(c) * 255))));
      if (rgb.length === 3 && rgb.every(Number.isFinite)) {
        const hex = '#' + rgb.map(x => x.toString(16).padStart(2, '0')).join('');
        setAccent(hex, `${hex}73`);
      }
    }
    if (p.startworkspace && p.startworkspace.value) {
      switchWorkspace(p.startworkspace.value);
    }
    if (p.customwallpaper !== undefined) {
      const val = (p.customwallpaper.value || '').trim();
      const layer = document.getElementById('wallpaper-layer');
      if (layer) {
        if (!val) {
          layer.style.backgroundImage = '';
        } else {
          const clean = val.replace(/\/g, '/').replace(/^file:\/\/\/+/i, '');
          layer.style.backgroundImage = `url('file:///${encodeURI(clean)}')`;
        }
      }
    }
    if (p.bgbrightness && Number.isFinite(p.bgbrightness.value)) {
      const b = Math.min(1.0, Math.max(0.05, p.bgbrightness.value / 100));
      document.documentElement.style.setProperty('--bg-brightness', b.toFixed(2));
    }
    if (p.winopacity && Number.isFinite(p.winopacity.value)) {
      const a = Math.min(1.0, Math.max(0.15, p.winopacity.value / 100));
      document.documentElement.style.setProperty('--win-alpha', a.toFixed(2));
    }
    if (p.rotationspeed && Number.isFinite(p.rotationspeed.value)) {
      weSpeedMultiplier = Math.min(5.0, Math.max(0.1, p.rotationspeed.value));
    }
    if (p.audiogain && Number.isFinite(p.audiogain.value)) {
      audioGain = Math.min(6.0, Math.max(0.1, p.audiogain.value));
    }
    if (p.fetchhost && typeof p.fetchhost.value === 'string') {
      const parts = p.fetchhost.value.split('@');
      document.getElementById('host-user').textContent = parts[0] || '';
      document.getElementById('host-machine').textContent = parts.slice(1).join('@') || '';
    }
    if (p.fetchos && typeof p.fetchos.value === 'string') {
      document.getElementById('fetch-os-val').textContent = p.fetchos.value;
    }
    if (p.fetchwm && typeof p.fetchwm.value === 'string') {
      document.getElementById('fetch-wm-val').textContent = p.fetchwm.value;
    }
    if (p.fetchstack && typeof p.fetchstack.value === 'string') {
      document.getElementById('fetch-stack-val').textContent = p.fetchstack.value;
    }
    if (p.socialgh && typeof p.socialgh.value === 'string') {
      currentGhHandle = p.socialgh.value;
      document.getElementById('gh-handle-val').textContent = currentGhHandle;
    }
    if (p.socialtg && typeof p.socialtg.value === 'string') {
      currentTgHandle = p.socialtg.value;
      document.getElementById('tg-handle-val').textContent = currentTgHandle;
    }
  },
  setPaused: function (isPaused) {
    isWallpaperPaused = Boolean(isPaused);
    if (isWallpaperPaused) {
      stopClock();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      startClock();
      if (activeWorkspace === '1' && rafId === null) {
        rafId = requestAnimationFrame(renderInvokerOrbs);
      }
    }
  }
};
