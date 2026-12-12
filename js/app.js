/**
 * SnoeiGids — Hoofdapplicatie (camera, foto-upload, soort-herkenning,
 * snoeistrepen-canvas, kalender en interactief stappenplan).
 */

import {
  PLANTS,
  CATEGORIES,
  CUSTOM_STYLES,
  PRUNING_GUIDES,
  MONTHS_SHORT,
  MONTHS_FULL,
  createCustomPlant,
  evaluateSeasonStatus,
  searchPlants
} from './plants.js';

import {
  analyzePlantImage,
  identifyPlantLocally,
  identifyWithPlantNet,
  generatePruningPlan
} from './analyzer.js';

import { PruningCanvas } from './canvas.js';

// ---- Applicatiestatus ----
const state = {
  image: null,
  imageBlob: null,
  analysis: null,
  selectedPlant: PLANTS[0],
  selectedCategory: 'all',
  searchQuery: '',
  intensity: 'normal', // 'light' | 'normal' | 'heavy'
  month: new Date().getMonth() + 1, // 1..12
  suggestions: [],
  plan: null,
  selectedCutId: null,
  compareHidden: false,
  cameraStream: null,
  facingMode: 'environment',
  plantNetKey: localStorage.getItem('snoeigids_plantnet_key') || ''
};

// ---- DOM Referenties ----
const el = {
  uploadStage: document.getElementById('upload-stage'),
  editorStage: document.getElementById('editor-stage'),
  dropzone: document.getElementById('dropzone'),
  btnCamera: document.getElementById('btn-camera'),
  btnUpload: document.getElementById('btn-upload'),
  inputCamera: document.getElementById('input-camera'),
  inputFile: document.getElementById('input-file'),
  btnNewPhoto: document.getElementById('btn-new-photo'),
  btnToggleCompare: document.getElementById('btn-toggle-compare'),
  editorStatusText: document.getElementById('editor-status-text'),

  canvas: document.getElementById('pruning-canvas'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnZoomReset: document.getElementById('btn-zoom-reset'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  chkTarget: document.getElementById('chk-target'),
  chkShade: document.getElementById('chk-shade'),
  chkNumbers: document.getElementById('chk-numbers'),
  btnDeleteCut: document.getElementById('btn-delete-cut'),
  btnResetCuts: document.getElementById('btn-reset-cuts'),
  btnDownload: document.getElementById('btn-download'),
  modeHint: document.getElementById('mode-hint'),

  activeCutBadge: document.getElementById('active-cut-badge'),
  activeCutTitle: document.getElementById('active-cut-title'),
  activeCutType: document.getElementById('active-cut-type'),
  activeCutReason: document.getElementById('active-cut-reason'),
  activeCutHowtoWrap: document.getElementById('active-cut-howto-wrap'),
  activeCutHowto: document.getElementById('active-cut-howto'),
  activeCutEffectWrap: document.getElementById('active-cut-effect-wrap'),
  activeCutEffect: document.getElementById('active-cut-effect'),
  activeCutTip: document.getElementById('active-cut-tip'),
  cutCounter: document.getElementById('cut-counter'),
  btnPrevCut: document.getElementById('btn-prev-cut'),
  btnNextCut: document.getElementById('btn-next-cut'),

  btnAutoIdentify: document.getElementById('btn-auto-identify'),
  suggestionsBox: document.getElementById('suggestions-box'),
  suggestionsSourceLabel: document.getElementById('suggestions-source-label'),
  suggestionsList: document.getElementById('suggestions-list'),
  plantSearch: document.getElementById('plant-search'),
  categoryChips: document.getElementById('category-chips'),
  plantList: document.getElementById('plant-list'),
  btnToggleCustom: document.getElementById('btn-toggle-custom'),
  customForm: document.getElementById('custom-plant-form'),
  customName: document.getElementById('custom-name'),
  customStyle: document.getElementById('custom-style'),

  plantName: document.getElementById('plant-name'),
  plantLatin: document.getElementById('plant-latin'),
  seasonBadge: document.getElementById('season-badge'),
  monthSelect: document.getElementById('month-select'),
  seasonBanner: document.getElementById('season-banner'),
  monthBar: document.getElementById('month-bar'),
  plantSummary: document.getElementById('plant-summary'),
  plantAngle: document.getElementById('plant-angle'),
  guideHeading: document.getElementById('guide-heading'),
  guideIntro: document.getElementById('guide-intro'),
  guideSteps: document.getElementById('guide-steps'),
  stepsSection: document.getElementById('steps-section'),
  cutsList: document.getElementById('cuts-list'),
  toolsList: document.getElementById('tools-list'),
  warningsList: document.getElementById('warnings-list'),

  cameraModal: document.getElementById('camera-modal'),
  cameraVideo: document.getElementById('camera-video'),
  btnSwitchCamera: document.getElementById('btn-switch-camera'),
  btnCaptureShot: document.getElementById('btn-capture-shot'),
  btnCameraFallback: document.getElementById('btn-camera-fallback'),

  settingsModal: document.getElementById('settings-modal'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  inputPlantNetKey: document.getElementById('input-plantnet-key'),
  btnClearKey: document.getElementById('btn-clear-key'),
  btnSaveSettings: document.getElementById('btn-save-settings'),

  toast: document.getElementById('toast')
};

// ---- Canvas Controller ----
const pruningCanvas = new PruningCanvas(el.canvas, {
  onSelectCut: (cut) => {
    state.selectedCutId = cut.id;
    renderActiveCut();
    renderCutsList();
    updateDeleteButton();
  },
  onCutsChanged: (cuts, selectedId) => {
    if (state.plan) state.plan.cuts = cuts;
    state.selectedCutId = selectedId;
    renderActiveCut();
    renderCutsList();
    updateDeleteButton();
  },
  onZoomChanged: (zoom) => {
    const pct = Math.round(zoom * 100);
    el.btnZoomReset.textContent = `${pct}%`;
    el.btnZoomOut.disabled = zoom <= 1.01;
    el.btnZoomIn.disabled = zoom >= 3.98;
  }
});

// ---- Initialisatie ----
function init() {
  populateCategories();
  populateCustomStyles();
  populateMonthSelect();
  renderPlantList();
  renderAdvicePanel();
  bindEvents();
}

function populateCategories() {
  el.categoryChips.innerHTML = CATEGORIES.map(c => `
    <button type="button" class="cat-chip ${c.id === state.selectedCategory ? 'active' : ''}" data-cat="${c.id}">
      ${c.label}
    </button>
  `).join('');
}

function populateCustomStyles() {
  el.customStyle.innerHTML = CUSTOM_STYLES.map(s => `
    <option value="${s.id}">${s.label} — ${s.desc}</option>
  `).join('');
}

function populateMonthSelect() {
  const currentMonth = new Date().getMonth() + 1;
  el.monthSelect.innerHTML = MONTHS_FULL.map((name, i) => {
    const m = i + 1;
    const label = m === currentMonth
      ? `${capitalize(name)} (nu)`
      : capitalize(name);
    return `<option value="${m}" ${m === state.month ? 'selected' : ''}>${label}</option>`;
  }).join('');
}

// ---- Foto laden & analyseren ----
async function loadPhotoFromFile(file, forcedPlantId = null) {
  if (!file) return;
  state.imageBlob = file;
  const url = URL.createObjectURL(file);

  try {
    const img = await loadImageElement(url);
    await handleLoadedImage(img, forcedPlantId);
  } catch (err) {
    console.error(err);
    showToast('Kon deze foto niet openen. Probeer een JPG of PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadDemoPhoto(src, plantId) {
  try {
    showToast('Voorbeeldfoto wordt geanalyseerd...');
    const res = await fetch(src);
    const blob = await res.blob();
    state.imageBlob = blob;
    const img = await loadImageElement(src);
    await handleLoadedImage(img, plantId);
  } catch (err) {
    console.error(err);
    showToast('Voorbeeldfoto laden mislukt.');
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function handleLoadedImage(img, forcedPlantId = null) {
  state.image = img;
  state.compareHidden = false;
  pruningCanvas.setOptions({ showOverlay: true });
  el.btnToggleCompare.querySelector('span').textContent = 'Zonder strepen';

  // Toon editor-stage
  el.uploadStage.classList.add('hidden');
  el.editorStage.classList.remove('hidden');
  el.btnAutoIdentify.disabled = false;

  // Analyseer echte pixels van de boom/struik
  state.analysis = analyzePlantImage(img);
  pruningCanvas.setImage(img);

  // Automatische lokale suggesties direct berekenen
  state.suggestions = identifyPlantLocally(state.analysis);

  if (forcedPlantId) {
    const matched = PLANTS.find(p => p.id === forcedPlantId);
    if (matched) state.selectedPlant = matched;
  } else if (state.suggestions.length > 0 && !state.selectedPlant) {
    state.selectedPlant = state.suggestions[0].plant;
  } else if (!forcedPlantId && state.suggestions.length > 0) {
    // Zet automatisch de sterkste lokale match als startpunt, gebruiker kan met 1 klik wisselen
    state.selectedPlant = state.suggestions[0].plant;
  }

  renderSuggestions('Lokale beeldanalyse (tik om te wisselen):');
  renderPlantList();
  recomputePruningPlan();
  renderAdvicePanel();

  if (window.innerWidth <= 960) {
    el.editorStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function recomputePruningPlan() {
  if (!state.analysis || !state.selectedPlant) return;
  const plan = generatePruningPlan(state.analysis, state.selectedPlant, {
    intensity: state.intensity,
    month: state.month
  });
  state.plan = plan;
  state.selectedCutId = plan.cuts[0]?.id || null;
  pruningCanvas.setPlan(plan);
  el.editorStatusText.textContent = plan.summaryNote;
  renderActiveCut();
  renderCutsList();
  updateDeleteButton();
}

// ---- Plantherkenning (lokaal of via optionele PlantNet API) ----
async function runPlantIdentification() {
  if (!state.analysis) return;

  if (state.plantNetKey && state.imageBlob) {
    el.btnAutoIdentify.disabled = true;
    showToast('Plant wordt opgezocht via Pl@ntNet...');
    try {
      const results = await identifyWithPlantNet(state.imageBlob, state.plantNetKey);
      if (results.length > 0) {
        state.suggestions = results;
        const firstMatched = results.find(r => r.plant);
        if (firstMatched) {
          selectPlant(firstMatched.plant);
          showToast(`Herkend als ${firstMatched.plant.name} (${firstMatched.confidence}%)`);
        } else {
          // Gebruik de gedetecteerde naam als custom plant
          const custom = createCustomPlant(results[0].detectedName, 'new_wood_hard');
          selectPlant(custom);
          showToast(`Herkend als ${results[0].detectedName}`);
        }
        renderSuggestions('Herkend via Pl@ntNet:');
        el.btnAutoIdentify.disabled = false;
        return;
      }
    } catch (err) {
      console.warn('PlantNet fallback naar lokaal:', err);
      showToast('Pl@ntNet niet bereikbaar — lokale beeldanalyse gebruikt.');
    } finally {
      el.btnAutoIdentify.disabled = false;
    }
  }

  // Lokale visuele herkenning
  state.suggestions = identifyPlantLocally(state.analysis);
  if (state.suggestions[0]?.plant) {
    selectPlant(state.suggestions[0].plant);
    showToast(`Meest waarschijnlijke match: ${state.suggestions[0].plant.name} (kies gerust een andere soort)`);
  }
  renderSuggestions('Beste matches op basis van vorm & kleuren:');
}

function renderSuggestions(labelText) {
  if (!state.suggestions || state.suggestions.length === 0) {
    el.suggestionsBox.classList.add('hidden');
    return;
  }
  el.suggestionsBox.classList.remove('hidden');
  el.suggestionsSourceLabel.textContent = labelText;

  el.suggestionsList.innerHTML = state.suggestions.map((s, idx) => {
    const label = s.plant ? s.plant.name : s.detectedName;
    const isActive = s.plant && state.selectedPlant?.id === s.plant.id;
    return `
      <button type="button" class="suggestion-chip ${isActive ? 'active' : ''}" data-sug-idx="${idx}">
        <span>${escapeHtml(label)}</span>
        <span class="pct">${s.confidence}%</span>
      </button>
    `;
  }).join('');
}

// ---- Plant selecteren & lijst renderen ----
function selectPlant(plant) {
  state.selectedPlant = plant;
  renderPlantList();
  renderAdvicePanel();
  if (state.suggestions.length) {
    renderSuggestions(el.suggestionsSourceLabel.textContent);
  }
  if (state.analysis) {
    recomputePruningPlan();
  }
}

function renderPlantList() {
  const results = searchPlants(state.searchQuery, state.selectedCategory);
  if (results.length === 0) {
    el.plantList.innerHTML = `
      <div class="muted small" style="padding: 12px 6px;">
        Geen soort gevonden voor "<strong>${escapeHtml(state.searchQuery)}</strong>". Gebruik hieronder <em>"Geef zelf in"</em> om elke gewenste boom of struik toe te voegen.
      </div>
    `;
    return;
  }

  const styleLabels = {
    fruit_open: 'Fruitboom',
    new_wood_hard: 'Nieuw hout',
    old_wood_light: 'Oud hout',
    hedge_trapezoid: 'Haag',
    subshrub_dome: 'Koepelsnoei',
    ornamental_min: 'Sierboom',
    climber_spur: 'Klimplant',
    berry_cane: 'Oud hout weg'
  };

  el.plantList.innerHTML = results.map(p => {
    const active = state.selectedPlant?.id === p.id;
    return `
      <button type="button" class="plant-item ${active ? 'active' : ''}" data-plant-id="${p.id}" role="option" aria-selected="${active}">
        <div class="plant-item-main">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${escapeHtml(p.latin)}</span>
        </div>
        <span class="plant-tag">${styleLabels[p.pruningStyle] || 'Snoei'}</span>
      </button>
    `;
  }).join('');
}

// ---- Snoei-adviespaneel & Kalender ----
function renderAdvicePanel() {
  const p = state.selectedPlant;
  if (!p) return;

  el.plantName.textContent = p.name;
  el.plantLatin.textContent = p.latin;
  el.plantSummary.textContent = p.summary;
  el.plantAngle.textContent = p.angleAdvice;

  // Seizoensstatus
  const status = evaluateSeasonStatus(p, state.month);
  el.seasonBadge.textContent = status.badge;
  el.seasonBadge.className = `status-badge status-${status.level}`;

  el.seasonBanner.textContent = status.message;
  el.seasonBanner.className = `season-banner level-${status.level}`;

  // 12-maanden kalender
  el.monthBar.innerHTML = MONTHS_SHORT.map((letter, idx) => {
    const m = idx + 1;
    let cls = 'month-cell';
    if (p.mainMonths.includes(m)) cls += ' main';
    else if (p.lightMonths.includes(m)) cls += ' light';
    else if (p.avoidMonths.includes(m)) cls += ' avoid';
    if (m === state.month) cls += ' selected';
    return `<button type="button" class="${cls}" data-month="${m}" title="${capitalize(MONTHS_FULL[idx])}">${letter}</button>`;
  }).join('');

  // Uitgebreide stap-voor-stap uitleg
  const guide = PRUNING_GUIDES[p.pruningStyle] || PRUNING_GUIDES.new_wood_hard;
  el.guideHeading.textContent = guide.heading;
  el.guideIntro.textContent = guide.intro;
  el.guideSteps.innerHTML = guide.steps.map(st => `
    <div class="guide-step-card">
      <strong>${escapeHtml(st.title)}</strong>
      <p>${escapeHtml(st.text)}</p>
    </div>
  `).join('');

  // Gereedschap
  el.toolsList.innerHTML = p.tools.map(t => `<span class="tool-pill">${escapeHtml(t)}</span>`).join('');

  // Waarschuwingen
  el.warningsList.innerHTML = p.warnings.map(w => `<li>${escapeHtml(w)}</li>`).join('');
}

// ---- Geselecteerde snede & Stappenlijst ----
function renderActiveCut() {
  const cuts = state.plan?.cuts || [];
  if (!cuts.length) {
    el.activeCutBadge.textContent = '–';
    el.activeCutTitle.textContent = 'Geen snoeistrepen aanwezig';
    el.activeCutType.textContent = 'Voeg een streep toe';
    el.activeCutReason.textContent = 'Klik op "+ Streep tekenen" om zelf een snoeilijn op de foto te zetten, of klik op "Herstel advies".';
    el.activeCutHowtoWrap.classList.add('hidden');
    el.activeCutEffectWrap.classList.add('hidden');
    el.activeCutTip.textContent = '';
    el.cutCounter.textContent = '0 / 0';
    return;
  }

  let idx = cuts.findIndex(c => c.id === state.selectedCutId);
  if (idx === -1) {
    idx = 0;
    state.selectedCutId = cuts[0].id;
  }
  const cut = cuts[idx];
  const isSecondary = cut.type === 'secondary';

  el.activeCutBadge.textContent = String(cut.number);
  el.activeCutBadge.className = `cut-badge ${isSecondary ? 'secondary' : ''}`;
  el.activeCutTitle.textContent = cut.title;
  el.activeCutType.textContent = isSecondary ? 'Optioneel / Verjonging' : 'Hoofdsnoei';
  el.activeCutType.className = `cut-type-pill ${isSecondary ? 'secondary' : ''}`;
  el.activeCutReason.textContent = cut.reason;

  if (cut.howTo) {
    el.activeCutHowtoWrap.classList.remove('hidden');
    el.activeCutHowto.textContent = cut.howTo;
  } else {
    el.activeCutHowtoWrap.classList.add('hidden');
  }

  if (cut.effect) {
    el.activeCutEffectWrap.classList.remove('hidden');
    el.activeCutEffect.textContent = cut.effect;
  } else {
    el.activeCutEffectWrap.classList.add('hidden');
  }

  el.activeCutTip.innerHTML = `<strong>Tip:</strong> ${escapeHtml(cut.tip || state.selectedPlant.angleAdvice)}`;
  el.cutCounter.textContent = `${idx + 1} / ${cuts.length}`;
}

function renderCutsList() {
  const cuts = state.plan?.cuts || [];
  if (!cuts.length) {
    el.stepsSection.classList.add('hidden');
    return;
  }
  el.stepsSection.classList.remove('hidden');
  el.cutsList.innerHTML = cuts.map(c => {
    const active = c.id === state.selectedCutId;
    const isSec = c.type === 'secondary';
    return `
      <li class="cut-list-item ${active ? 'active' : ''}" data-cut-id="${c.id}">
        <span class="cut-list-num ${isSec ? 'secondary' : ''}">${c.number}</span>
        <span>${escapeHtml(c.title)}</span>
      </li>
    `;
  }).join('');
}

function updateDeleteButton() {
  const showDel = (pruningCanvas.mode === 'edit' || pruningCanvas.mode === 'draw') && Boolean(state.selectedCutId);
  el.btnDeleteCut.classList.toggle('hidden', !showDel);
}

// ---- Live Camera Modal ----
async function openCameraModal() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    el.inputCamera.click();
    return;
  }
  el.cameraModal.classList.remove('hidden');
  await startCameraStream();
}

async function startCameraStream() {
  stopCameraStream();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: state.facingMode },
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    });
    state.cameraStream = stream;
    el.cameraVideo.srcObject = stream;
  } catch (err) {
    console.warn('Camera stream geweigerd of niet beschikbaar:', err);
    closeCameraModal();
    // Val netjes terug op native mobiele camera / bestandskeuze
    el.inputCamera.click();
  }
}

function stopCameraStream() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach(t => t.stop());
    state.cameraStream = null;
  }
  el.cameraVideo.srcObject = null;
}

function closeCameraModal() {
  stopCameraStream();
  el.cameraModal.classList.add('hidden');
}

function captureCameraFrame() {
  const video = el.cameraVideo;
  if (!video.videoWidth || !video.videoHeight) return;

  const snap = document.createElement('canvas');
  snap.width = video.videoWidth;
  snap.height = video.videoHeight;
  snap.getContext('2d').drawImage(video, 0, 0);

  snap.toBlob(async (blob) => {
    if (!blob) return;
    closeCameraModal();
    await loadPhotoFromFile(blob);
  }, 'image/jpeg', 0.92);
}

// ---- Event Bindings ----
function bindEvents() {
  // Foto maken / uploaden
  el.btnCamera.addEventListener('click', openCameraModal);
  el.btnUpload.addEventListener('click', () => el.inputFile.click());
  el.btnNewPhoto.addEventListener('click', () => {
    el.editorStage.classList.add('hidden');
    el.uploadStage.classList.remove('hidden');
  });

  el.inputCamera.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) loadPhotoFromFile(file);
    e.target.value = '';
  });

  el.inputFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) loadPhotoFromFile(file);
    e.target.value = '';
  });

  // Drag & drop foto
  ['dragenter', 'dragover'].forEach(ev => {
    el.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach(ev => {
    el.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzone.classList.remove('drag-over');
    });
  });
  el.dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      loadPhotoFromFile(file);
    }
  });

  // Demo-foto's
  document.querySelectorAll('.demo-card').forEach(btn => {
    btn.addEventListener('click', () => {
      loadDemoPhoto(btn.dataset.demoSrc, btn.dataset.demoPlant);
    });
  });

  // Zonder strepen vergelijken
  el.btnToggleCompare.addEventListener('click', () => {
    state.compareHidden = !state.compareHidden;
    pruningCanvas.setOptions({ showOverlay: !state.compareHidden });
    el.btnToggleCompare.querySelector('span').textContent = state.compareHidden
      ? 'Toon strepen'
      : 'Zonder strepen';
  });

  // Zoom bediening
  el.btnZoomIn.addEventListener('click', () => pruningCanvas.zoomBy(1.35));
  el.btnZoomOut.addEventListener('click', () => pruningCanvas.zoomBy(1 / 1.35));
  el.btnZoomReset.addEventListener('click', () => pruningCanvas.resetZoom());

  // Canvas bewerkmodus
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      pruningCanvas.setMode(mode);
      updateDeleteButton();

      const hints = {
        select: 'Tik op een snoeistreep voor uitleg · Knijp met 2 vingers, dubbeltik of gebruik +/− om in te zoomen (sleep om te verschuiven).',
        edit: 'Sleep de witte bolletjes of de hele streep om deze exact op een tak te leggen. Gebruik 2 vingers of +/− om in te zoomen.',
        draw: 'Sleep met je vinger of muis dwars over een tak om zelf een extra snoeistreep te tekenen. Met 2 vingers kun je inzoomen.'
      };
      el.modeHint.textContent = hints[mode] || '';
    });
  });

  // Layer toggles
  el.chkTarget.addEventListener('change', () => {
    pruningCanvas.setOptions({ showTargetShape: el.chkTarget.checked });
  });
  el.chkShade.addEventListener('change', () => {
    pruningCanvas.setOptions({ showRemoveShade: el.chkShade.checked });
  });
  el.chkNumbers.addEventListener('change', () => {
    pruningCanvas.setOptions({ showNumbers: el.chkNumbers.checked });
  });

  // Delete / Reset / Download
  el.btnDeleteCut.addEventListener('click', () => {
    pruningCanvas.deleteSelectedCut();
    showToast('Snoeistreep verwijderd');
  });

  el.btnResetCuts.addEventListener('click', () => {
    recomputePruningPlan();
    showToast('Automatisch snoei-advies hersteld');
  });

  el.btnDownload.addEventListener('click', () => {
    const dataUrl = pruningCanvas.exportAnnotatedPNG(state.selectedPlant?.name || 'Snoei-advies');
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    const slug = (state.selectedPlant?.name || 'plant').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `snoeigids-${slug}.png`;
    a.click();
    showToast('Foto met snoeistrepen opgeslagen!');
  });

  // Vorige / Volgende snede
  el.btnPrevCut.addEventListener('click', () => stepCut(-1));
  el.btnNextCut.addEventListener('click', () => stepCut(1));

  // Klikken op snede in stappenlijst
  el.cutsList.addEventListener('click', (e) => {
    const li = e.target.closest('.cut-list-item');
    if (!li) return;
    state.selectedCutId = li.dataset.cutId;
    pruningCanvas.selectCut(state.selectedCutId, true);
    renderActiveCut();
    renderCutsList();
    updateDeleteButton();
  });

  // Herken uit foto
  el.btnAutoIdentify.addEventListener('click', runPlantIdentification);

  // Klikken op suggestie-chips
  el.suggestionsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.suggestion-chip');
    if (!btn) return;
    const sug = state.suggestions[Number(btn.dataset.sugIdx)];
    if (!sug) return;
    if (sug.plant) {
      selectPlant(sug.plant);
    } else {
      selectPlant(createCustomPlant(sug.detectedName, 'new_wood_hard'));
    }
  });

  // Plant zoeken & categorieën
  el.plantSearch.addEventListener('input', () => {
    state.searchQuery = el.plantSearch.value;
    renderPlantList();
  });

  el.categoryChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-chip');
    if (!btn) return;
    state.selectedCategory = btn.dataset.cat;
    populateCategories();
    renderPlantList();
  });

  el.plantList.addEventListener('click', (e) => {
    const btn = e.target.closest('.plant-item');
    if (!btn) return;
    const found = PLANTS.find(p => p.id === btn.dataset.plantId);
    if (found) {
      selectPlant(found);
      if (state.image && window.innerWidth <= 960) {
        el.editorStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(`Snoeistrepen bijgewerkt voor ${found.name}`);
      }
    }
  });

  // Eigen plant ingeven
  el.btnToggleCustom.addEventListener('click', () => {
    el.customForm.classList.toggle('hidden');
    if (!el.customForm.classList.contains('hidden')) {
      el.customName.value = state.searchQuery || '';
      el.customName.focus();
    }
  });

  el.customForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const custom = createCustomPlant(el.customName.value, el.customStyle.value);
    selectPlant(custom);
    el.customForm.classList.add('hidden');
    showToast(`Snoei-advies ingesteld voor "${custom.name}"`);
  });

  // Snoei-intensiteit
  document.querySelectorAll('[data-intensity]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-intensity]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.intensity = btn.dataset.intensity;
      recomputePruningPlan();
    });
  });

  // Maand-selector & klikbare kalender
  el.monthSelect.addEventListener('change', () => {
    state.month = Number(el.monthSelect.value);
    renderAdvicePanel();
    recomputePruningPlan();
  });

  el.monthBar.addEventListener('click', (e) => {
    const cell = e.target.closest('.month-cell');
    if (!cell) return;
    state.month = Number(cell.dataset.month);
    el.monthSelect.value = String(state.month);
    renderAdvicePanel();
    recomputePruningPlan();
  });

  // Camera modal knoppen
  el.btnCaptureShot.addEventListener('click', captureCameraFrame);
  el.btnSwitchCamera.addEventListener('click', () => {
    state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
    startCameraStream();
  });
  el.btnCameraFallback.addEventListener('click', () => {
    closeCameraModal();
    el.inputCamera.click();
  });

  // Settings modal
  el.btnOpenSettings.addEventListener('click', () => {
    el.inputPlantNetKey.value = state.plantNetKey;
    el.settingsModal.classList.remove('hidden');
  });
  el.btnSaveSettings.addEventListener('click', () => {
    state.plantNetKey = el.inputPlantNetKey.value.trim();
    if (state.plantNetKey) {
      localStorage.setItem('snoeigids_plantnet_key', state.plantNetKey);
      showToast('PlantNet API-sleutel opgeslagen!');
    } else {
      localStorage.removeItem('snoeigids_plantnet_key');
      showToast('Lokale herkenning actief');
    }
    el.settingsModal.classList.add('hidden');
  });
  el.btnClearKey.addEventListener('click', () => {
    el.inputPlantNetKey.value = '';
    state.plantNetKey = '';
    localStorage.removeItem('snoeigids_plantnet_key');
    showToast('API-sleutel gewist');
  });

  // Sluit modals
  document.querySelectorAll('[data-close-modal]').forEach(node => {
    node.addEventListener('click', () => {
      closeCameraModal();
      el.settingsModal.classList.add('hidden');
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCameraModal();
      el.settingsModal.classList.add('hidden');
    }
  });
}

function stepCut(delta) {
  const cuts = state.plan?.cuts || [];
  if (!cuts.length) return;
  let idx = cuts.findIndex(c => c.id === state.selectedCutId);
  if (idx === -1) idx = 0;
  idx = (idx + delta + cuts.length) % cuts.length;
  state.selectedCutId = cuts[idx].id;
  pruningCanvas.selectCut(state.selectedCutId, true);
  renderActiveCut();
  renderCutsList();
}

let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, 3200);
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
