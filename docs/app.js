import {
  ThrowingHand,
  GameRole,
  StrikeOption,
  InPlayOptionList,
  OutOptionList,
  SpecialOptionList,
  generateUUID,
  emptyStatsCounters,
  statsHits,
  statsRuns,
  statsTotalWalks,
  statsTotalPitches,
  applyGameAction,
  undoLastAction,
  buildStatsReport,
  Storage
} from './model.js';

// SVG Path for MaterialShapes.Cookie9Sided (9-lobed scalloped shape)
function cookie9SidedSvg(fillColor) {
  const cx = 50, cy = 50, lobes = 9, rOuter = 47, rInner = 39;
  let d = '';
  const steps = lobes * 2;
  for (let i = 0; i < steps; i++) {
    const a1 = (i * Math.PI * 2) / steps - Math.PI / 2;
    const a2 = ((i + 1) * Math.PI * 2) / steps - Math.PI / 2;
    const r1 = i % 2 === 0 ? rOuter : rInner;
    const r2 = (i + 1) % 2 === 0 ? rOuter : rInner;
    const x1 = cx + r1 * Math.cos(a1);
    const y1 = cy + r1 * Math.sin(a1);
    const x2 = cx + r2 * Math.cos(a2);
    const y2 = cy + r2 * Math.sin(a2);
    const midA = (a1 + a2) / 2;
    const ctrlR = i % 2 === 0 ? rOuter + 2.5 : rInner + 1.5;
    const cxPt = cx + ctrlR * Math.cos(midA);
    const cyPt = cy + ctrlR * Math.sin(midA);
    if (i === 0) d += `M ${x1.toFixed(2)} ${y1.toFixed(2)} `;
    d += `Q ${cxPt.toFixed(2)} ${cyPt.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)} `;
  }
  d += 'Z';
  return `<svg class="cookie-bg" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="${fillColor}"/></svg>`;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mIcon(name, size = 24, extraStyle = '') {
  return `<span class="material-symbols-rounded" style="font-size:${size}px;${extraStyle}">${name}</span>`;
}

// App State
const appState = {
  pitchers: [],
  activeGamesByPitcherId: {},
  selectedPitcherId: null,
  navStack: [{ type: 'HOME' }], // Stack: HOME | GAME | STATS | SHARE | HISTORY | SETTINGS
  navDir: 'forward', // 'forward' | 'back'
  themePref: localStorage.getItem('pitchtracker_theme_pref') || 'system', // system | light | dark
  snackbarTimer: null,
  savedBannerTimer: null,
  showGameSavedBanner: false,
  showShareSavedBanner: false
};

function applyTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = appState.themePref === 'system' ? (prefersDark ? 'dark' : 'light') : appState.themePref;
  document.documentElement.setAttribute('data-theme', resolved);
}

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
}

function reloadFromStorage() {
  appState.pitchers = Storage.loadPitchers();
  appState.activeGamesByPitcherId = Storage.loadActiveGames(appState.pitchers);
  if (appState.selectedPitcherId && !appState.pitchers.some((p) => p.id === appState.selectedPitcherId)) {
    appState.selectedPitcherId = null;
  }
}

function currentDest() {
  return appState.navStack[appState.navStack.length - 1];
}

function pushDest(dest) {
  appState.navDir = 'forward';
  appState.navStack.push(dest);
  render();
}

function popDest() {
  if (appState.navStack.length > 1) {
    appState.navDir = 'back';
    appState.navStack.pop();
    render();
  }
}

function replaceTopDest(dest) {
  appState.navDir = 'back';
  appState.navStack.pop();
  if (dest) appState.navStack.push(dest);
  render();
}

function showSnackbar(message) {
  const existing = document.getElementById('snackbar-host');
  if (existing) existing.remove();
  clearTimeout(appState.snackbarTimer);
  const el = document.createElement('div');
  el.id = 'snackbar-host';
  el.className = 'snackbar';
  el.textContent = message;
  document.body.appendChild(el);
  appState.snackbarTimer = setTimeout(() => el.remove(), 3500);
}

function closeModals() {
  document.getElementById('modal-root').innerHTML = '';
}

function formatInningOrdinal(inning) {
  switch (inning) {
    case 1: return '1ra';
    case 2: return '2da';
    case 3: return '3ra';
    case 4: return '4ta';
    case 5: return '5ta';
    case 6: return '6ta';
    case 7: return '7ma';
    case 8: return '8va';
    case 9: return '9na';
    case 10: return '10ma';
    default: return `${inning}va`;
  }
}

function formatInningDisplay(currentInning, totalInnings) {
  if (currentInning > totalInnings) return 'Extra Innings';
  return `${formatInningOrdinal(currentInning)} entrada`;
}

function formatGameDateTime(millis) {
  try {
    const d = new Date(millis);
    const datePart = new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(d);
    const timePart = new Intl.DateTimeFormat('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(d);
    return `${datePart} · ${timePart}`;
  } catch {
    return new Date(millis).toLocaleString();
  }
}

function buildRoleSubtitle(record) {
  if (record.role === 'STARTER') {
    return `Abridor · ${record.totalInnings} entradas`;
  }
  let s = `Relevista · Entró en la ${record.startingInning}ª entrada`;
  if (record.initialOuts > 0) {
    s += ` con ${record.initialOuts} ${record.initialOuts === 1 ? 'out' : 'outs'}`;
  }
  s += ` (${record.totalInnings} ent.)`;
  return s;
}

function exportTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==========================================
// RENDERER
// ==========================================
function render() {
  const root = document.getElementById('app-root');
  const dest = currentDest();
  const animClass = appState.navDir === 'back' ? 'screen-layer back-anim' : 'screen-layer';

  if (dest.type === 'HOME') {
    root.innerHTML = `<div class="${animClass}">${renderHomeScreen()}</div>`;
    bindHomeEvents();
  } else if (dest.type === 'GAME') {
    root.innerHTML = `<div class="${animClass}">${renderGameScreen(dest)}</div>`;
    bindGameEvents(dest);
  } else if (dest.type === 'STATS') {
    root.innerHTML = `<div class="${animClass}">${renderStatsScreen(dest)}</div>`;
    bindStatsEvents(dest);
  } else if (dest.type === 'SHARE') {
    root.innerHTML = `<div class="${animClass}">${renderShareScreen(dest)}</div>`;
    bindShareEvents(dest);
  } else if (dest.type === 'HISTORY') {
    root.innerHTML = `<div class="${animClass}">${renderHistoryScreen(dest)}</div>`;
    bindHistoryEvents(dest);
  } else if (dest.type === 'SETTINGS') {
    root.innerHTML = `<div class="${animClass}">${renderSettingsScreen()}</div>`;
    bindSettingsEvents();
  }
}

// ------------------------------------------
// 1. HOME SCREEN (PitchTrackerHomeScreen.kt)
// ------------------------------------------
function renderHomeScreen() {
  const selectedPitcher = appState.pitchers.find((p) => p.id === appState.selectedPitcherId) || null;
  const totalPitchers = appState.pitchers.length;

  let bannerSub = '';
  if (selectedPitcher) {
    bannerSub = `Seleccionado: ${selectedPitcher.name} #${selectedPitcher.jerseyNumber}`;
  } else if (totalPitchers === 0) {
    bannerSub = 'Usa la barra de herramientas para registrar tu primer pitcher.';
  } else {
    bannerSub = 'Toca una tarjeta para editar, ver estadisticas o iniciar un juego.';
  }

  const pitchersHtml = totalPitchers === 0
    ? `
      <div class="empty-card">
        ${mIcon('sports_baseball', 44, 'color:var(--md-primary);')}
        <div class="type-title-medium">No hay pitchers registrados</div>
        <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
          Presiona "+" en la barra de heramientas para registrar un pitcher.
        </div>
      </div>
    `
    : appState.pitchers.map((p) => {
        const isSelected = p.id === appState.selectedPitcherId;
        const hasActiveGame = !!appState.activeGamesByPitcherId[p.id];
        const handLabel = ThrowingHand[p.throwingHand]?.label || 'Derecho';
        return `
          <button class="pitcher-card ${isSelected ? 'selected' : ''}" data-pitcher-id="${esc(p.id)}">
            <div class="pitcher-badge cookie-badge">
              ${isSelected ? cookie9SidedSvg('var(--md-primary)') : ''}
              <span class="cookie-content">#${p.jerseyNumber}</span>
            </div>
            <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:4px;">
              <div class="type-title-medium" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${esc(p.name)}
              </div>
              <div class="pitcher-tags">
                <span class="pitcher-tag">${esc(handLabel)}</span>
                ${hasActiveGame ? '<span class="pitcher-tag">Juego activo</span>' : ''}
              </div>
              <div class="type-body-small" style="color:${isSelected ? 'color-mix(in srgb, var(--md-on-primary-container) 80%, transparent)' : 'var(--md-on-surface-variant)'};">
                ${p.totalGames} juegos
              </div>
            </div>
            ${isSelected ? mIcon('check_circle', 26, 'color:var(--md-primary);') : ''}
          </button>
        `;
      }).join('');

  return `
    <div class="home-scroll">
      <div class="hero-header">
        <div class="hero-brand-row">
          <button class="hero-settings-btn cookie-badge" id="btn-hero-settings" title="Configuración" aria-label="Abrir configuracion">
            ${cookie9SidedSvg('var(--md-primary-container)')}
            <span class="material-symbols-rounded icon-baseball">sports_baseball</span>
            <span class="material-symbols-rounded icon-gear">settings</span>
          </button>
          <div style="flex:1; min-width:0;">
            <div class="type-headline-large-emph">Pitch Tracker</div>
            <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
              Registro de estadisticas para pitchers
            </div>
          </div>
        </div>

        <div class="hero-banner ${selectedPitcher ? 'selected' : ''}">
          <div style="flex:1; min-width:0;">
            <div class="type-title-medium">Elige un pitcher o crea uno nuevo</div>
            <div class="type-body-medium hero-banner-sub">${esc(bannerSub)}</div>
          </div>
          ${selectedPitcher ? `
            <button class="icon-btn" id="btn-clear-selection" title="Deseleccionar pitcher" style="color:var(--md-on-primary-container);">
              ${mIcon('close', 24)}
            </button>
          ` : ''}
        </div>
      </div>

      <div class="section-header-row">
        <div class="type-title-medium">Pitchers registrados</div>
        <div class="count-pill">${totalPitchers}</div>
      </div>

      ${pitchersHtml}
    </div>

    <div class="floating-toolbar-wrap">
      <div class="floating-toolbar">
        <button class="icon-btn" id="tb-edit" title="Editar" ${!selectedPitcher ? 'disabled' : ''}>
          ${mIcon('edit', 22)}
        </button>
        <button class="icon-btn" id="tb-stats" title="Estadísticas" ${!selectedPitcher ? 'disabled' : ''}>
          ${mIcon('bar_chart', 22)}
        </button>
        <button class="toolbar-main-btn" id="tb-main">
          ${mIcon(selectedPitcher ? 'sports_baseball' : 'add', 20)}
          <span>${selectedPitcher ? 'Juego' : 'Nuevo'}</span>
        </button>
        <button class="icon-btn" id="tb-history" title="Historial" ${!selectedPitcher ? 'disabled' : ''}>
          ${mIcon('history', 22)}
        </button>
        <button class="icon-btn danger" id="tb-delete" title="Borrar" ${!selectedPitcher ? 'disabled' : ''}>
          ${mIcon('delete_outline', 22)}
        </button>
      </div>
    </div>
  `;
}

function bindHomeEvents() {
  const heroBtn = document.getElementById('btn-hero-settings');
  heroBtn?.addEventListener('click', () => {
    heroBtn.classList.add('morphing');
    setTimeout(() => {
      pushDest({ type: 'SETTINGS' });
    }, 450);
  });

  document.getElementById('btn-clear-selection')?.addEventListener('click', () => {
    appState.selectedPitcherId = null;
    appState.navDir = 'none';
    render();
  });

  document.querySelectorAll('.pitcher-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-pitcher-id');
      appState.selectedPitcherId = appState.selectedPitcherId === id ? null : id;
      appState.navDir = 'none';
      render();
    });
  });

  const selectedPitcher = appState.pitchers.find((p) => p.id === appState.selectedPitcherId) || null;
  const activeGame = selectedPitcher ? appState.activeGamesByPitcherId[selectedPitcher.id] : null;

  document.getElementById('tb-main')?.addEventListener('click', () => {
    if (!selectedPitcher) {
      openPitcherFormSheet(null);
    } else if (activeGame) {
      openActiveGameChoiceDialog(selectedPitcher, activeGame);
    } else {
      openStartGameSheet(selectedPitcher);
    }
  });

  document.getElementById('tb-edit')?.addEventListener('click', () => {
    if (selectedPitcher) openPitcherFormSheet(selectedPitcher);
  });

  document.getElementById('tb-stats')?.addEventListener('click', () => {
    if (!selectedPitcher) return;
    const careerCounters = Storage.loadPitcherCareerCounters(selectedPitcher.id);
    pushDest({
      type: 'STATS',
      pitcher: selectedPitcher,
      counters: careerCounters,
      subtitle: `Todos los juegos (${selectedPitcher.totalGames})`,
      savedLogs: [],
      isHomeScreenStats: true,
      showOnlySummary: true
    });
  });

  document.getElementById('tb-history')?.addEventListener('click', () => {
    if (!selectedPitcher) return;
    const finishedGames = Storage.loadFinishedGames(selectedPitcher.id);
    pushDest({
      type: 'HISTORY',
      pitcher: selectedPitcher,
      games: finishedGames
    });
  });

  document.getElementById('tb-delete')?.addEventListener('click', () => {
    if (selectedPitcher) openDeletePitcherDialog(selectedPitcher);
  });
}

function openPitcherFormSheet(initialPitcher) {
  let name = initialPitcher ? initialPitcher.name : '';
  let jersey = initialPitcher ? String(initialPitcher.jerseyNumber) : '';
  let hand = initialPitcher ? initialPitcher.throwingHand : 'RIGHT';
  let showError = false;

  const draw = () => {
    const modal = document.getElementById('modal-root');
    modal.innerHTML = `
      <div class="modal-backdrop" id="sheet-backdrop">
        <div class="bottom-sheet" onclick="event.stopPropagation()">
          <div class="sheet-drag-handle"></div>
          <div class="type-headline-small">${initialPitcher ? 'Editar pitcher' : 'Nuevo pitcher'}</div>

          <div class="outlined-field ${showError && !name.trim() ? 'error' : ''}">
            <label>Nombre</label>
            <input type="text" id="pf-name" placeholder="Nombre del pitcher" value="${esc(name)}" />
            ${showError && !name.trim() ? '<span class="error-text">Ingresa el nombre del pitcher</span>' : ''}
          </div>

          <div class="outlined-field ${showError && !jersey.trim() ? 'error' : ''}">
            <label>Numero</label>
            <input type="text" inputmode="numeric" maxlength="2" id="pf-jersey" placeholder="Numero del jugador" value="${esc(jersey)}" />
            ${showError && !jersey.trim() ? '<span class="error-text">Ingresa el numero del jugador</span>' : ''}
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="type-label-large" style="color:var(--md-on-surface-variant);">Brazo dominante</div>
            <div class="segmented-row">
              <button type="button" class="segmented-btn ${hand === 'LEFT' ? 'selected' : ''}" data-hand="LEFT">
                ${hand === 'LEFT' ? mIcon('check', 16) : ''} Zurdo
              </button>
              <button type="button" class="segmented-btn ${hand === 'RIGHT' ? 'selected' : ''}" data-hand="RIGHT">
                ${hand === 'RIGHT' ? mIcon('check', 16) : ''} Derecho
              </button>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:4px;">
            <button type="button" class="m3-btn m3-btn-text" id="pf-cancel">Cancelar</button>
            <button type="button" class="m3-btn m3-btn-primary" id="pf-save">
              ${initialPitcher ? 'Guardar' : 'Crear pitcher'}
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
    document.getElementById('pf-cancel').addEventListener('click', closeModals);
    const nameInput = document.getElementById('pf-name');
    const jerseyInput = document.getElementById('pf-jersey');

    nameInput.addEventListener('input', (e) => {
      name = e.target.value;
    });
    jerseyInput.addEventListener('input', (e) => {
      const clean = e.target.value.replace(/\D/g, '').slice(0, 2);
      e.target.value = clean;
      jersey = clean;
    });
    document.querySelectorAll('[data-hand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hand = btn.getAttribute('data-hand');
        draw();
      });
    });

    document.getElementById('pf-save').addEventListener('click', () => {
      const trimmed = name.trim();
      const num = parseInt(jersey.trim(), 10);
      if (!trimmed || Number.isNaN(num)) {
        showError = true;
        draw();
        return;
      }
      if (!initialPitcher) {
        const created = {
          id: generateUUID(),
          name: trimmed,
          jerseyNumber: num,
          throwingHand: hand,
          totalGames: 0,
          strikePercentage: 0
        };
        appState.pitchers = [created, ...appState.pitchers];
        appState.selectedPitcherId = created.id;
        Storage.savePitchers(appState.pitchers);
      } else {
        const updated = {
          ...initialPitcher,
          name: trimmed,
          jerseyNumber: num,
          throwingHand: hand
        };
        appState.pitchers = appState.pitchers.map((p) => (p.id === updated.id ? updated : p));
        Storage.savePitchers(appState.pitchers);
        if (appState.activeGamesByPitcherId[updated.id]) {
          appState.activeGamesByPitcherId[updated.id] = {
            ...appState.activeGamesByPitcherId[updated.id],
            pitcher: updated
          };
          Storage.saveActiveGames(appState.activeGamesByPitcherId);
        }
      }
      closeModals();
      appState.navDir = 'none';
      render();
    });
  };
  draw();
}

function openDeletePitcherDialog(pitcher) {
  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop center" id="dlg-backdrop">
      <div class="alert-dialog" onclick="event.stopPropagation()">
        <div class="type-headline-small">¿Borrar pitcher?</div>
        <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
          Se eliminaran los datos de ${esc(pitcher.name)} (#${pitcher.jerseyNumber}) del registro de estadisticas.
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
          <button class="m3-btn m3-btn-error" id="dlg-confirm">Borrar</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
  document.getElementById('dlg-cancel').addEventListener('click', closeModals);
  document.getElementById('dlg-confirm').addEventListener('click', () => {
    Storage.deletePitcherStats(pitcher.id);
    appState.pitchers = appState.pitchers.filter((p) => p.id !== pitcher.id);
    Storage.savePitchers(appState.pitchers);
    if (appState.activeGamesByPitcherId[pitcher.id]) {
      delete appState.activeGamesByPitcherId[pitcher.id];
      Storage.saveActiveGames(appState.activeGamesByPitcherId);
    }
    if (appState.selectedPitcherId === pitcher.id) appState.selectedPitcherId = null;
    closeModals();
    appState.navDir = 'none';
    render();
  });
}

function openActiveGameChoiceDialog(pitcher, activeGame) {
  const roleLabel = GameRole[activeGame.role]?.label || 'Abridor';
  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop center" id="dlg-backdrop">
      <div class="alert-dialog" onclick="event.stopPropagation()">
        <div class="type-headline-small">Juego activo</div>
        <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
          ${esc(pitcher.name)} ya tiene un juego iniciado (${esc(roleLabel)}<br>
          Entrada ${activeGame.startingInning} de ${activeGame.totalInnings}).<br>
          Deseas terminar el juego para iniciar uno nuevo?
        </div>
        <button class="m3-btn m3-btn-tonal m3-btn-full" id="dlg-new">Iniciar juego nuevo</button>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
          <button class="m3-btn m3-btn-primary" id="dlg-continue">Continuar más reciente</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
  document.getElementById('dlg-cancel').addEventListener('click', closeModals);
  document.getElementById('dlg-continue').addEventListener('click', () => {
    closeModals();
    openGameDestination(activeGame);
  });
  document.getElementById('dlg-new').addEventListener('click', () => {
    finishActiveGame(activeGame, null);
    closeModals();
    openStartGameSheet(pitcher);
  });
}

function openStartGameSheet(pitcher) {
  let role = 'STARTER';
  let initialOuts = 0;
  let totalInnings = 9;
  let startingInning = 1;

  const draw = () => {
    const modal = document.getElementById('modal-root');
    const relieverHtml = role === 'RELIEVER' ? `
      <div style="display:flex; flex-direction:column; gap:16px;">
        <div style="display:flex; flex-direction:column; gap:8px;">
          <div class="type-label-large" style="color:var(--md-on-surface-variant);">Outs al ingresar</div>
          <div class="segmented-row">
            ${[0, 1, 2].map((o) => `
              <button type="button" class="segmented-btn ${initialOuts === o ? 'selected' : ''}" data-init-outs="${o}">
                ${o === 1 ? '1 out' : `${o} outs`}
              </button>
            `).join('')}
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <div class="type-label-large" style="color:var(--md-on-surface-variant);">Entrada de relevo</div>
          ${[[1, 2, 3, 4, 5], [6, 7, 8, 9]].map((row) => `
            <div class="filter-chips-row">
              ${row.map((inn) => inn <= totalInnings
                ? `<button type="button" class="filter-chip ${startingInning === inn ? 'selected' : ''}" data-start-inn="${inn}">${inn}</button>`
                : `<div></div>`
              ).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    modal.innerHTML = `
      <div class="modal-backdrop" id="sheet-backdrop">
        <div class="bottom-sheet" onclick="event.stopPropagation()">
          <div class="sheet-drag-handle"></div>
          <div>
            <div class="type-headline-small">Iniciar juego</div>
            <div class="type-body-medium" style="color:var(--md-on-surface-variant);">#${pitcher.jerseyNumber} ${esc(pitcher.name)}</div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="type-label-large" style="color:var(--md-on-surface-variant);">Tipo de aparicion</div>
            <div class="segmented-row">
              <button type="button" class="segmented-btn ${role === 'STARTER' ? 'selected' : ''}" data-role="STARTER">Abridor</button>
              <button type="button" class="segmented-btn ${role === 'RELIEVER' ? 'selected' : ''}" data-role="RELIEVER">Relevista</button>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="type-label-large" style="color:var(--md-on-surface-variant);">Entradas de juego</div>
            <div class="segmented-row">
              ${[6, 7, 8, 9].map((inn) => `
                <button type="button" class="segmented-btn ${totalInnings === inn ? 'selected' : ''}" data-total-inn="${inn}">${inn}</button>
              `).join('')}
            </div>
          </div>

          ${relieverHtml}

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:4px;">
            <button type="button" class="m3-btn m3-btn-text" id="sg-cancel">Cancelar</button>
            <button type="button" class="m3-btn m3-btn-primary" id="sg-start">
              ${mIcon('play_arrow', 18)} Iniciar juego
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
    document.getElementById('sg-cancel').addEventListener('click', closeModals);
    document.querySelectorAll('[data-role]').forEach((b) => {
      b.addEventListener('click', () => {
        role = b.getAttribute('data-role');
        if (role === 'STARTER') {
          initialOuts = 0;
          startingInning = 1;
        }
        draw();
      });
    });
    document.querySelectorAll('[data-total-inn]').forEach((b) => {
      b.addEventListener('click', () => {
        totalInnings = Number(b.getAttribute('data-total-inn'));
        if (startingInning > totalInnings) startingInning = totalInnings;
        draw();
      });
    });
    document.querySelectorAll('[data-init-outs]').forEach((b) => {
      b.addEventListener('click', () => {
        initialOuts = Number(b.getAttribute('data-init-outs'));
        draw();
      });
    });
    document.querySelectorAll('[data-start-inn]').forEach((b) => {
      b.addEventListener('click', () => {
        startingInning = Number(b.getAttribute('data-start-inn'));
        draw();
      });
    });
    document.getElementById('sg-start').addEventListener('click', () => {
      const config = {
        gameId: generateUUID(),
        pitcher,
        role,
        initialOuts: role === 'RELIEVER' ? initialOuts : 0,
        startingInning: role === 'RELIEVER' ? startingInning : 1,
        totalInnings,
        startedAtMillis: Date.now()
      };
      Storage.initializeNewGamePlayState(config);
      appState.activeGamesByPitcherId[pitcher.id] = config;
      Storage.saveActiveGames(appState.activeGamesByPitcherId);
      closeModals();
      openGameDestination(config);
    });
  };
  draw();
}

function openGameDestination(config) {
  const playState = Storage.loadGamePlayState(config);
  appState.showGameSavedBanner = false;
  pushDest({
    type: 'GAME',
    config,
    playState
  });
}

function finishActiveGame(config, finalPlayState) {
  const updatedCount = Storage.saveFinishedGameStats(config, finalPlayState);
  delete appState.activeGamesByPitcherId[config.pitcher.id];
  Storage.saveActiveGames(appState.activeGamesByPitcherId);
  appState.pitchers = appState.pitchers.map((p) =>
    p.id === config.pitcher.id ? { ...p, totalGames: updatedCount } : p
  );
  Storage.savePitchers(appState.pitchers);
}

// ------------------------------------------
// 2. GAME SCREEN (GameScreen.kt)
// ------------------------------------------
function renderGameScreen(dest) {
  const { config, playState } = dest;
  const s = playState.snapshot;
  const stats = s.stats;
  const runnersCount = s.runners.length;
  const runs = statsRuns(stats);

  const subtitleHtml = appState.showGameSavedBanner
    ? `<span class="saved-badge">${mIcon('check_circle', 14)} ¡Guardado!</span>`
    : `<div class="type-body-small" style="color:var(--md-on-surface-variant);">Entrada ${s.currentInning} de ${config.totalInnings} · ${s.outs} outs · ${runs} C</div>`;

  const logsHtml = playState.logs.length === 0
    ? `
      <div style="border-radius:var(--shape-lg); background:var(--md-surface-container-low); padding:18px; color:var(--md-on-surface-variant);" class="type-body-medium">
        Aún no hay jugadas registradas. Pulsa una acción para comenzar.
      </div>
    `
    : playState.logs.map((entry) => `
      <div class="log-row">
        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
          ${mIcon('sports_baseball', 18, 'color:var(--md-primary); flex-shrink:0;')}
          <div style="min-width:0;">
            <div class="type-title-small">${esc(entry.title)}</div>
            ${entry.detail ? `<div class="type-body-small" style="color:var(--md-on-surface-variant);">${esc(entry.detail)}</div>` : ''}
          </div>
        </div>
        <span class="log-pill">E${entry.inning} · ${esc(entry.countSnapshot)}</span>
      </div>
    `).join('');

  return `
    <header class="top-app-bar">
      <button class="icon-btn" id="game-back" title="Volver">${mIcon('arrow_back')}</button>
      <div class="top-app-bar-title">
        <div class="type-title-medium title-text">#${config.pitcher.jerseyNumber} ${esc(config.pitcher.name)}</div>
        ${subtitleHtml}
      </div>
      <div class="top-app-bar-actions">
        <button class="icon-btn" id="game-top-stats" title="Estadísticas del juego">${mIcon('bar_chart')}</button>
        <button class="icon-btn" id="game-top-undo" title="Deshacer última acción" ${playState.logs.length === 0 ? 'disabled' : ''}>${mIcon('undo')}</button>
      </div>
    </header>

    <div class="game-scroll">
      <div class="counters-row">
        <div class="counter-pitches-card">
          <div class="type-label-large" style="opacity:0.8;">Lanzamientos</div>
          <div>
            <div class="type-headline-large">${s.gamePitches}</div>
            <div class="type-body-medium" style="font-weight:500; opacity:0.85;">${s.inningPitches} en la entrada</div>
          </div>
        </div>
        <div class="counters-right-col">
          <div class="counter-mini-card counter-count-card">
            <div class="type-label-medium" style="opacity:0.8;">Conteo</div>
            <div class="type-title-large" style="font-weight:800;">${s.balls}-${s.strikes}</div>
          </div>
          <div class="counter-mini-card counter-inning-card">
            <div class="type-label-medium" style="opacity:0.8;">Entrada</div>
            <div class="type-title-medium" style="font-weight:800;">${formatInningDisplay(s.currentInning, config.totalInnings)}</div>
          </div>
        </div>
      </div>

      <div class="situation-card">
        <div class="situation-row">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="type-label-large" style="color:var(--md-on-surface-variant);">Outs</span>
            <div class="dots-group">
              ${[0, 1, 2].map((i) => `<span class="status-dot ${i < s.outs ? 'out-active' : ''}"></span>`).join('')}
            </div>
          </div>
          <button class="m3-btn m3-btn-tonal" id="btn-record-run" style="padding:6px 12px;">
            + Carrera (${runs})
          </button>
        </div>

        <div class="situation-row">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="type-label-large" style="color:var(--md-on-surface-variant);">Corredores (${runnersCount}/3)</span>
            <div class="dots-group">
              ${[0, 1, 2].map((i) => `<span class="status-dot ${i < runnersCount ? 'runner-active' : ''}"></span>`).join('')}
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="tonal-icon-btn" id="btn-remove-runner" ${runnersCount === 0 ? 'disabled' : ''} title="Quitar corredor">${mIcon('remove', 18)}</button>
            <button class="tonal-icon-btn" id="btn-add-runner" ${runnersCount >= 3 ? 'disabled' : ''} title="Agregar corredor">${mIcon('add', 18)}</button>
          </div>
        </div>
      </div>

      <div class="actions-stack">
        <div class="actions-row-2">
          <button class="parent-action-btn center" id="act-ball" style="background:var(--md-secondary-container); color:var(--md-on-secondary-container);">
            <span>Bola</span>
          </button>
          <button class="parent-action-btn" id="act-strike" style="background:var(--md-primary); color:var(--md-on-primary);">
            <span>Strike</span>${mIcon('keyboard_arrow_right')}
          </button>
        </div>
        <button class="parent-action-btn" id="act-inplay" style="background:var(--md-tertiary-container); color:var(--md-on-tertiary-container);">
          <span>En Juego</span>${mIcon('keyboard_arrow_right')}
        </button>
        <div class="actions-row-2">
          <button class="parent-action-btn" id="act-out" style="background:var(--md-error-container); color:var(--md-on-error-container);">
            <span>Out</span>${mIcon('keyboard_arrow_right')}
          </button>
          <button class="parent-action-btn" id="act-special" style="background:var(--md-surface-container-high); color:var(--md-on-surface);">
            <span>Especial</span>${mIcon('keyboard_arrow_right')}
          </button>
        </div>
        <div class="actions-row-2">
          <button class="m3-btn m3-btn-tonal" id="act-stats" style="padding:14px; border-radius:var(--shape-lg);">
            ${mIcon('bar_chart', 20)} <span class="type-title-small" style="font-weight:700;">Estadísticas</span>
          </button>
          <button class="m3-btn m3-btn-error-container" id="act-finish" style="padding:14px; border-radius:var(--shape-lg);">
            ${mIcon('stop_circle', 20)} <span class="type-title-small" style="font-weight:700;">Terminar juego</span>
          </button>
        </div>
      </div>

      <div class="game-quick-stats">
        <div class="quick-stats-row">
          ${quickStatBadge('Bateadores', stats.battersFaced)}
          ${quickStatBadge('Hits', statsHits(stats))}
          ${quickStatBadge('BB', statsTotalWalks(stats))}
        </div>
        <div class="quick-stats-row">
          ${quickStatBadge('K', stats.strikeouts)}
          ${quickStatBadge('ER', stats.earnedRuns)}
          ${quickStatBadge('UER', stats.unearnedRuns)}
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; padding-top:4px;">
        <div style="display:flex; align-items:center; gap:8px;">
          ${mIcon('history', 20, 'color:var(--md-primary);')}
          <span class="type-title-medium">Registro (${playState.logs.length})</span>
        </div>
        <button class="m3-btn m3-btn-tonal" id="btn-undo-bottom" ${playState.logs.length === 0 ? 'disabled' : ''} style="padding:8px 14px;">
          ${mIcon('undo', 18)} Deshacer
        </button>
      </div>

      ${logsHtml}
    </div>
  `;
}

function quickStatBadge(label, value) {
  return `
    <div class="quick-stat-badge">
      <div class="type-label-small" style="color:var(--md-on-surface-variant);">${label}</div>
      <div class="type-title-medium" style="font-weight:800;">${value}</div>
    </div>
  `;
}

function dispatchGameAction(dest, action) {
  const prevInning = dest.playState.snapshot.currentInning;
  const next = applyGameAction(dest.playState, action);
  dest.playState = next;
  Storage.saveGamePlayState(dest.config.pitcher.id, next, dest.config.gameId);

  if (next.snapshot.currentInning > prevInning) {
    appState.showGameSavedBanner = true;
    clearTimeout(appState.savedBannerTimer);
    appState.savedBannerTimer = setTimeout(() => {
      appState.showGameSavedBanner = false;
      if (currentDest().type === 'GAME') {
        appState.navDir = 'none';
        render();
      }
    }, 2500);
  }
  appState.navDir = 'none';
  render();
}

function doUndoGameAction(dest) {
  const next = undoLastAction(dest.playState);
  dest.playState = next;
  Storage.saveGamePlayState(dest.config.pitcher.id, next, dest.config.gameId);
  appState.navDir = 'none';
  render();
}

function bindGameEvents(dest) {
  document.getElementById('game-back').addEventListener('click', popDest);
  const openGameStats = () => {
    const s = dest.playState.snapshot;
    pushDest({
      type: 'STATS',
      pitcher: dest.config.pitcher,
      counters: s.stats,
      subtitle: `Juego en curso · Entrada ${s.currentInning} de ${dest.config.totalInnings}`,
      savedLogs: [],
      isHomeScreenStats: false,
      showOnlySummary: false
    });
  };
  document.getElementById('game-top-stats').addEventListener('click', openGameStats);
  document.getElementById('act-stats').addEventListener('click', openGameStats);
  document.getElementById('game-top-undo').addEventListener('click', () => doUndoGameAction(dest));
  document.getElementById('btn-undo-bottom').addEventListener('click', () => doUndoGameAction(dest));

  document.getElementById('btn-add-runner').addEventListener('click', () => dispatchGameAction(dest, { type: 'ADJUST_RUNNERS', delta: +1 }));
  document.getElementById('btn-remove-runner').addEventListener('click', () => dispatchGameAction(dest, { type: 'ADJUST_RUNNERS', delta: -1 }));
  document.getElementById('btn-record-run').addEventListener('click', () => openRecordRunDialog(dest));

  document.getElementById('act-ball').addEventListener('click', () => dispatchGameAction(dest, { type: 'BALL' }));
  document.getElementById('act-strike').addEventListener('click', () => openStrikeSheet(dest));
  document.getElementById('act-inplay').addEventListener('click', () => openInPlaySheet(dest));
  document.getElementById('act-out').addEventListener('click', () => openOutSheet(dest));
  document.getElementById('act-special').addEventListener('click', () => openSpecialSheet(dest));
  document.getElementById('act-finish').addEventListener('click', () => openFinishGameDialog(dest));
}

function openStrikeSheet(dest) {
  let showDroppedThird = false;
  let droppedKind = 'DROPPED_THIRD_SWINGING';

  const draw = () => {
    const modal = document.getElementById('modal-root');
    if (!showDroppedThird) {
      modal.innerHTML = `
        <div class="modal-backdrop" id="sheet-backdrop">
          <div class="bottom-sheet" onclick="event.stopPropagation()">
            <div class="sheet-drag-handle"></div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div class="type-headline-small">Strike</div>
              <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
            </div>
            <button class="child-option-card" data-strike="CALLED"><span class="type-title-medium">Strike cantado</span></button>
            <button class="child-option-card" data-strike="SWINGING"><span class="type-title-medium">Strike abanicado</span></button>
            <button class="child-option-card" data-strike="FOUL"><span class="type-title-medium">Foul</span></button>
            <button class="child-option-card" id="sh-dropped">
              <span class="type-title-medium">Tercer Strike Caido</span>
              ${mIcon('keyboard_arrow_right', 22, 'color:var(--md-on-surface-variant);')}
            </button>
          </div>
        </div>
      `;
      document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
      document.getElementById('sh-close').addEventListener('click', closeModals);
      document.querySelectorAll('[data-strike]').forEach((b) => {
        b.addEventListener('click', () => {
          closeModals();
          dispatchGameAction(dest, { type: 'STRIKE', option: b.getAttribute('data-strike') });
        });
      });
      document.getElementById('sh-dropped').addEventListener('click', () => {
        showDroppedThird = true;
        draw();
      });
    } else {
      modal.innerHTML = `
        <div class="modal-backdrop" id="sheet-backdrop">
          <div class="bottom-sheet" onclick="event.stopPropagation()">
            <div class="sheet-drag-handle"></div>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="icon-btn" id="sh-back">${mIcon('arrow_back')}</button>
              <div class="type-headline-small" style="flex:1;">Tercer Strike Caido</div>
              <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
            </div>
            <div class="segmented-row">
              <button type="button" class="segmented-btn ${droppedKind === 'DROPPED_THIRD_CALLED' ? 'selected' : ''}" data-dk="DROPPED_THIRD_CALLED">Cantado</button>
              <button type="button" class="segmented-btn ${droppedKind === 'DROPPED_THIRD_SWINGING' ? 'selected' : ''}" data-dk="DROPPED_THIRD_SWINGING">Abanicado</button>
            </div>
            <div class="type-label-large" style="color:var(--md-on-surface-variant);">¿Resultado del corredor?</div>
            <button class="m3-btn m3-btn-error-container m3-btn-full" id="dt-out">Out</button>
            <div class="actions-row-2">
              <button class="m3-btn m3-btn-primary" id="dt-safe-wp">Safe · WP</button>
              <button class="m3-btn m3-btn-tonal" id="dt-safe-pb">Safe · PB</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
      document.getElementById('sh-close').addEventListener('click', closeModals);
      document.getElementById('sh-back').addEventListener('click', () => {
        showDroppedThird = false;
        draw();
      });
      document.querySelectorAll('[data-dk]').forEach((b) => {
        b.addEventListener('click', () => {
          droppedKind = b.getAttribute('data-dk');
          draw();
        });
      });
      document.getElementById('dt-out').addEventListener('click', () => {
        closeModals();
        dispatchGameAction(dest, { type: 'STRIKE', option: droppedKind, droppedOutcome: 'OUT', droppedCause: 'WILD_PITCH' });
      });
      document.getElementById('dt-safe-wp').addEventListener('click', () => {
        closeModals();
        dispatchGameAction(dest, { type: 'STRIKE', option: droppedKind, droppedOutcome: 'SAFE', droppedCause: 'WILD_PITCH' });
      });
      document.getElementById('dt-safe-pb').addEventListener('click', () => {
        closeModals();
        dispatchGameAction(dest, { type: 'STRIKE', option: droppedKind, droppedOutcome: 'SAFE', droppedCause: 'PASSED_BALL' });
      });
    }
  };
  draw();
}

function openInPlaySheet(dest) {
  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop" id="sheet-backdrop">
      <div class="bottom-sheet" onclick="event.stopPropagation()">
        <div class="sheet-drag-handle"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="type-headline-small">En Juego</div>
          <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
        </div>
        ${InPlayOptionList.map((opt) => `
          <button class="child-option-card" data-inplay="${opt.name}">
            <span class="type-title-medium">${esc(opt.label)}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
  document.getElementById('sh-close').addEventListener('click', closeModals);
  document.querySelectorAll('[data-inplay]').forEach((b) => {
    b.addEventListener('click', () => {
      closeModals();
      dispatchGameAction(dest, { type: 'IN_PLAY', option: b.getAttribute('data-inplay') });
    });
  });
}

function openOutSheet(dest) {
  const s = dest.playState.snapshot;
  const outs = s.outs;
  const runnersCount = s.runners.length;
  const hasRunners = runnersCount >= 1;
  const canDoublePlay = outs <= 1 && hasRunners;
  const canTriplePlay = outs === 0 && runnersCount >= 2;

  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop" id="sheet-backdrop">
      <div class="bottom-sheet" onclick="event.stopPropagation()">
        <div class="sheet-drag-handle"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="type-headline-small">Out</div>
          <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
        </div>
        ${OutOptionList.map((opt) => {
          let enabled = true;
          let hint = null;
          if (opt.name === 'PICKOFF' || opt.name === 'CATCHER_THROW' || opt.name === 'RUNNER_INTERFERENCE') {
            enabled = hasRunners;
            if (!enabled) hint = 'Requiere al menos 1 corredor en cuadro';
          } else if (opt.name === 'DOUBLE_PLAY') {
            enabled = canDoublePlay;
            if (!enabled) hint = 'Requiere ≤ 1 out y al menos 1 corredor en cuadro';
          } else if (opt.name === 'TRIPLE_PLAY') {
            enabled = canTriplePlay;
            if (!enabled) hint = 'Requiere 0 outs y al menos 2 corredores en cuadro';
          }
          return `
            <button class="child-option-card" data-out="${opt.name}" ${!enabled ? 'disabled' : ''}>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span class="type-title-medium">${esc(opt.label)}</span>
                ${hint ? `<span class="type-body-small" style="color:var(--md-on-surface-variant);">${esc(hint)}</span>` : ''}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
  document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
  document.getElementById('sh-close').addEventListener('click', closeModals);
  document.querySelectorAll('[data-out]').forEach((b) => {
    b.addEventListener('click', () => {
      const optName = b.getAttribute('data-out');
      if (optName === 'OTHER') {
        openOutOtherDialog(dest);
      } else if (optName === 'BATTER_INTERFERENCE') {
        openBatterInterferenceDialog(dest);
      } else {
        closeModals();
        dispatchGameAction(dest, { type: 'OUT', option: optName });
      }
    });
  });
}

function openSpecialSheet(dest) {
  const runnersCount = dest.playState.snapshot.runners.length;
  const canBalk = runnersCount >= 1;

  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop" id="sheet-backdrop">
      <div class="bottom-sheet" onclick="event.stopPropagation()">
        <div class="sheet-drag-handle"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="type-headline-small">Especial</div>
          <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
        </div>
        ${SpecialOptionList.map((opt) => {
          const enabled = opt.name === 'BALK' ? canBalk : true;
          const hint = (opt.name === 'BALK' && !canBalk) ? 'Requiere al menos 1 corredor en cuadro' : null;
          return `
            <button class="child-option-card" data-special="${opt.name}" ${!enabled ? 'disabled' : ''}>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span class="type-title-medium">${esc(opt.label)}</span>
                ${hint ? `<span class="type-body-small" style="color:var(--md-on-surface-variant);">${esc(hint)}</span>` : ''}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
  document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
  document.getElementById('sh-close').addEventListener('click', closeModals);
  document.querySelectorAll('[data-special]').forEach((b) => {
    b.addEventListener('click', () => {
      const optName = b.getAttribute('data-special');
      if (optName === 'OTHER') {
        openSpecialOtherDialog(dest);
      } else {
        closeModals();
        dispatchGameAction(dest, { type: 'SPECIAL', option: optName });
      }
    });
  });
}

function openOutOtherDialog(dest) {
  let annotation = '';
  let countsAsPitch = false;
  let completesPa = false;

  const draw = () => {
    document.getElementById('modal-root').innerHTML = `
      <div class="modal-backdrop center" id="dlg-backdrop">
        <div class="alert-dialog" onclick="event.stopPropagation()">
          <div class="type-headline-small">Otro tipo de Out</div>
          <div class="outlined-field">
            <label>Anotación</label>
            <input type="text" id="oo-ann" placeholder="Describe la jugada" value="${esc(annotation)}" />
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="type-body-medium">¿Sumar lanzamiento?</span>
            <button type="button" class="m3-switch ${countsAsPitch ? 'checked' : ''}" id="sw-pitch"></button>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="type-body-medium">¿Completó turno (BF/AB)?</span>
            <button type="button" class="m3-switch ${completesPa ? 'checked' : ''}" id="sw-pa"></button>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
            <button class="m3-btn m3-btn-primary" id="dlg-confirm">Registrar Out</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
    document.getElementById('dlg-cancel').addEventListener('click', closeModals);
    document.getElementById('oo-ann').addEventListener('input', (e) => { annotation = e.target.value; });
    document.getElementById('sw-pitch').addEventListener('click', () => { countsAsPitch = !countsAsPitch; draw(); });
    document.getElementById('sw-pa').addEventListener('click', () => { completesPa = !completesPa; draw(); });
    document.getElementById('dlg-confirm').addEventListener('click', () => {
      closeModals();
      dispatchGameAction(dest, {
        type: 'OUT',
        option: 'OTHER',
        annotation: annotation.trim(),
        countsAsPitch,
        completesPlateAppearance: completesPa
      });
    });
  };
  draw();
}

function openBatterInterferenceDialog(dest) {
  let countsAsPitch = true;
  const draw = () => {
    document.getElementById('modal-root').innerHTML = `
      <div class="modal-backdrop center" id="dlg-backdrop">
        <div class="alert-dialog" onclick="event.stopPropagation()">
          <div class="type-headline-small">Interferencia del bateador</div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="type-body-medium">¿Hubo lanzamiento?</span>
            <button type="button" class="m3-switch ${countsAsPitch ? 'checked' : ''}" id="sw-bi"></button>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
            <button class="m3-btn m3-btn-primary" id="dlg-confirm">Registrar Out</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
    document.getElementById('dlg-cancel').addEventListener('click', closeModals);
    document.getElementById('sw-bi').addEventListener('click', () => { countsAsPitch = !countsAsPitch; draw(); });
    document.getElementById('dlg-confirm').addEventListener('click', () => {
      closeModals();
      dispatchGameAction(dest, { type: 'OUT', option: 'BATTER_INTERFERENCE', countsAsPitch });
    });
  };
  draw();
}

function openSpecialOtherDialog(dest) {
  let annotation = '';
  document.getElementById('modal-root').innerHTML = `
    <div class="modal-backdrop center" id="dlg-backdrop">
      <div class="alert-dialog" onclick="event.stopPropagation()">
        <div class="type-headline-small">Otro evento especial</div>
        <div class="outlined-field">
          <label>Anotación</label>
          <input type="text" id="so-ann" placeholder="Escribe una anotación" />
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
          <button class="m3-btn m3-btn-primary" id="dlg-confirm">Registrar</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
  document.getElementById('dlg-cancel').addEventListener('click', closeModals);
  document.getElementById('so-ann').addEventListener('input', (e) => { annotation = e.target.value; });
  document.getElementById('dlg-confirm').addEventListener('click', () => {
    closeModals();
    dispatchGameAction(dest, { type: 'SPECIAL', option: 'OTHER', annotation: annotation.trim() });
  });
}

function openRecordRunDialog(dest) {
  document.getElementById('modal-root').innerHTML = `
    <div class="modal-backdrop center" id="dlg-backdrop">
      <div class="alert-dialog" onclick="event.stopPropagation()">
        <div class="type-headline-small">Registrar carrera</div>
        <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
          Selecciona si la carrera anotada es limpia o sucia:
        </div>
        <button class="m3-btn m3-btn-primary m3-btn-full" id="run-er">Carrera limpia (ER)</button>
        <button class="m3-btn m3-btn-tonal m3-btn-full" id="run-uer">Carrera sucia (UER)</button>
        <div style="display:flex; justify-content:flex-end;">
          <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
  document.getElementById('dlg-cancel').addEventListener('click', closeModals);
  document.getElementById('run-er').addEventListener('click', () => {
    closeModals();
    dispatchGameAction(dest, { type: 'RECORD_RUN', earned: true });
  });
  document.getElementById('run-uer').addEventListener('click', () => {
    closeModals();
    dispatchGameAction(dest, { type: 'RECORD_RUN', earned: false });
  });
}

function openFinishGameDialog(dest) {
  const p = dest.config.pitcher;
  document.getElementById('modal-root').innerHTML = `
    <div class="modal-backdrop center" id="dlg-backdrop">
      <div class="alert-dialog" onclick="event.stopPropagation()">
        <div class="type-headline-small">¿Terminar juego?</div>
        <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
          Se finalizará el juego actual de #${p.jerseyNumber} ${esc(p.name)} y se guardarán su registro de jugadas y estadísticas.
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button class="m3-btn m3-btn-text" id="dlg-cancel">Cancelar</button>
          <button class="m3-btn m3-btn-error" id="dlg-confirm">Terminar juego</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('dlg-backdrop').addEventListener('click', closeModals);
  document.getElementById('dlg-cancel').addEventListener('click', closeModals);
  document.getElementById('dlg-confirm').addEventListener('click', () => {
    finishActiveGame(dest.config, dest.playState);
    closeModals();
    popDest();
  });
}

// ------------------------------------------
// 3. GAME STATS SCREEN (GameStatsScreen.kt)
// ------------------------------------------
function renderStatsScreen(dest) {
  const { pitcher, counters, subtitle, savedLogs, showOnlySummary } = dest;
  const report = buildStatsReport(counters);
  const byCode = Object.fromEntries(report.allItems.map((i) => [i.code, i]));
  const sectionsToDisplay = showOnlySummary
    ? report.sections.filter((sec) => sec.id === 'calculated')
    : report.sections;

  const sectionsHtml = sectionsToDisplay.map((sec) => {
    const secTitle = sec.id === 'calculated' ? 'Resumen' : sec.title;
    return `
      <div class="section-header-row">
        <div class="type-title-medium">${esc(secTitle)}</div>
        <div class="count-pill" style="padding:3px 10px; font-size:12px;">${sec.items.length}</div>
      </div>
      <div class="stats-grid-2">
        ${sec.items.map((item) => `
          <div class="stat-grid-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <span class="stat-code-badge">${esc(item.code)}</span>
              <span class="type-title-large" style="color:var(--md-primary); font-weight:800;">${esc(item.value)}</span>
            </div>
            <div class="type-title-small" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(item.name)}</div>
            <div class="type-body-small" style="color:var(--md-on-surface-variant);">${esc(item.description)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }).join('');

  return `
    <header class="top-app-bar">
      <button class="icon-btn" id="stats-back" title="Volver">${mIcon('arrow_back')}</button>
      <div class="top-app-bar-title">
        <div class="type-title-medium title-text">Estadísticas · #${pitcher.jerseyNumber} ${esc(pitcher.name)}</div>
        <div class="type-body-small title-text" style="color:var(--md-on-surface-variant);">${esc(subtitle)}</div>
      </div>
      <div class="top-app-bar-actions">
        ${savedLogs.length > 0 ? `<button class="icon-btn" id="stats-top-logs" title="Ver registro de jugadas">${mIcon('history')}</button>` : ''}
      </div>
    </header>

    <div class="game-scroll" style="gap:10px;">
      <div class="stats-quick-banner">
        ${highlightPill('IP', byCode['IP']?.value || '0.0')}
        ${highlightPill('ERA', byCode['ERA']?.value || '0.00')}
        ${highlightPill('WHIP', byCode['WHIP']?.value || '0.00')}
        ${highlightPill('K', byCode['K']?.value || '0')}
        ${highlightPill('#P', byCode['#P']?.value || '0')}
        ${highlightPill('Strike%', byCode['Strike%']?.value || '0.00%')}
      </div>

      ${savedLogs.length > 0 ? `
        <button class="m3-btn m3-btn-tonal m3-btn-full" id="stats-btn-logs">
          ${mIcon('history', 18)} Ver registro de jugadas (${savedLogs.length})
        </button>
      ` : ''}

      ${sectionsHtml}

      ${showOnlySummary ? `
        <button class="m3-btn m3-btn-tonal m3-btn-full" id="stats-see-all" style="margin-top:6px;">
          ${mIcon('bar_chart', 18)} Ver todas las estadísticas
        </button>
      ` : ''}

      <button class="m3-btn m3-btn-primary m3-btn-full" id="stats-share" style="margin-top:4px; margin-bottom:12px;">
        ${mIcon('share', 18)} Compartir
      </button>
    </div>
  `;
}

function highlightPill(label, value) {
  return `
    <div class="highlight-pill">
      <span class="type-label-small" style="opacity:0.78;">${label}</span>
      <span class="type-title-medium" style="font-weight:800;">${esc(value)}</span>
    </div>
  `;
}

function bindStatsEvents(dest) {
  document.getElementById('stats-back').addEventListener('click', popDest);
  const openLogs = () => openSavedLogsSheet(dest.savedLogs);
  document.getElementById('stats-top-logs')?.addEventListener('click', openLogs);
  document.getElementById('stats-btn-logs')?.addEventListener('click', openLogs);
  document.getElementById('stats-see-all')?.addEventListener('click', () => {
    dest.showOnlySummary = false;
    appState.navDir = 'none';
    render();
  });
  document.getElementById('stats-share').addEventListener('click', () => {
    appState.showShareSavedBanner = false;
    pushDest({
      type: 'SHARE',
      pitcher: dest.pitcher,
      counters: dest.counters,
      subtitle: dest.subtitle
    });
  });
}

function openSavedLogsSheet(logs) {
  const modal = document.getElementById('modal-root');
  modal.innerHTML = `
    <div class="modal-backdrop" id="sheet-backdrop">
      <div class="bottom-sheet" onclick="event.stopPropagation()">
        <div class="sheet-drag-handle"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="type-title-large">Registro del juego (${logs.length})</div>
          <button class="icon-btn" id="sh-close">${mIcon('close')}</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${logs.map((entry) => `
            <div class="log-row">
              <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                ${mIcon('sports_baseball', 18, 'color:var(--md-primary); flex-shrink:0;')}
                <div style="min-width:0;">
                  <div class="type-title-small">${esc(entry.title)}</div>
                  ${entry.detail ? `<div class="type-body-small" style="color:var(--md-on-surface-variant);">${esc(entry.detail)}</div>` : ''}
                </div>
              </div>
              <span class="log-pill">E${entry.inning} · ${esc(entry.countSnapshot)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
  document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
  document.getElementById('sh-close').addEventListener('click', closeModals);
}

// ------------------------------------------
// 4. SHARE STATS SCREEN (ShareStatsScreen.kt)
// ------------------------------------------
function renderShareScreen(dest) {
  const { pitcher, counters, subtitle } = dest;
  const report = buildStatsReport(counters);
  const handLabel = ThrowingHand[pitcher.throwingHand]?.label || 'Derecho';

  const subtitleHtml = appState.showShareSavedBanner
    ? `<span class="saved-badge">${mIcon('check_circle', 14)} ¡Guardado!</span>`
    : `<div class="type-body-small title-text" style="color:var(--md-on-surface-variant);">${esc(subtitle)}</div>`;

  const sectionsHtml = report.sections.map((section) => {
    const cols = section.id === 'plate_summary' ? 5 : (section.id === 'in_play' ? 4 : 3);
    const totalCells = Math.ceil(section.items.length / cols) * cols;
    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const item = section.items[i];
      if (item) {
        cells.push(`
          <div class="compact-cell">
            <span style="font-size:9px; line-height:10px; font-weight:500; color:var(--md-on-surface-variant);">${esc(item.code)}</span>
            <span style="font-size:13px; line-height:15px; font-weight:700; color:var(--md-on-surface);">${esc(item.value)}</span>
          </div>
        `);
      } else {
        cells.push(`<div class="compact-cell"></div>`);
      }
    }
    return `
      <div style="display:flex; flex-direction:column; gap:2px;">
        <div style="font-size:9px; line-height:11px; font-weight:700; color:var(--md-on-surface-variant); text-transform:uppercase;">
          ${esc(section.title)}
        </div>
        <div class="compact-table" style="grid-template-columns: repeat(${cols}, 1fr);">
          ${cells.join('')}
        </div>
      </div>
    `;
  }).join('');

  return `
    <header class="top-app-bar">
      <button class="icon-btn" id="share-back" title="Volver">${mIcon('arrow_back')}</button>
      <div class="top-app-bar-title">
        <div class="type-title-medium title-text">#${pitcher.jerseyNumber} ${esc(pitcher.name)}</div>
        ${subtitleHtml}
      </div>
      <div class="top-app-bar-actions">
        <button class="icon-btn" id="share-save-img" title="Guardar imagen en galería">${mIcon('save_alt')}</button>
      </div>
    </header>

    <div class="share-sheet-wrap">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:flex-end;">
          <div style="min-width:0; flex:1;">
            <div style="font-size:15px; line-height:17px; font-weight:700; color:var(--md-on-surface);">#${pitcher.jerseyNumber} ${esc(pitcher.name)}</div>
            <div style="font-size:10px; line-height:12px; color:var(--md-on-surface-variant);">${esc(handLabel)} · ${esc(subtitle)}</div>
          </div>
          <div style="font-size:10px; font-weight:600; color:var(--md-primary);">Pitch Tracker</div>
        </div>
        <div style="height:1px; background:color-mix(in srgb, var(--md-outline-variant) 60%, transparent); margin-top:4px;"></div>
      </div>
      ${sectionsHtml}
    </div>
  `;
}

function bindShareEvents(dest) {
  document.getElementById('share-back').addEventListener('click', popDest);
  document.getElementById('share-save-img').addEventListener('click', () => exportShareSheetAsPng(dest));
}

function exportShareSheetAsPng(dest) {
  const { pitcher, counters, subtitle } = dest;
  const report = buildStatsReport(counters);
  const handLabel = ThrowingHand[pitcher.throwingHand]?.label || 'Derecho';
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue('--md-surface').trim() || '#F8F9FF';
  const fg = cs.getPropertyValue('--md-on-surface').trim() || '#181C24';
  const muted = cs.getPropertyValue('--md-on-surface-variant').trim() || '#44474F';
  const primary = cs.getPropertyValue('--md-primary').trim() || '#1A4B9C';
  const border = cs.getPropertyValue('--md-outline-variant').trim() || '#C4C6D0';

  const W = 1080;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const padX = 36;
  let y = 56;
  ctx.fillStyle = fg;
  ctx.font = 'bold 42px Roboto, sans-serif';
  ctx.fillText(`#${pitcher.jerseyNumber} ${pitcher.name}`, padX, y);

  ctx.fillStyle = primary;
  ctx.font = '600 28px Roboto, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Pitch Tracker', W - padX, y);
  ctx.textAlign = 'left';

  y += 34;
  ctx.fillStyle = muted;
  ctx.font = '26px Roboto, sans-serif';
  ctx.fillText(`${handLabel} · ${subtitle}`, padX, y);

  y += 22;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(W - padX, y);
  ctx.stroke();

  y += 42;
  const tableW = W - padX * 2;
  for (const section of report.sections) {
    const cols = section.id === 'plate_summary' ? 5 : (section.id === 'in_play' ? 4 : 3);
    const rows = Math.ceil(section.items.length / cols);
    ctx.fillStyle = muted;
    ctx.font = 'bold 24px Roboto, sans-serif';
    ctx.fillText(section.title.toUpperCase(), padX, y);
    y += 14;

    const cellW = tableW / cols;
    const cellH = section.id === 'calculated' ? 92 : 96;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * cellW;
        const cy = y + r * cellH;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, cy, cellW, cellH);

        const item = section.items[r * cols + c];
        if (item) {
          ctx.textAlign = 'center';
          ctx.fillStyle = muted;
          ctx.font = '500 23px Roboto, sans-serif';
          ctx.fillText(item.code, x + cellW / 2, cy + 34);

          ctx.fillStyle = fg;
          ctx.font = 'bold 34px Roboto, sans-serif';
          ctx.fillText(item.value, x + cellW / 2, cy + 74);
        }
      }
    }
    ctx.textAlign = 'left';
    y += rows * cellH + 42;
  }

  canvas.toBlob((blob) => {
    if (!blob) return;
    const safeName = pitcher.name.trim().replace(/[^A-Za-z0-9_-]/g, '_') || 'pitcher';
    triggerDownload(blob, `PitchTracker_${safeName}_${Date.now()}.png`);
    appState.showShareSavedBanner = true;
    appState.navDir = 'none';
    render();
    clearTimeout(appState.savedBannerTimer);
    appState.savedBannerTimer = setTimeout(() => {
      appState.showShareSavedBanner = false;
      if (currentDest().type === 'SHARE') {
        appState.navDir = 'none';
        render();
      }
    }, 2500);
  }, 'image/png');
}

// ------------------------------------------
// 5. GAME HISTORY SCREEN (GameHistoryScreen.kt)
// ------------------------------------------
function renderHistoryScreen(dest) {
  const { pitcher, games } = dest;
  const countLabel = `${games.length} ${games.length === 1 ? 'juego registrado' : 'juegos registrados'}`;

  const bodyHtml = games.length === 0
    ? `
      <div style="flex:1; display:flex; align-items:center; justify-content:center; padding:24px;">
        <div class="empty-card" style="width:100%;">
          ${mIcon('history', 40, 'color:var(--md-primary);')}
          <div class="type-title-medium">Aún no hay juegos finalizados</div>
          <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
            Cuando termines un juego, aparecerá aquí con su fecha, hora y estadísticas.
          </div>
        </div>
      </div>
    `
    : `
      <div class="game-scroll" style="gap:12px;">
        ${games.map((rec, idx) => {
          const dateText = formatGameDateTime(rec.finishedAtMillis);
          const roleSummary = buildRoleSubtitle(rec);
          const ipDisplay = `${Math.floor(rec.stats.totalOuts / 3)}.${rec.stats.totalOuts % 3}`;
          return `
            <button class="history-card" data-game-idx="${idx}">
              <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; align-items:center; gap:8px;">
                  ${mIcon('sports_baseball', 18, 'color:var(--md-primary);')}
                  <span class="type-title-small" style="font-weight:700;">${esc(dateText)}</span>
                </div>
                <div class="type-body-medium" style="color:var(--md-primary);">${esc(roleSummary)}</div>
                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                  <span class="mini-stat-pill">IP ${ipDisplay}</span>
                  <span class="mini-stat-pill">#P ${statsTotalPitches(rec.stats)}</span>
                  <span class="mini-stat-pill">K ${rec.stats.strikeouts || 0}</span>
                  <span class="mini-stat-pill">C ${statsRuns(rec.stats)}</span>
                </div>
              </div>
              ${mIcon('keyboard_arrow_right', 24, 'color:var(--md-on-surface-variant);')}
            </button>
          `;
        }).join('')}
      </div>
    `;

  return `
    <header class="top-app-bar">
      <button class="icon-btn" id="hist-back" title="Volver">${mIcon('arrow_back')}</button>
      <div class="top-app-bar-title">
        <div class="type-title-medium title-text">Historial · #${pitcher.jerseyNumber} ${esc(pitcher.name)}</div>
        <div class="type-body-small" style="color:var(--md-on-surface-variant);">${countLabel}</div>
      </div>
    </header>
    ${bodyHtml}
  `;
}

function bindHistoryEvents(dest) {
  document.getElementById('hist-back').addEventListener('click', popDest);
  document.querySelectorAll('.history-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-game-idx'));
      const game = dest.games[idx];
      if (!game) return;
      const formattedDate = formatGameDateTime(game.finishedAtMillis);
      pushDest({
        type: 'STATS',
        pitcher: dest.pitcher,
        counters: game.stats,
        subtitle: `${formattedDate} · ${buildRoleSubtitle(game)}`,
        savedLogs: game.logs || [],
        isHomeScreenStats: false,
        showOnlySummary: false
      });
    });
  });
}

// ------------------------------------------
// 6. SETTINGS SCREEN (SettingsScreen.kt)
// ------------------------------------------
function renderSettingsScreen() {
  const totalGames = appState.pitchers.reduce((sum, p) => sum + (p.totalGames || 0), 0);
  const empty = appState.pitchers.length === 0;

  return `
    <header class="top-app-bar">
      <button class="icon-btn" id="set-back" title="Volver">${mIcon('arrow_back')}</button>
      <div class="top-app-bar-title">
        <div class="type-title-large">Configuración</div>
      </div>
    </header>

    <div class="game-scroll" style="gap:20px;">
      <div class="settings-hero">
        <div class="cookie-badge" style="width:52px; height:52px;">
          ${cookie9SidedSvg('var(--md-primary)')}
          <span class="cookie-content">${mIcon('settings', 26, 'color:var(--md-on-primary);')}</span>
        </div>
        <div style="flex:1; min-width:0;">
          <div class="type-title-medium" style="font-weight:700;">Datos locales</div>
          <div class="type-body-medium" style="opacity:0.85;">${appState.pitchers.length} pitchers · ${totalGames} juegos en total</div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:12px;">
        <div class="type-title-medium" style="padding:0 4px;">Respaldo e intercambio (.stats)</div>

        <div class="settings-action-card ${empty ? 'disabled' : ''}">
          <div class="settings-circle-icon" style="background:var(--md-secondary-container); color:var(--md-on-secondary-container);">
            ${mIcon('person', 24)}
          </div>
          <div style="flex:1; min-width:0;">
            <div class="type-title-medium">Exportar un pitcher</div>
            <div class="type-body-small" style="color:var(--md-on-surface-variant);">
              ${empty ? 'No hay pitchers registrados para exportar' : 'Elige un pitcher y exporta sus juegos y estadisticas'}
            </div>
          </div>
          <button class="m3-btn m3-btn-primary" id="set-exp-one" ${empty ? 'disabled' : ''} style="padding:8px 14px; font-size:12px;">
            ${mIcon('file_upload', 16)} Elegir
          </button>
        </div>

        <div class="settings-action-card ${empty ? 'disabled' : ''}">
          <div class="settings-circle-icon" style="background:var(--md-tertiary-container); color:var(--md-on-tertiary-container);">
            ${mIcon('groups', 24)}
          </div>
          <div style="flex:1; min-width:0;">
            <div class="type-title-medium">Exportar todos los pitchers</div>
            <div class="type-body-small" style="color:var(--md-on-surface-variant);">
              ${empty ? 'No tienes pitchers registrados' : 'Exporta todos los pitchers, sus juegos y sus estadisticas'}
            </div>
          </div>
          <button class="m3-btn m3-btn-primary" id="set-exp-all" ${empty ? 'disabled' : ''} style="padding:8px 14px; font-size:12px;">
            ${mIcon('file_upload', 16)} Exportar
          </button>
        </div>

        <div class="settings-action-card">
          <div class="settings-circle-icon" style="background:var(--md-primary-container); color:var(--md-on-primary-container);">
            ${mIcon('file_download', 24)}
          </div>
          <div style="flex:1; min-width:0;">
            <div class="type-title-medium">Importar datos</div>
            <div class="type-body-small" style="color:var(--md-on-surface-variant);">
              Abre un archivo .stats para importar pitchers, juegos y estadisticas
            </div>
          </div>
          <button class="m3-btn m3-btn-primary" id="set-imp" style="padding:8px 14px; font-size:12px;">
            ${mIcon('file_download', 16)} Importar
          </button>
          <input type="file" id="set-file-input" style="display:none;" />
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <div class="type-title-medium" style="padding:0 4px;">Tema de la aplicación</div>
        <div class="segmented-row">
          <button type="button" class="segmented-btn ${appState.themePref === 'system' ? 'selected' : ''}" data-theme-pref="system">Sistema</button>
          <button type="button" class="segmented-btn ${appState.themePref === 'light' ? 'selected' : ''}" data-theme-pref="light">Claro</button>
          <button type="button" class="segmented-btn ${appState.themePref === 'dark' ? 'selected' : ''}" data-theme-pref="dark">Oscuro</button>
        </div>
      </div>
    </div>
  `;
}

function bindSettingsEvents() {
  document.getElementById('set-back').addEventListener('click', popDest);
  document.getElementById('set-exp-one')?.addEventListener('click', openExportPitcherPickerSheet);

  document.getElementById('set-exp-all')?.addEventListener('click', async () => {
    if (!appState.pitchers.length) return;
    const blob = await Storage.buildExportBlob('all', appState.pitchers, appState.activeGamesByPitcherId);
    triggerDownload(blob, `pitchtracker_todos_${exportTimestamp()}.stats`);
    showSnackbar(`Exportación completada: ${appState.pitchers.length} pitcher(s)`);
  });

  const fileInput = document.getElementById('set-file-input');
  document.getElementById('set-imp').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const summary = await Storage.importStatsBuffer(buf);
      reloadFromStorage();
      const parts = [];
      if (summary.importedPitchers > 0) parts.push(`${summary.importedPitchers} pitcher(s) nuevo(s)`);
      if (summary.updatedPitchers > 0) parts.push(`${summary.updatedPitchers} actualizado(s)`);
      parts.push(`${summary.importedGames} juego(s) agregado(s)`);
      if (summary.skippedGames > 0) parts.push(`${summary.skippedGames} duplicado(s) omitido(s)`);
      appState.navDir = 'none';
      render();
      showSnackbar(`Importado: ${parts.join(', ')}`);
    } catch (err) {
      showSnackbar(err.message || 'El archivo seleccionado no es un respaldo .stats válido');
    }
    fileInput.value = '';
  });

  document.querySelectorAll('[data-theme-pref]').forEach((b) => {
    b.addEventListener('click', () => {
      appState.themePref = b.getAttribute('data-theme-pref');
      localStorage.setItem('pitchtracker_theme_pref', appState.themePref);
      applyTheme();
      appState.navDir = 'none';
      render();
    });
  });
}

function openExportPitcherPickerSheet() {
  let selectedId = appState.pitchers[0]?.id || null;

  const draw = () => {
    const selectedPitcher = appState.pitchers.find((p) => p.id === selectedId) || null;
    document.getElementById('modal-root').innerHTML = `
      <div class="modal-backdrop" id="sheet-backdrop">
        <div class="bottom-sheet" onclick="event.stopPropagation()">
          <div>
            <div class="type-headline-small">Exportar pitcher</div>
            <div class="type-body-medium" style="color:var(--md-on-surface-variant);">
              Selecciona el pitcher que deseas guardar en un archivo .stats.
            </div>
          </div>

          <div style="max-height:320px; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">
            ${appState.pitchers.map((p) => {
              const isSelected = p.id === selectedId;
              const hasActive = !!appState.activeGamesByPitcherId[p.id];
              const hand = ThrowingHand[p.throwingHand]?.label || 'Derecho';
              return `
                <button class="pitcher-card ${isSelected ? 'selected' : ''}" data-pick-id="${esc(p.id)}">
                  <div class="pitcher-badge cookie-badge" style="width:44px; height:44px; font-size:14px;">
                    ${isSelected ? cookie9SidedSvg('var(--md-primary)') : ''}
                    <span class="cookie-content">#${p.jerseyNumber}</span>
                  </div>
                  <div style="flex:1; min-width:0;">
                    <div class="type-title-medium">${esc(p.name)}</div>
                    <div class="type-body-small" style="color:var(--md-on-surface-variant);">
                      ${esc(hand)} · ${p.totalGames} juegos${hasActive ? ' · Juego activo' : ''}
                    </div>
                  </div>
                  ${isSelected ? mIcon('check_circle', 22, 'color:var(--md-primary);') : ''}
                </button>
              `;
            }).join('')}
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button class="m3-btn m3-btn-text" id="ep-cancel">Cancelar</button>
            <button class="m3-btn m3-btn-primary" id="ep-confirm" ${!selectedPitcher ? 'disabled' : ''}>
              ${mIcon('file_upload', 18)} Exportar .stats
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sheet-backdrop').addEventListener('click', closeModals);
    document.getElementById('ep-cancel').addEventListener('click', closeModals);
    document.querySelectorAll('[data-pick-id]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedId = b.getAttribute('data-pick-id');
        draw();
      });
    });
    document.getElementById('ep-confirm').addEventListener('click', async () => {
      if (!selectedPitcher) return;
      const activeMap = appState.activeGamesByPitcherId[selectedPitcher.id]
        ? { [selectedPitcher.id]: appState.activeGamesByPitcherId[selectedPitcher.id] }
        : {};
      const blob = await Storage.buildExportBlob('single', [selectedPitcher], activeMap);
      const safeName = selectedPitcher.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'pitcher';
      triggerDownload(blob, `${safeName}_${selectedPitcher.jerseyNumber}_${exportTimestamp()}.stats`);
      closeModals();
      showSnackbar(`Exportación completada: ${selectedPitcher.name} #${selectedPitcher.jerseyNumber}`);
    });
  };
  draw();
}

// Init
applyTheme();
reloadFromStorage();
render();
