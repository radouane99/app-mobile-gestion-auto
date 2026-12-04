'use strict';
// AutoCarnet v3.15 · Smart Intelligence Engine + Dashboard Lights + Parking Timer + Seasonal Tips + Monthly Budget + Annual Wrapped + Multi-Vehicle

function spText(fr, en, ar) {
  return window.appLanguage === 'ar' ? ar : window.appLanguage === 'en' ? en : fr;
}

// ===========================================================================
// 1. SMART FUEL AUTO-LITERS & SMART FORM INTELLIGENCE
// ===========================================================================
const SMART_STATIONS = ['Afriquia', 'Shell', 'TotalEnergies', 'Winxo', 'Petrom', 'Ola Energy', 'Ziz'];

function getSavedFuelPrices() {
  const prices = {};
  try {
    const raw = localStorage.getItem('autocarnet-fuel-prices');
    if (raw) Object.assign(prices, JSON.parse(raw));
  } catch (e) {}
  if (typeof data !== 'undefined' && data.fuelPrices && typeof data.fuelPrices === 'object') {
    Object.assign(prices, data.fuelPrices);
  }
  return prices;
}

function getSmartFuelPrice(station) {
  const saved = getSavedFuelPrices();
  if (station && Number.isFinite(saved[station]) && saved[station] > 0) return saved[station];
  if (typeof data !== 'undefined' && Array.isArray(data.entries)) {
    const fuels = L.sorted(data).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0);
    if (station) {
      const stLower = station.toLowerCase();
      const match = fuels.filter(e => (e.note || '').toLowerCase().includes(stLower)).at(-1);
      if (match) return Math.round((match.cost / match.liters) * 100) / 100;
    }
    const last = fuels.at(-1);
    if (last) return Math.round((last.cost / last.liters) * 100) / 100;
  }
  if (Number.isFinite(saved._last) && saved._last > 0) return saved._last;
  const fuelType = ((data?.vehicle?.fuel) || '').toLowerCase();
  return fuelType.includes('essence') ? 13.80 : 12.15;
}

function rememberSmartFuelPrice(price, station) {
  const p = Math.round(Number(price) * 100) / 100;
  if (!Number.isFinite(p) || p < 1 || p > 50) return;
  const map = getSavedFuelPrices();
  map._last = p;
  if (station) map[station] = p;
  try { localStorage.setItem('autocarnet-fuel-prices', JSON.stringify(map)); } catch (e) {}
  if (typeof data !== 'undefined') data.fuelPrices = map;
}

function computeSmartLiters(cost, unitPrice) {
  const c = Number(cost), p = Number(unitPrice);
  if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(p) || p <= 0) return null;
  return Math.round((c / p) * 100) / 100;
}

const QUICK_COST_PRESETS = {
  fuel: [100, 150, 200, 300, 500],
  wash: [30, 40, 50, 70],
  parking: [5, 10, 20, 50],
  oil: [350, 450, 550, 700],
  repair: [100, 200, 300, 500],
  inspection: [250, 300, 350],
  insurance: [1800, 2200, 2600, 3200],
  vignette: [350, 700, 1500]
};

function smartPhotoScanForType(type) {
  const kind = type === 'reading' ? 'compteur' : type === 'fuel' ? 'pompe' : 'facture';
  if ($('photoFirst')) $('photoFirst').value = 'on';
  if ($('photoKind')) $('photoKind').value = kind;
  const drawer = $('photos')?.closest('details');
  if (drawer) drawer.open = true;
  if (typeof addPhoto === 'function') addPhoto(true);
}

function installSmartFormEnhancements(e, id) {
  const form = $('form');
  if (!form || !$('type')) return;
  const type = e.type || $('type').value;

  // 0. Top 1-Tap Camera Auto-Fill Banner (zero typing needed!)
  if (!$('smartPhotoHero') && ['fuel', 'reading', 'oil', 'repair', 'wash', 'insurance', 'vignette', 'inspection', 'other', 'tires'].includes(type)) {
    const photoHero = document.createElement('button');
    photoHero.type = 'button';
    photoHero.id = 'smartPhotoHero';
    photoHero.className = 'smart-photo-hero';
    photoHero.innerHTML = type === 'reading'
      ? `📷 <span><b>${spText('Photographier le compteur', 'Snap the odometer', 'صوّر العداد ديال الطوموبيل')}</b><small>${spText('Le kilométrage se remplit automatiquement', 'Kilometers fill automatically', 'الرقم كيتعمر بوحدو تلقائياً')}</small></span>`
      : type === 'fuel'
        ? `📷 <span><b>${spText('Photographier la pompe / reçu', 'Snap the fuel pump / receipt', 'صوّر البومبا أو الورقة')}</b><small>${spText('Montant et litres détectés automatiquement', 'Amount & liters auto-filled', 'الثمن واللترات كيتعمرو بوحدهم')}</small></span>`
        : `📷 <span><b>${spText('Photographier la facture', 'Snap the receipt', 'صوّر الفاتورة')}</b><small>${spText('Montant et date lus automatiquement', 'Amount & date auto-filled', 'الثمن والتاريخ كيتعمرو بوحدهم')}</small></span>`;
    photoHero.onclick = () => smartPhotoScanForType(type);
    form.prepend(photoHero);
  }

  // A. Quick DH Amount Chips for ALL common expenses (non-fuel too!)
  const costBox = $('costfields');
  const presets = QUICK_COST_PRESETS[type];
  if (costBox && presets && !$('smartQuickAmounts') && type !== 'fuel') {
    const wrap = document.createElement('div');
    wrap.id = 'smartQuickAmounts';
    wrap.className = 'smart-quick-amounts';
    wrap.innerHTML = `<div class="smart-chips">${presets.map(v => `<button type="button" class="smart-chip" data-quick-cost="${v}">${v} DH</button>`).join('')}</div>`;
    costBox.appendChild(wrap);
    wrap.querySelectorAll('[data-quick-cost]').forEach(btn => {
      btn.addEventListener('click', () => {
        if ($('cost')) {
          $('cost').value = btn.dataset.quickCost;
          $('cost').dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    });
  }

  // B. Smart Fuel Box — Ultra-Simple 2-Tap Mode (Amount -> Automatic Liters!)
  const fuelBox = $('fuelfields');
  if (fuelBox && !$('smartFuelPanel')) {
    const detectedSt = SMART_STATIONS.find(s => (e.note || '').toLowerCase().includes(s.toLowerCase())) || '';
    const isVoyageInit = e.context?.mode === 'highway' || /voyage|autoroute|safar|سفر|طريق سيار/i.test(e.note || '');
    const initialPrice = (e.cost > 0 && e.liters > 0) ? Math.round((e.cost / e.liters) * 100) / 100 : getSmartFuelPrice(detectedSt);
    const panel = document.createElement('div');
    panel.id = 'smartFuelPanel';
    panel.className = 'smart-fuel-panel';
    panel.innerHTML = `
      <div class="smart-chip-group">
        <small class="muted">${spText('Montant rapide (1 clic)', 'Quick amount (1 tap)', 'اختار المبلغ بضغطة وحدة')}</small>
        <div class="smart-chips">
          ${[100, 150, 200, 300, 500].map(v => `<button type="button" class="smart-chip" data-quick-cost="${v}">${v} DH</button>`).join('')}
        </div>
      </div>
      <div class="smart-chip-group" style="margin-top:8px">
        <small class="muted">${spText('Type de trajet', 'Trip type', 'نوع الاستعمال')}</small>
        <div class="smart-chips">
          <button type="button" class="smart-chip ${!isVoyageInit ? 'selected' : ''}" data-trip-tag="city">🏙️ ${spText('Ville / Quotidien', 'City / Daily', 'مدينة / خدمة')}</button>
          <button type="button" class="smart-chip ${isVoyageInit ? 'selected' : ''}" data-trip-tag="voyage">🛣️ ${spText('Voyage / Autoroute', 'Trip / Highway', 'سفر / لوطوروت')}</button>
        </div>
      </div>
      <div id="smartAutoSummary" class="smart-auto-summary"></div>
      <details class="smart-fuel-more">
        <summary>⚙️ ${spText('Changer le prix/L ou choisir la station', 'Change price/L or pick station', 'تبديل ثمن اللتر أو اختيار المحطة')} (<b id="smartPriceBadge">${n(initialPrice, 2)} DH/L</b>)</summary>
        <div class="smart-chip-group" style="margin-top:8px">
          <small class="muted">${spText('Station (mémorise le prix/L)', 'Station (remembers price/L)', 'المحطة (تحفظ ثمن اللتر)')}</small>
          <div class="smart-chips">
            ${SMART_STATIONS.map(st => `<button type="button" class="smart-chip ${detectedSt === st ? 'selected' : ''}" data-station="${esc(st)}">${esc(st)}</button>`).join('')}
          </div>
        </div>
        <div class="smart-price-row">
          <label for="smartUnitPrice">⚡ ${spText('Prix au litre affiché à la station (DH / L)', 'Station price per liter (DH / L)', 'ثمن اللتر فالمحطة (درهم / لتر)')}</label>
          <input id="smartUnitPrice" type="number" min="1" max="50" step="0.01" value="${initialPrice}" inputmode="decimal">
        </div>
      </details>
    `;
    fuelBox.prepend(panel);

    // Fold manual liters / full tank / helper text into clean optional drawer on new fuel entries
    if (!id && !$('smartManualLitersFold')) {
      const litersLbl = fuelBox.querySelector('label[for="liters"]');
      const fullChk = fuelBox.querySelector('label.check');
      const unitNote = $('unitprice');
      const missHelp = $('missingFuelHelp');
      const fold = document.createElement('details');
      fold.id = 'smartManualLitersFold';
      fold.className = 'smart-fuel-more';
      fold.innerHTML = `<summary>🔧 ${spText('Litres manuels & plein complet (facultatif)', 'Manual liters & full tank (optional)', 'تعديل اللترات يدوياً أو بليان كامل (اختياري)')}</summary>`;
      [litersLbl, $('liters'), unitNote, fullChk, missHelp].forEach(node => { if (node) fold.appendChild(node); });
      fuelBox.appendChild(fold);
    }

    let activeStation = detectedSt;
    let manualLitersLock = !!(id && e.liters > 0);
    const costEl = $('cost'), litersEl = $('liters'), priceEl = $('smartUnitPrice'), sumEl = $('smartAutoSummary'), badgeEl = $('smartPriceBadge');

    function syncLitersFromCost() {
      if ($('type')?.value !== 'fuel') return;
      const c = Number(costEl?.value), p = Number(priceEl?.value);
      if (badgeEl && p > 0) badgeEl.textContent = n(p, 2) + ' DH/L';
      if (c > 0 && p > 0) {
        const calc = computeSmartLiters(c, p);
        if (calc !== null && !manualLitersLock) {
          litersEl.value = calc;
          if ($('unitprice')) $('unitprice').textContent = spText('Prix station : ', 'Station price: ', 'ثمن اللتر: ') + money(p) + ' / L';
          if (sumEl) sumEl.innerHTML = `⚡ <b>${n(calc, 2)} L</b> <span>${spText(`calculés automatiquement (${n(p, 2)} DH/L${activeStation ? ' · ' + activeStation : ''})`, `calculated automatically (${n(p, 2)} DH/L)`, `محسوبين تلقائياً (${n(p, 2)} درهم/لتر${activeStation ? ' · ' + activeStation : ''})`)}</span>`;
        }
      } else if (sumEl) {
        sumEl.innerHTML = `⚡ <span>${spText('Tapez juste le montant en DH : les litres se calculent tout seuls !', 'Just enter the amount in DH: liters fill automatically!', 'كتب غير المبلغ بالدرهم: اللترات كيتحسبو بوحدهم!')}</span>`;
      }
    }

    costEl?.addEventListener('input', () => { manualLitersLock = false; syncLitersFromCost(); });
    priceEl?.addEventListener('input', () => {
      manualLitersLock = false;
      const p = Number(priceEl.value);
      if (p >= 1 && p <= 50) rememberSmartFuelPrice(p, activeStation);
      syncLitersFromCost();
    });
    litersEl?.addEventListener('input', (ev) => {
      if (!ev.isTrusted) return;
      manualLitersLock = true;
      const c = Number(costEl?.value), l = Number(litersEl?.value);
      if (c > 0 && l > 0) {
        const derived = Math.round((c / l) * 100) / 100;
        if (derived >= 1 && derived <= 50) {
          priceEl.value = derived;
          rememberSmartFuelPrice(derived, activeStation);
          if (badgeEl) badgeEl.textContent = n(derived, 2) + ' DH/L';
          if (sumEl) sumEl.innerHTML = `✓ <b>${n(l, 2)} L</b> <span>(${n(derived, 2)} DH/L)</span>`;
        }
      }
    });

    panel.querySelectorAll('[data-quick-cost]').forEach(btn => {
      btn.addEventListener('click', () => {
        manualLitersLock = false;
        costEl.value = btn.dataset.quickCost;
        costEl.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    panel.querySelectorAll('[data-trip-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isV = btn.dataset.tripTag === 'voyage';
        panel.querySelectorAll('[data-trip-tag]').forEach(b => b.classList.toggle('selected', b === btn));
        if ($('ctxMode')) $('ctxMode').value = isV ? 'highway' : 'city';
        const noteEl = $('note');
        if (noteEl) {
          let cur = noteEl.value.replace(/\s*·?\s*\bVoyage\b/gi, '').trim().replace(/^[·,\-\s]+|[·,\-\s]+$/g, '');
          noteEl.value = isV ? (cur ? cur + ' · Voyage' : 'Voyage') : cur;
        }
      });
    });

    panel.querySelectorAll('[data-station]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeStation = btn.dataset.station;
        panel.querySelectorAll('[data-station]').forEach(b => b.classList.toggle('selected', b === btn));
        const stPrice = getSmartFuelPrice(activeStation);
        priceEl.value = stPrice;
        manualLitersLock = false;
        syncLitersFromCost();
        const noteEl = $('note');
        if (noteEl) {
          let cur = noteEl.value.trim();
          for (const s of SMART_STATIONS) cur = cur.replace(new RegExp('\\b' + s + '\\b', 'gi'), '').trim();
          noteEl.value = cur ? (activeStation + ' · ' + cur.replace(/^[·,\-\s]+/, '')) : activeStation;
        }
      });
    });

    // Move costfields right above fuelfields and move optional km/note/coach into one tidy drawer for new fuel entries!
    if (!id && costBox) {
      costBox.insertAdjacentElement('afterend', fuelBox);
    }

    syncLitersFromCost();
  }

  // C. Smart Odometer Helper (shows current km + quick delta chips + OCR shortcut)
  const kmEl = $('km');
  if (kmEl && !$('smartKmHelper')) {
    const curKm = currentKm();
    const helper = document.createElement('div');
    helper.id = 'smartKmHelper';
    helper.className = 'smart-km-helper';
    helper.innerHTML = `
      <div class="row" style="gap:6px;margin:6px 0">
        <small class="muted">${curKm > 0 ? spText('Dernier compteur : ', 'Last odometer: ', 'آخر عداد: ') + '<b>' + n(curKm) + ' km</b>' : spText('Premier relevé compteur', 'First odometer reading', 'أول قراءة للعداد')}</small>
        <button type="button" class="link" style="padding:2px 4px" onclick="quickSnapOdometer()">📷 ${spText('Scanner compteur', 'Scan odometer', 'سكانير العداد')}</button>
      </div>
      ${curKm > 0 && !id ? `<div class="smart-chips">${[0, 15, 30, 50, 100].map(d => `<button type="button" class="smart-chip" data-km-val="${curKm + d}">${d === 0 ? n(curKm) : '+' + d}</button>`).join('')}</div>` : ''}
    `;
    kmEl.insertAdjacentElement('afterend', helper);
    helper.querySelectorAll('[data-km-val]').forEach(btn => {
      btn.addEventListener('click', () => {
        kmEl.value = btn.dataset.kmVal;
        kmEl.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    // For brand-new optional-km expenses (fuel, wash, parking, insurance, vignette, inspection), tuck km into a tidy optional fold so user isn't overwhelmed!
    const kmOptionalTypes = ['fuel', 'wash', 'parking', 'insurance', 'vignette', 'inspection', 'subscription'];
    if (!id && kmOptionalTypes.includes(type) && !$('smartOptionalKmFold')) {
      const kmLbl = form.querySelector('label[for="km"]');
      const kmHelpP = helper.nextElementSibling?.classList?.contains('muted') ? helper.nextElementSibling : null;
      const kmFold = document.createElement('details');
      kmFold.id = 'smartOptionalKmFold';
      kmFold.className = 'smart-fuel-more';
      kmFold.innerHTML = `<summary>📍 ${spText('Ajouter le compteur km (facultatif)', 'Add odometer km (optional)', 'إضافة العداد الكيلومتري (اختياري)')}</summary>`;
      [kmLbl, kmEl, helper, kmHelpP].forEach(node => { if (node) kmFold.appendChild(node); });
      const submitBtn = form.querySelector('button.primary[type="submit"]') || form.querySelector('button.primary');
      if (submitBtn) submitBtn.before(kmFold);
    }
  }

  // Tuck Coach & Note cleanly when creating a brand-new fuel/simple entry
  if (!id && ['fuel', 'wash', 'parking'].includes(type)) {
    const coachBox = $('coachFields');
    if (coachBox && !coachBox.closest('details')) {
      const cFold = document.createElement('details');
      cFold.className = 'smart-fuel-more';
      cFold.innerHTML = `<summary>📊 ${spText('Conditions de conduite (facultatif)', 'Driving context (optional)', 'ظروف السياقة (اختياري)')}</summary>`;
      coachBox.before(cFold);
      cFold.appendChild(coachBox);
    }
  }

  // D. Smart Document Duration (3m / 6m / 12m) & Live Monthly Split (Assurance / Vignette / Visite Technique)
  if (['insurance', 'vignette', 'inspection'].includes(type)) {
    if (!id) applySmartDocDates(type);
    installSmartDocDuration(type, e, id);
  }
}

function setDocDurationMonths(months) {
  const startEl = $('coverageStart'), endEl = $('coverageEnd'), remEl = $('reminderDate'), dateEl = $('date');
  const start = (startEl && startEl.value) || (dateEl && dateEl.value) || L.day();
  const nextStart = L.addMonths(start, months);
  const end = new Date(Date.parse(nextStart + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
  const rem = new Date(Date.parse(end + 'T12:00:00Z') - 15 * 86400000).toISOString().slice(0, 10);
  if (startEl) startEl.value = start;
  if (endEl) endEl.value = end;
  if (remEl) remEl.value = rem;
}

function docCoverageMonths(start, end, type) {
  if (!start || !end || end < start) return 12;
  const days = L.days(start, end);
  const approx = Math.round(days / 30.4375);
  if ((type === 'vignette' || type === 'inspection') && approx >= 11 && approx <= 14) return 12;
  if (approx <= 1) return 1;
  if (approx === 3) return 3;
  if (approx === 6) return 6;
  if (approx === 12) return 12;
  return Math.max(1, approx);
}

function installSmartDocDuration(type, e, id) {
  const costBox = $('costfields');
  if (!costBox || $('smartDocDurationBox')) return;
  const box = document.createElement('div');
  box.id = 'smartDocDurationBox';
  box.className = 'smart-fuel-panel';
  const curMonths = e.coverageStart && e.coverageEnd ? docCoverageMonths(e.coverageStart, e.coverageEnd, type) : 12;
  const durationChoices = type === 'insurance' ? [3, 6, 12] : type === 'inspection' ? [6, 12] : [12];

  box.innerHTML = `
    <div class="smart-chip-group">
      <small class="muted">${spText('Durée de validité (calcul automatique par mois)', 'Coverage duration (auto monthly split)', 'مدة الصلاحية (تقسيم أوتوماتيكي على الشهور)')}</small>
      <div class="smart-chips">
        ${durationChoices.map(m => `<button type="button" class="smart-chip ${curMonths === m ? 'selected' : ''}" data-doc-months="${m}">${m} ${spText('mois', 'months', 'أشهر')}</button>`).join('')}
      </div>
    </div>
    <div id="smartDocMonthlyPill" class="smart-auto-summary"></div>
  `;
  costBox.insertAdjacentElement('afterend', box);

  let selectedMonths = curMonths;
  function updateDocMonthlyPill() {
    const c = Number($('cost')?.value || 0);
    const s = $('coverageStart')?.value, en = $('coverageEnd')?.value;
    const m = s && en && en >= s ? docCoverageMonths(s, en, type) : selectedMonths;
    const pill = $('smartDocMonthlyPill');
    if (!pill) return;
    if (c > 0 && m > 0) {
      const perM = c / m;
      pill.innerHTML = `⚡ <b>${money(perM)} / ${spText('mois', 'month', 'شهر')}</b> <span>(${money(c)} ÷ ${m} ${spText('mois', 'months', 'شهر')})</span>`;
    } else {
      pill.innerHTML = `⚡ <span>${spText(`Le montant sera réparti automatiquement sur ${m} mois dans Mon bilan.`, `Amount will be split automatically over ${m} months in My report.`, `المبلغ غادي يتقسّم تلقائياً على ${m} شهر فالحصيلة الشهرية.`)}</span>`;
    }
  }

  box.querySelectorAll('[data-doc-months]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMonths = Number(btn.dataset.docMonths);
      box.querySelectorAll('[data-doc-months]').forEach(b => b.classList.toggle('selected', b === btn));
      if (type === 'vignette') {
        const y = ($('date')?.value || L.day()).slice(0, 4);
        if ($('coverageStart')) $('coverageStart').value = y + '-01-01';
        if ($('coverageEnd')) $('coverageEnd').value = y + '-12-31';
        if ($('reminderDate')) $('reminderDate').value = (Number(y) + 1) + '-01-10';
      } else {
        setDocDurationMonths(selectedMonths);
      }
      updateDocMonthlyPill();
    });
  });

  $('cost')?.addEventListener('input', updateDocMonthlyPill);
  $('coverageStart')?.addEventListener('change', updateDocMonthlyPill);
  $('coverageEnd')?.addEventListener('change', updateDocMonthlyPill);
  $('date')?.addEventListener('change', () => {
    if (!id && type !== 'vignette') setDocDurationMonths(selectedMonths);
    updateDocMonthlyPill();
  });
  updateDocMonthlyPill();
}

function quickSnapOdometer() {
  if ($('photoFirst')) $('photoFirst').value = 'on';
  if ($('photoKind')) $('photoKind').value = 'compteur';
  const drawer = $('photos')?.closest('details');
  if (drawer) drawer.open = true;
  if (typeof addPhoto === 'function') addPhoto(true);
}

function applySmartDocDates(t) {
  const today = L.day();
  const year = today.slice(0, 4);
  if (t === 'vignette') {
    if ($('coverageStart') && !$('coverageStart').value) $('coverageStart').value = year + '-01-01';
    if ($('coverageEnd') && !$('coverageEnd').value) $('coverageEnd').value = year + '-12-31';
    if ($('reminderDate') && !$('reminderDate').value) $('reminderDate').value = (Number(year) + 1) + '-01-10';
    if ($('cost') && !$('cost').value && typeof getMoroccoVignetteInfo === 'function') {
      const v = getMoroccoVignetteInfo(year);
      $('cost').value = v.isLate ? v.totalWithPenalty : v.baseRate;
    }
  } else if (t === 'insurance' || t === 'inspection') {
    const end = L.addMonths(today, 12);
    const remDate = new Date(Date.parse(end + 'T12:00:00Z') - 15 * 86400000).toISOString().slice(0, 10);
    if ($('coverageStart') && !$('coverageStart').value) $('coverageStart').value = today;
    if ($('coverageEnd') && !$('coverageEnd').value) $('coverageEnd').value = end;
    if ($('reminderDate') && !$('reminderDate').value) $('reminderDate').value = remDate;
  }
}

// ===========================================================================
// 2. VOYANTS TABLEAU DE BORD (16 Symboles SVG Hors-Ligne)
// ===========================================================================
const DASHBOARD_LIGHTS = [
  { id: 'oil_press', sev: 'red', icon: '<path d="M3 14h11l4-4 3 1-1 2-2-1-4 5H4l-1-3zm17 2c1 1.5 1 2.5 0 3.5s-2 0-1-1.5l1-2z"/>', fr: 'Pression d’huile moteur', en: 'Engine Oil Pressure', ar: 'ضغط زيت المحرك', descFr: 'Pression d’huile insuffisante : risque de casse moteur immédiat.', descEn: 'Low oil pressure: immediate engine damage risk.', descAr: 'الزيت ناقص ولا البومبا ما كدفعش الزيت: خطر تلف المحرك فالبلاصة.', actFr: 'ARRÊT IMMÉDIAT en sécurité. Coupez le moteur et vérifiez la jauge d’huile.', actEn: 'STOP IMMEDIATELY. Turn off engine and check oil dipstick.', actAr: 'وقف الطوموبيل دابا وطفي الموطور! قيس الزيت قبل ما تعاود تشعلها.' },
  { id: 'temp', sev: 'red', icon: '<path d="M12 3v10m-2-7h4m-4 3h4M8 17a4 4 0 1 0 8 0c0-1.5-.8-2.8-2-3.4V5a2 2 0 1 0-4 0v8.6c-1.2.6-2 1.9-2 3.4zm-5 3c2-1 4 1 6 0s4 1 6 0 4 1 6 0"/>', fr: 'Surchauffe moteur', en: 'Engine Overheating', ar: 'سخونية المحرك', descFr: 'Température du liquide de refroidissement critique.', descEn: 'Coolant temperature is critically high.', descAr: 'الما ديال الرادياتور سخن بزاف، خطر على جوان كولاس.', actFr: 'ARRÊT IMMÉDIAT. Laissez refroidir 30 min AVANT d’ouvrir le vase (risque brûlure).', actEn: 'STOP IMMEDIATELY. Wait 30 min to cool before opening cap.', actAr: 'وقف وطفي الموطور. ما تحلش قرعة الما وهي سخونة (تقدر تحرقك)!' },
  { id: 'brake', sev: 'red', icon: '<circle cx="12" cy="12" r="7"/><path d="M12 8v5m0 3h.01M4 7a9 9 0 0 0 0 10M20 7a9 9 0 0 1 0 10"/>', fr: 'Freinage / Frein à main', en: 'Brake System / Handbrake', ar: 'الفرامل / فران أمان', descFr: 'Frein à main serré, ou manque de liquide de frein / défaillance.', descEn: 'Handbrake engaged, or low brake fluid / brake fault.', descAr: 'إما فران أمان طالع، أو زيت الفران ناقص / مشكل فالفرامل.', actFr: 'Si le frein à main est baissé : ARRÊT IMMÉDIAT et vérifiez le niveau de liquide.', actEn: 'If handbrake is released: STOP IMMEDIATELY and check brake fluid.', actAr: 'إلا فران أمان نازل وبقا شاعل: وقف فالحين وراقب زيت الفران.' },
  { id: 'battery', sev: 'red', icon: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V5h3v2m4 0V5h3v2M7 13h4m4-2v4m-2-2h4"/>', fr: 'Batterie / Alternateur', en: 'Battery / Alternator', ar: 'البطارية / الدينامو', descFr: 'La batterie ne se recharge plus (alternateur ou courroie).', descEn: 'Battery is no longer charging (alternator or belt fault).', descAr: 'البطارية ما بقاتش كتشارجى (مشكل فالدينامو ولا الكروا).', actFr: 'Coupez clim/radio et roulez directement vers un électricien auto avant la panne.', actEn: 'Turn off AC/radio and drive straight to a mechanic.', actAr: 'طفي الكليما والراديو وسير نيشان عند تريسيان قبل ما تطفا ليك.' },
  { id: 'airbag', sev: 'red', icon: '<circle cx="15" cy="7" r="2"/><path d="M14 11l-3 5h5l2 4M7 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>', fr: 'Airbag / Ceintures', en: 'Airbag / Restraint', ar: 'الإيرباغ / أحزمة السلامة', descFr: 'Anomalie du système airbag ou prétensionneur.', descEn: 'Airbag or seatbelt pretensioner malfunction.', descAr: 'خلل فنظام الإيرباغ أو الخيط تحت الكرسي.', actFr: 'Faites contrôler au diagnostic OBD (souvent un connecteur sous le siège).', actEn: 'Have OBD scanned (often a loose under-seat connector).', actAr: 'دير دياكنوستيك (غالبا غير فيش تحت الكرسي تحرك).' },
  { id: 'engine', sev: 'orange', icon: '<path d="M4 10h3l2-2h6l2 2h3v6h-2l-2 2H8l-2-2H4v-6zm6-4h4m-2 0v2"/>', fr: 'Check Engine (Moteur)', en: 'Check Engine', ar: 'شيك أنجين (المحرك)', descFr: 'Anomalie injection, capteur, vanne EGR ou antipollution.', descEn: 'Injection, sensor, EGR or emissions anomaly.', descAr: 'مشكل فالانجيكسيون، كابتور، فان EGR أو التلوث.', actFr: 'Fixe : diagnostic rapide au garage. Clignotant : ralentissez et arrêtez-vous vite.', actEn: 'Solid: visit garage soon. Flashing: slow down and stop soon.', actAr: 'إلا ثابت: دوز دياكنوستيك قريب. إلا كيسينيي: نقص السرعة ووقف.' },
  { id: 'dpf', sev: 'orange', icon: '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M2 12h3m14 0h3M9 10v4m3-4v4m3-4v4"/>', fr: 'Filtre à particules (FAP / DPF)', en: 'Diesel Particulate Filter (DPF)', ar: 'فلتر الجزيئات FAP / DPF', descFr: 'Le filtre diesel s’encrasse à cause des trajets courts en ville.', descEn: 'Diesel filter clogged from short city trips.', descAr: 'الفلتر تعمر بالدخان حيث كتدير غير طريق قصيرة فالمدينة.', actFr: 'Roulez 20–25 min sur voie rapide/autoroute à régime soutenu (2500 tr/min).', actEn: 'Drive 20–25 min on highway at steady 2500 RPM to regenerate.', actAr: 'شد لوطوروت ولا طريق سريعة 20 دقيقة بسرعة ثابتة باش يتنقى بوحدو.' },
  { id: 'glow', sev: 'orange', icon: '<path d="M4 15c2 0 3-6 5-6s1 6 3 6 1-6 3-6 2 6 5 6"/>', fr: 'Préchauffage Diesel (Bougies)', en: 'Diesel Glow Plugs', ar: 'الشوفاج (بوجيات الديزل)', descFr: 'Normal 2 secondes au contact. Si allumé en roulant : défaut bougies ou injection.', descEn: 'Normal briefly at startup. If staying on: glow plug or injection fault.', descAr: 'عادي 2 ثواني قبل الديماراج. إلا بقا شاعل: بوجيات ولا انجيكسيون.', actFr: 'Attendez l’extinction avant de démarrer. S’il clignote en roulant : diagnostic.', actEn: 'Wait for it to go off before starting. If flashing while driving: diagnose.', actAr: 'تسناه يطفا عاد ديماري. إلا بقا كيسينيي وأنت غادي: دوز الكاراج.' },
  { id: 'abs', sev: 'orange', icon: '<circle cx="12" cy="12" r="7"/><text x="12" y="15" text-anchor="middle" font-size="6.5" font-weight="800" fill="currentColor" stroke="none">ABS</text>', fr: 'Système ABS', en: 'ABS System', ar: 'نظام ABS للفرامل', descFr: 'L’antiblocage des roues est désactivé ; le freinage classique reste actif.', descEn: 'Anti-lock braking disabled; standard brakes still work.', descAr: 'مانع انغلاق العجلات طافي، ولكن الفران العادي باقي خدام.', actFr: 'Gardez vos distances de sécurité, surtout sur route mouillée, et faites vérifier les capteurs.', actEn: 'Increase braking distance and have wheel sensors checked.', actAr: 'خلي مسافة الأمان خصوصا فالشتا، وقلب كابتورات الرويض.' },
  { id: 'tpms', sev: 'orange', icon: '<path d="M7 18h10l2-6a7 7 0 1 0-14 0l2 6zm5-9v4m0 2h.01"/>', fr: 'Pression des pneus (TPMS)', en: 'Tire Pressure (TPMS)', ar: 'ضغط العجلات', descFr: 'Un pneu est sous-gonflé ou crevé.', descEn: 'One or more tires is under-inflated or punctured.', descAr: 'شي رويضة ناقصة فالريح ولا مثقوبة.', actFr: 'Vérifiez la pression à la prochaine station (voir Fiche Technique) puis réinitialisez TPMS.', actEn: 'Check pressure at next gas station and reset TPMS.', actAr: 'عبّر الريح فأقرب محطة (شوف البطاقة التقنية) وعاود reset.' },
  { id: 'esp', sev: 'orange', icon: '<path d="M5 9h14l-1 4H6L5 9zm2 4l-1 4m12-4l1 4M7 19c2-1 2 1 4 0m2 0c2-1 2 1 4 0"/>', fr: 'ESP / Antidérapage', en: 'ESP / Traction Control', ar: 'مانع الانزلاق ESP', descFr: 'Clignotant : correction de glissade active. Fixe : système désactivé ou défaut.', descEn: 'Flashing: active grip assist. Solid: disabled or fault.', descAr: 'إلا كيسينيي: الطريق كتزلق والنظام خدام. إلا ثابت: فيه عطل أو طافي.', actFr: 'Levez le pied sur route glissante. Si fixe en permanence : contrôle capteur.', actEn: 'Ease off throttle on slippery road. If solid: check sensor.', actAr: 'نقص السرعة فالطريق الزالقة. إلا بقا شاعل ديما: راجع الكابتور.' },
  { id: 'fuel_low', sev: 'orange', icon: '<path d="M5 19V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14M4 19h12M15 8h2a2 2 0 0 1 2 2v5a1 1 0 0 0 2 0V9l-2-2"/>', fr: 'Réserve carburant', en: 'Low Fuel Reserve', ar: 'الريزيرف (الوقود قريب يسالي)', descFr: 'Il reste environ 5 à 7 litres (50 à 80 km selon conduite).', descEn: 'Roughly 5–7 liters left (50–80 km).', descAr: 'باقي تقريبا 5 حتى 7 لتر (50 إلى 80 كم).', actFr: 'Évitez de rouler sur la réserve en Diesel (protège la pompe et les injecteurs).', actEn: 'Refuel soon to protect diesel pump and injectors.', actAr: 'عمّر المازوط دغيا باش تحمي البومبا والانجيكتورات ديال الديزل.' },
  { id: 'service', sev: 'orange', icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2 2.5-2.5z"/>', fr: 'Entretien / Vidange (Clé)', en: 'Service / Oil Due (Wrench)', ar: 'موعد الصيانة / الفيدانج', descFr: 'Échéance de révision atteinte ou anomalie mineure.', descEn: 'Scheduled maintenance due or minor alert.', descAr: 'وصل وقت الفيدانج أو صيانة دورية.', actFr: 'Vérifiez votre prochaine vidange dans AutoCarnet et préparez la fiche garage.', actEn: 'Check next oil change in AutoCarnet.', actAr: 'شوف موعد الفيدانج فـ AutoCarnet ووجد ورقة الكاراج.' },
  { id: 'water_fuel', sev: 'orange', icon: '<path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11z"/>', fr: 'Eau dans le filtre à gasoil', en: 'Water in Diesel Filter', ar: 'الماء في فلتر المازوط', descFr: 'Présence d’eau détectée dans le filtre carburant diesel.', descEn: 'Water detected in diesel fuel filter.', descAr: 'كاين الماء داخل فلتر المازوط (خطر على الانجيكتورات).', actFr: 'Faites purger ou changer le filtre à gasoil rapidement.', actEn: 'Drain or replace the diesel fuel filter promptly.', actAr: 'بدّل ولا نقّي فلتر المازوط فاقرب وقت.' },
  { id: 'low_beam', sev: 'info', icon: '<path d="M13 6a6 6 0 1 1 0 12H9V6h4zM3 9l4 1m-4 3l4 1m-4 3l4 1"/>', fr: 'Feux de croisement (Code)', en: 'Low Beam Headlights', ar: 'أضواء التقابل (الكود)', descFr: 'Feux de route normaux allumés (obligatoires la nuit et dans les tunnels).', descEn: 'Standard headlights active.', descAr: 'أضواء التقابل شاعلة (إجبارية فالليل والأنفاق).', actFr: 'Voyant informatif normal (vert).', actEn: 'Normal status indicator (green).', actAr: 'مؤشر عادي (أخضر).' },
  { id: 'high_beam', sev: 'info', icon: '<path d="M13 6a6 6 0 1 1 0 12H9V6h4zM3 8h4m-4 4h4m-4 4h4"/>', fr: 'Feux de route (Plein phare)', en: 'High Beam Headlights', ar: 'أضواء الطريق (الفار)', descFr: 'Plein phare bleu actif : éblouit les autres conducteurs.', descEn: 'High beams on: may dazzle oncoming traffic.', descAr: 'أضواء الطريق العالية (أزرق): كتعمي الناس اللي جايين.', actFr: 'Repassez en feux de croisement dès qu’un véhicule approche ou en ville.', actEn: 'Switch back to low beams near other cars or in city.', actAr: 'رجع للكود غير تشوف سيارة جاية أو داخل المدينة.' }
];

let dashLightFilter = 'all', dashLightQuery = '';

function renderDashboardLights() {
  if (page !== 'dashLights') return;
  $('add').style.display = 'none';
  const q = dashLightQuery.trim().toLowerCase();
  const list = DASHBOARD_LIGHTS.filter(x => {
    if (dashLightFilter !== 'all' && x.sev !== dashLightFilter) return false;
    if (!q) return true;
    return [x.fr, x.en, x.ar, x.descFr, x.descEn, x.descAr].join(' ').toLowerCase().includes(q);
  });

  $('main').innerHTML = `
    <div class="lights-hero">
      <h2>${uiIcon('incident')} ${spText('Voyants du Tableau de Bord', 'Dashboard Warning Lights', 'دليل أضواء الطابلو')}</h2>
      <p>${spText('Rouge = arrêt immédiat · Orange = vérifier rapidement · Vert/Bleu = information.', 'Red = stop immediately · Orange = check soon · Green/Blue = info.', 'أحمر = وقف فالبلاصة · برتقالي = راجع الكاراج · أخضر/أزرق = معلومة.')}</p>
    </div>

    <input id="dashLightSearch" type="search" value="${esc(dashLightQuery)}" placeholder="${spText('Chercher : huile, moteur, FAP, batterie, ABS…', 'Search: oil, engine, DPF, battery, ABS…', 'بحث: زيت، محرك، بطارية، سخونية، ABS…')}" style="margin-bottom:12px">

    <div class="filter">
      ${[
        ['all', spText('Tous (' + DASHBOARD_LIGHTS.length + ')', 'All', 'الكل')],
        ['red', '🔴 ' + spText('Rouge · Danger', 'Red · Stop', 'أحمر · خطر')],
        ['orange', '🟠 ' + spText('Orange · Alerte', 'Orange · Check', 'برتقالي · تنبيه')],
        ['info', '🟢 ' + spText('Info', 'Info', 'معلومة')]
      ].map(([k, lbl]) => `<button class="${dashLightFilter === k ? 'selected' : ''}" onclick="dashLightFilter='${k}';renderDashboardLights()">${lbl}</button>`).join('')}
    </div>

    <div style="display:flex;flex-direction:column;gap:10px">
      ${list.map(x => `
        <article class="card light-card sev-${x.sev}">
          <div class="light-card-head">
            <span class="light-svg-badge sev-${x.sev}">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${x.icon}</svg>
            </span>
            <div style="flex:1;min-width:0">
              <h3 style="margin:0">${spText(x.fr, x.en, x.ar)}</h3>
              <small class="muted">${spText(x.descFr, x.descEn, x.descAr)}</small>
            </div>
          </div>
          <div class="light-action sev-${x.sev}">
            <b>${spText('Que faire ?', 'Action:', 'شنو دير؟')}</b> ${spText(x.actFr, x.actEn, x.actAr)}
          </div>
        </article>
      `).join('') || `<div class="card empty">${spText('Aucun voyant trouvé.', 'No warning light matched.', 'ما تلقا حتى مؤشر.')}</div>`}
    </div>
  `;
  $('dashLightSearch')?.addEventListener('input', ev => {
    dashLightQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    renderDashboardLights();
    const el = $('dashLightSearch');
    if (el) { el.focus(); el.setSelectionRange(pos, pos); }
  });
}

// ===========================================================================
// 3. PARKING TIMER (ضد الصابو — Countdown + Native Android Notification)
// ===========================================================================
function getParkingTimer() {
  try {
    const raw = localStorage.getItem('autocarnet-parking-timer');
    if (!raw) return null;
    const t = JSON.parse(raw);
    if (!t || !Number.isFinite(t.expiresAt)) return null;
    return t;
  } catch (e) { return null; }
}

function startParkingTimer(minutes) {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
    toast(spText('Durée invalide (1 à 1440 min).', 'Invalid duration.', 'مدة غير صالحة.'));
    return;
  }
  const expiresAt = Date.now() + mins * 60000;
  const label = data.parking?.label || spText('Votre voiture', 'Your car', 'سيارتك');
  const timer = { expiresAt, minutes: mins, startedAt: Date.now(), label };
  try { localStorage.setItem('autocarnet-parking-timer', JSON.stringify(timer)); } catch (e) {}
  if (window.Android?.scheduleParkingTimer) {
    Android.scheduleParkingTimer(expiresAt, label);
  }
  toast('⏱️ ' + spText(`Minuteur réglé sur ${mins} min (alerte 10 min avant).`, `Timer set for ${mins} min (alert 10 min before).`, `تم ضبط المؤقت على ${mins} دقيقة (تنبيه قبل 10 دقائق).`));
  render();
}

function stopParkingTimer() {
  try { localStorage.removeItem('autocarnet-parking-timer'); } catch (e) {}
  if (window.Android?.cancelParkingTimer) Android.cancelParkingTimer();
  toast(spText('Minuteur de parking arrêté.', 'Parking timer cancelled.', 'تم إيقاف مؤقت الركن.'));
  render();
}

function formatRemaining(ms) {
  if (ms <= 0) return spText('EXPIRÉ !', 'EXPIRED!', 'انتهى الوقت!');
  const totalMin = Math.ceil(ms / 60000);
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m} min`;
}

function renderParkingTimerBanner() {
  const t = getParkingTimer();
  if (!t) return '';
  const rem = t.expiresAt - Date.now();
  const expired = rem <= 0;
  const urgent = rem > 0 && rem <= 15 * 60000;
  const endClock = new Date(t.expiresAt).toLocaleTimeString(window.appLanguage === 'ar' ? 'ar-MA' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `
    <div class="parking-timer-banner ${expired ? 'expired' : urgent ? 'urgent' : ''}">
      <div>
        <b>⏱️ ${spText('Horodateur Parking', 'Parking Timer', 'مؤقت الباركينغ')} · ${formatRemaining(rem)}</b>
        <small>${spText('Fin à ', 'Ends at ', 'ينتهي على ')}${endClock}${t.label ? ' · ' + esc(t.label) : ''}</small>
      </div>
      <button type="button" class="secondary" style="width:auto;margin-top:0;padding:6px 12px;font-size:12px" onclick="stopParkingTimer()">${spText('Arrêter', 'Stop', 'إيقاف')}</button>
    </div>
  `;
}

function renderParkingTimerSection() {
  const active = renderParkingTimerBanner();
  return `
    <section class="accent-card" style="margin-top:14px">
      <h3>⏱️ ${spText('Minuteur Horodateur (Anti-Sabot)', 'Parking Meter Timer', 'مؤقت الباركينغ (ضد الصابو)')}</h3>
      <p class="muted">${spText('Recevez une notification Android 10 minutes avant la fin de votre ticket.', 'Get an Android notification 10 minutes before your parking expires.', 'توصّل بتنبيه قبل 10 دقائق من انتهاء وقت التذكرة باش تفادى الصابو.')}</p>
      ${active}
      <div class="smart-chips" style="margin-top:10px">
        ${[[30, '30 min'], [60, '1h'], [90, '1h30'], [120, '2h'], [180, '3h']].map(([m, lbl]) => `<button type="button" class="smart-chip" onclick="startParkingTimer(${m})">${lbl}</button>`).join('')}
      </div>
      <div style="display:flex;gap:8px;margin-top:10px;align-items:center">
        <input id="customParkingMins" type="number" min="5" max="1440" placeholder="${spText('Autre durée (min)', 'Custom minutes', 'مدة أخرى (دقائق)')}" style="flex:1">
        <button type="button" class="primary" style="width:auto;margin-top:0;padding:12px 16px" onclick="startParkingTimer($('customParkingMins').value)">${spText('Démarrer', 'Start', 'ابدأ')}</button>
      </div>
    </section>
  `;
}

// ===========================================================================
// 4. CONSEILS SAISONNIERS (Été / Hiver / Mi-saison)
// ===========================================================================
function renderSeasonalTip() {
  const m = Number(L.day().slice(5, 7));
  const year = L.day().slice(0, 4);
  let season, icon, title, body;
  if (m >= 6 && m <= 8) {
    season = year + '-summer';
    icon = '☀️';
    title = spText('Conseil Été · Chaleur & Voyages', 'Summer Driving Tip', 'نصيحة الصيف والحرارة');
    body = spText('Vérifiez le liquide de refroidissement, la pression des pneus à froid (avant autoroute) et le filtre habitacle/clim.', 'Check coolant level, cold tire pressure before highway trips, and cabin AC filter.', 'راقب ماء الرادياتور، ضغط العجلات على البارد قبل لوطوروت، وفلتر الكليما.');
  } else if (m === 11 || m === 12 || m <= 2) {
    season = year + '-winter';
    icon = '🌧️';
    title = spText('Conseil Hiver · Pluie & Batterie', 'Winter Driving Tip', 'نصيحة الشتاء والأمطار');
    body = spText('Contrôlez la batterie (le froid réduit sa puissance), les balais d’essuie-glaces, les pneus et les feux antibrouillard.', 'Check battery health in cold weather, wiper blades, tire tread, and fog lights.', 'راقب البطارية فالبرد، السويكلاص، عمق العجلات، وأضواء الضباب.');
  } else {
    season = year + '-mid';
    icon = '🛣️';
    title = spText('Entretien de saison', 'Seasonal Check', 'فحص موسمي سريع');
    body = spText('Bon moment pour vérifier les niveaux (huile, liquide de frein), le parallélisme et la roue de secours.', 'Good time to check oil & brake fluid levels, wheel alignment, and spare tire.', 'وقت مناسب لمراقبة الزيت، ماء الفران، التوازن وعجلة السكور.');
  }
  try { if (localStorage.getItem('autocarnet-season-dismissed') === season) return ''; } catch (e) {}
  return `
    <div class="seasonal-tip">
      <div style="flex:1">
        <b>${icon} ${title}</b>
        <p>${body}</p>
      </div>
      <button type="button" class="link" style="padding:4px 8px;flex:none" onclick="localStorage.setItem('autocarnet-season-dismissed','${season}');render()" aria-label="Fermer">✕</button>
    </div>
  `;
}

// ===========================================================================
// 5. BUDGET MENSUEL & ALERTE 80%
// ===========================================================================
function getMonthlyBudget() {
  const b = (typeof data !== 'undefined' && data.monthlyBudget && typeof data.monthlyBudget === 'object') ? data.monthlyBudget : { fuel: 0, total: 0 };
  return { fuel: Number(b.fuel) || 0, total: Number(b.total) || 0 };
}

function openBudgetLimitModal() {
  const b = getMonthlyBudget();
  $('form').dataset.mode = 'monthlyBudget';
  $('formtitle').textContent = spText('Plafond Budget Mensuel', 'Monthly Budget Limit', 'سقف الميزانية الشهرية');
  $('form').innerHTML = `
    <p class="muted">${spText('Définissez un plafond mensuel (0 = désactivé). AutoCarnet vous alerte dès 80 % atteint.', 'Set a monthly budget cap (0 = disabled). AutoCarnet alerts you at 80%.', 'حدد سقف شهري (0 = غير مفعل). التطبيق ينبهك ملي توصل لـ 80%.')}</p>
    ${field('budgetFuelCap', spText('Plafond Carburant / mois (DH)', 'Monthly Fuel Cap (DH)', 'سقف المازوط الشهري (درهم)'), 'number', b.fuel || '', 'min="0" max="100000" step="50" placeholder="Ex. 1200"')}
    ${field('budgetTotalCap', spText('Plafond Total toutes dépenses / mois (DH)', 'Monthly Total Cap (DH)', 'سقف جميع المصاريف الشهرية (درهم)'), 'number', b.total || '', 'min="0" max="500000" step="50" placeholder="Ex. 2000"')}
    <button type="submit" class="primary">${spText('Enregistrer mes plafonds', 'Save limits', 'حفظ السقف')}</button>
  `;
  $('form').onsubmit = ev => {
    ev.preventDefault();
    const prev = data.monthlyBudget;
    data.monthlyBudget = {
      fuel: Math.max(0, Number($('budgetFuelCap').value) || 0),
      total: Math.max(0, Number($('budgetTotalCap').value) || 0)
    };
    if (!L.valid(data) || !save()) { data.monthlyBudget = prev; return; }
    $('dialog').close();
    render();
    toast(spText('Plafond mensuel enregistré.', 'Monthly budget saved.', 'تم حفظ سقف الميزانية.'));
  };
  $('dialog').showModal();
}

function renderMonthlyBudgetBar(selectedMonth) {
  const b = getMonthlyBudget();
  if (!b.fuel && !b.total) {
    return `<button type="button" class="link" style="display:block;margin:6px auto 0;font-size:12px" onclick="openBudgetLimitModal()">🎯 ${spText('Définir un plafond budget mensuel', 'Set a monthly budget limit', 'تحديد سقف الميزانية الشهرية')}</button>`;
  }
  const monthEntries = (data.entries || []).filter(e => e.date.startsWith(selectedMonth));
  const fuelSpent = monthEntries.filter(e => e.type === 'fuel').reduce((s, e) => s + e.cost, 0);
  const totalSpent = monthEntries.reduce((s, e) => s + e.cost, 0);
  const rows = [];
  if (b.fuel > 0) rows.push({ label: spText('Carburant', 'Fuel', 'المازوط'), spent: fuelSpent, cap: b.fuel });
  if (b.total > 0) rows.push({ label: spText('Total mois', 'Monthly total', 'مجموع الشهر'), spent: totalSpent, cap: b.total });

  return `
    <div class="card budget-cap-card" style="margin-top:12px">
      <div class="row" style="margin-bottom:8px">
        <h3 style="font-size:13px">🎯 ${spText('Suivi budget', 'Budget tracker', 'متابعة السقف الشهري')} · ${selectedMonth}</h3>
        <button type="button" class="link" onclick="openBudgetLimitModal()">${spText('Modifier', 'Edit', 'تعديل')}</button>
      </div>
      ${rows.map(r => {
        const pct = Math.round((r.spent / r.cap) * 100);
        const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
        const rem = r.cap - r.spent;
        return `
          <div class="budget-cap-row">
            <div class="row" style="font-size:12px">
              <span><b>${r.label}</b> · ${money(r.spent)} / ${money(r.cap)}</span>
              <span class="road-check-badge ${cls === 'over' ? 'due' : cls}">${pct}%</span>
            </div>
            <div class="progress" style="margin:6px 0"><i class="cap-fill ${cls}" style="width:${Math.min(100, pct)}%"></i></div>
            <small class="muted">${rem >= 0 ? spText('Reste ', 'Remaining: ', 'باقي ') + money(rem) : spText('Dépassé de ', 'Exceeded by ', 'تجاوزت السقف بـ ') + money(Math.abs(rem))}</small>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ===========================================================================
// 6. BILAN ANNUEL "WRAPPED" (Résumé complet de l'année)
// ===========================================================================
let annualYear = '';

function renderAnnualSummary() {
  if (page !== 'annualSummary') return;
  $('add').style.display = 'none';
  const curYear = L.day().slice(0, 4);
  const years = [...new Set([curYear, ...(data.entries || []).map(e => e.date.slice(0, 4))])].sort().reverse();
  if (!annualYear || !years.includes(annualYear)) annualYear = years[0];

  const entries = (data.entries || []).filter(e => e.date.startsWith(annualYear));
  const prevYear = String(Number(annualYear) - 1);
  const prevEntries = (data.entries || []).filter(e => e.date.startsWith(prevYear));

  const totalCost = entries.reduce((s, e) => s + e.cost, 0);
  const prevTotal = prevEntries.reduce((s, e) => s + e.cost, 0);
  const fuelEntries = entries.filter(e => e.type === 'fuel');
  const fuelCost = fuelEntries.reduce((s, e) => s + e.cost, 0);
  const totalLiters = fuelEntries.reduce((s, e) => s + (e.liters || 0), 0);

  // Distance in year from real odometer points
  const pts = [
    ...(data.vehicle.baselineKm > 0 ? [{ date: data.vehicle.baselineDate, km: data.vehicle.baselineKm }] : []),
    ...L.sorted(data).filter(e => e.hasKm !== false)
  ].sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
  const inYear = pts.filter(p => p.date.startsWith(annualYear));
  const beforeYear = pts.filter(p => p.date < annualYear + '-01-01').at(-1);
  const yearKm = inYear.length ? Math.max(0, inYear.at(-1).km - (beforeYear ? beforeYear.km : inYear[0].km)) : 0;
  const dhPerKm = yearKm > 0 ? totalCost / yearKm : null;

  // Monthly totals for min/max month
  const byMonth = {};
  for (const e of entries) {
    const m = e.date.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + e.cost;
  }
  const monthRows = Object.entries(byMonth).sort((a, b) => b[1] - a[1]);
  const topMonth = monthRows[0] || null;
  const lowMonth = monthRows.length > 1 ? monthRows.at(-1) : null;

  // Favorite station
  const stCounts = {};
  for (const e of fuelEntries) {
    const found = SMART_STATIONS.find(s => (e.note || '').toLowerCase().includes(s.toLowerCase()));
    if (found) stCounts[found] = (stCounts[found] || 0) + 1;
  }
  const favStation = Object.entries(stCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const yoy = prevTotal > 0 ? Math.round(((totalCost - prevTotal) / prevTotal) * 100) : null;

  $('main').innerHTML = `
    <div class="wrapped-hero">
      <div class="row">
        <small>${spText('BILAN ANNUEL · AUTOCARNET', 'ANNUAL SUMMARY · AUTOCARNET', 'الحصيلة السنوية · AutoCarnet')}</small>
        <select id="annualYearSelect" style="width:auto;min-height:34px;padding:4px 10px;background:#ffffff22;color:#fff;border-color:#ffffff44;font-weight:700" onchange="annualYear=this.value;renderAnnualSummary()">
          ${years.map(y => `<option value="${y}" style="color:#132438" ${y === annualYear ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
      </div>
      <strong style="display:block;font-size:38px;letter-spacing:-1.5px;margin:10px 0 4px">${money(totalCost)}</strong>
      <small>${esc(data.vehicle?.name || spText('Ma voiture', 'My car', 'سيارتي'))} · ${entries.length} ${spText('opérations', 'entries', 'عملية')}${yoy !== null ? ` · ${yoy >= 0 ? '+' : ''}${yoy}% vs ${prevYear}` : ''}</small>
    </div>

    <div class="grid">
      <div class="card metric"><small class="muted">${spText('Distance parcourue', 'Distance driven', 'المسافة المقطوعة')}</small><strong>${yearKm > 0 ? n(yearKm) : '—'} <span>km</span></strong></div>
      <div class="card metric"><small class="muted">${spText('Coût au kilomètre', 'Cost per km', 'تكلفة الكيلومتر')}</small><strong>${dhPerKm !== null ? n(dhPerKm, 2) : '—'} <span>DH/km</span></strong></div>
      <div class="card metric"><small class="muted">${spText('Carburant acheté', 'Fuel bought', 'الوقود المشترى')}</small><strong>${n(totalLiters, 1)} <span>L</span></strong><small class="muted">${money(fuelCost)}</small></div>
      <div class="card metric"><small class="muted">${spText('Prix moyen / L', 'Avg price / L', 'متوسط ثمن اللتر')}</small><strong>${totalLiters > 0 ? n(fuelCost / totalLiters, 2) : '—'} <span>DH/L</span></strong></div>
    </div>

    <section class="card" style="margin-bottom:14px">
      <h3 style="margin-bottom:10px">🏆 ${spText('Faits marquants de ' + annualYear, 'Highlights of ' + annualYear, 'أبرز أرقام سنة ' + annualYear)}</h3>
      <div class="sub-box" style="margin-bottom:8px;display:flex;justify-content:space-between">
        <span class="muted">${spText('Mois le plus cher', 'Highest month', 'أغلى شهر')}</span>
        <b class="val-red">${topMonth ? topMonth[0] + ' · ' + money(topMonth[1]) : '—'}</b>
      </div>
      <div class="sub-box" style="margin-bottom:8px;display:flex;justify-content:space-between">
        <span class="muted">${spText('Mois le plus économique', 'Lowest month', 'أرخص شهر')}</span>
        <b class="val-green">${lowMonth ? lowMonth[0] + ' · ' + money(lowMonth[1]) : '—'}</b>
      </div>
      <div class="sub-box" style="display:flex;justify-content:space-between">
        <span class="muted">${spText('Station la plus fréquentée', 'Favorite fuel station', 'المحطة المفضلة')}</span>
        <b>${favStation ? esc(favStation) : '—'}</b>
      </div>
    </section>

    <button type="button" class="primary btn-whatsapp" onclick="shareAnnualSummaryWhatsApp('${annualYear}', ${totalCost}, ${yearKm}, ${totalLiters}, ${fuelCost})">
      💬 ${spText('Partager mon Bilan ' + annualYear + ' sur WhatsApp', 'Share ' + annualYear + ' Summary on WhatsApp', 'مشاركة الحصيلة السنوية عبر واتساب')}
    </button>
  `;
}

function shareAnnualSummaryWhatsApp(yr, totalCost, yearKm, totalLiters, fuelCost) {
  const lines = [
    `📊 *AutoCarnet · Bilan Annuel ${yr}*`,
    `🚗 *Véhicule* : ${data.vehicle?.name || 'Ma voiture'}`,
    `💰 *Total dépensé* : ${money(totalCost)}`,
    yearKm > 0 ? `🛣️ *Distance* : ${n(yearKm)} km (${n(totalCost / yearKm, 2)} DH/km)` : '',
    totalLiters > 0 ? `⛽ *Carburant* : ${n(totalLiters, 1)} L (${money(fuelCost)})` : '',
    '📱 _Généré par AutoCarnet_'
  ].filter(Boolean);
  const text = lines.join('\n');
  if (window.Android?.shareText) Android.shareText(text, 'Bilan Annuel ' + yr);
  else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

// ===========================================================================
// 7. MULTI-VÉHICULES (Switch atomique compatible 100% avec Store / PDF / Widget)
// ===========================================================================
const VEHICLE_SCOPED_KEYS = [
  'vehicle', 'entries', 'trash', 'plans', 'reserves', 'tireProfile', 'monthlyClosing', 'monthlyCheck',
  'pocket', 'vault', 'vehicleSpecs', 'accidentDraft', 'jawaz', 'visiteCheck', 'monthlyBudget',
  'parking', 'parts', 'subscriptions', 'roadCases', 'conditionSessions', 'coachProfile', 'assistance',
  'drivingTags', 'drivingReminder', 'fuelPrices', 'recurringBills', 'commutes'
];

function extractActiveSnapshot() {
  const snap = {};
  for (const k of VEHICLE_SCOPED_KEYS) {
    if (data[k] !== undefined) snap[k] = structuredClone(data[k]);
  }
  return snap;
}

function applyVehicleSnapshot(snap) {
  for (const k of VEHICLE_SCOPED_KEYS) delete data[k];
  for (const k of VEHICLE_SCOPED_KEYS) {
    if (snap[k] !== undefined) data[k] = structuredClone(snap[k]);
  }
  if (!data.vehicle) data.vehicle = L.blank().vehicle;
  if (!Array.isArray(data.entries)) data.entries = [];
}

function ensureGarageInitialized() {
  if (!data.garage || !Array.isArray(data.garage.profiles) || !data.garage.profiles.length) {
    const id = 'veh-main';
    data.garage = { activeId: id, profiles: [{ id, snapshot: extractActiveSnapshot() }] };
  } else {
    const active = data.garage.profiles.find(p => p.id === data.garage.activeId);
    if (active) active.snapshot = extractActiveSnapshot();
  }
  return data.garage;
}

function switchVehicleProfile(targetId) {
  const g = ensureGarageInitialized();
  if (g.activeId === targetId) return;
  const target = g.profiles.find(p => p.id === targetId);
  if (!target) return;
  const backup = structuredClone(data);
  g.activeId = targetId;
  applyVehicleSnapshot(target.snapshot);
  if (!L.valid(data) || !save()) {
    data = backup;
    toast(spText('Changement de véhicule impossible.', 'Could not switch vehicle.', 'تعذر تغيير السيارة.'));
    return;
  }
  if ($('dialog')?.open) $('dialog').close();
  render();
  toast('🚗 ' + (data.vehicle?.name || spText('Véhicule actif', 'Active vehicle', 'السيارة النشطة')));
}

function openGarageSwitcherModal() {
  const g = ensureGarageInitialized();
  $('form').dataset.mode = 'garageSwitcher';
  $('formtitle').textContent = spText('Mes Véhicules (Multi-Voitures)', 'My Vehicles (Garage)', 'سياراتي (متعدد السيارات)');
  $('form').innerHTML = `
    <p class="muted">${spText('Chaque véhicule possède son propre compteur, journal, documents, Jawaz et sauvegardes (tout inclus dans le ZIP).', 'Each vehicle keeps its own odometer, expenses, docs, Jawaz and specs (all included in ZIP backup).', 'كل سيارة عندها العداد والمصاريف والوثائق وجواز ديالها (كولشي محفوظ فالنسخة الاحتياطية).')}</p>
    <div style="display:flex;flex-direction:column;gap:8px;margin:12px 0">
      ${g.profiles.map(p => {
        const isActive = p.id === g.activeId;
        const v = isActive ? data.vehicle : (p.snapshot?.vehicle || {});
        const cnt = isActive ? data.entries.length : (p.snapshot?.entries?.length || 0);
        return `
          <div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;${isActive ? 'border-color:var(--green);border-width:2px' : ''}">
            <div style="min-width:0;flex:1">
              <b>${esc(v.name || 'Véhicule')}</b> ${isActive ? `<span class="badge">${spText('Actif', 'Active', 'نشط')}</span>` : ''}
              <small class="muted" style="display:block">${esc(v.fuel || '')}${v.plate ? ' · ' + esc(v.plate) : ''} · ${cnt} ${spText('opérations', 'entries', 'عمليات')}</small>
            </div>
            ${isActive ? '' : `<button type="button" class="primary" style="width:auto;margin-top:0;padding:8px 12px;font-size:12px" onclick="switchVehicleProfile('${esc(p.id)}')">${spText('Choisir', 'Select', 'اختيار')}</button>`}
            ${!isActive && g.profiles.length > 1 ? `<button type="button" class="link danger" onclick="deleteVehicleProfile('${esc(p.id)}')">✕</button>` : ''}
          </div>
        `;
      }).join('')}
    </div>
    <details class="card" style="margin-top:12px">
      <summary>＋ ${spText('Ajouter un autre véhicule', 'Add another vehicle', 'إضافة سيارة أخرى')}</summary>
      ${field('newVehName', spText('Marque et modèle', 'Make & model', 'النوع والموديل'), 'text', '', 'required maxlength="80" placeholder="Ex. Renault Clio 5 / Moto"')}
      ${field('newVehPlate', spText('Immatriculation (facultatif)', 'Plate (optional)', 'الترقيم (اختياري)'), 'text', '', 'maxlength="30"')}
      <label for="newVehFuel">${spText('Carburant', 'Fuel type', 'الوقود')}</label>
      <select id="newVehFuel">
        <option value="Diesel / Gasoil">Diesel / Gasoil</option>
        <option value="Essence">Essence</option>
        <option value="Hybride essence">Hybride essence</option>
        <option value="Hybride diesel">Hybride diesel</option>
        <option value="Électrique">Électrique</option>
      </select>
      ${field('newVehKm', spText('Compteur actuel (km)', 'Current odometer (km)', 'العداد الحالي (كم)'), 'number', '0', 'min="0" step="1"')}
      <button type="button" class="primary" onclick="createVehicleProfile()">${spText('Créer et activer ce véhicule', 'Create & switch to vehicle', 'إنشاء وتفعيل هذه السيارة')}</button>
    </details>
  `;
  $('form').onsubmit = ev => ev.preventDefault();
  $('dialog').showModal();
}

function createVehicleProfile() {
  const name = ($('newVehName')?.value || '').trim();
  if (!name) { toast(spText('Indiquez le nom du véhicule.', 'Enter vehicle name.', 'أدخل اسم السيارة.')); return; }
  const g = ensureGarageInitialized();
  if (g.profiles.length >= 10) { toast(spText('Maximum 10 véhicules.', 'Maximum 10 vehicles.', 'الحد الأقصى 10 سيارات.')); return; }
  const blank = L.blank();
  blank.vehicle.name = name;
  blank.vehicle.plate = ($('newVehPlate')?.value || '').trim();
  blank.vehicle.fuel = $('newVehFuel')?.value || 'Diesel / Gasoil';
  blank.vehicle.baselineKm = Math.max(0, Number($('newVehKm')?.value) || 0);
  const newId = 'veh-' + crypto.randomUUID().slice(0, 8);
  g.profiles.push({ id: newId, snapshot: blank });
  switchVehicleProfile(newId);
}

function deleteVehicleProfile(id) {
  const g = ensureGarageInitialized();
  if (g.activeId === id || g.profiles.length <= 1) return;
  if (!confirm(spText('Supprimer définitivement ce véhicule et son historique ?', 'Permanently delete this vehicle and its history?', 'حذف هذه السيارة وسجلها نهائياً؟'))) return;
  const prev = structuredClone(g);
  g.profiles = g.profiles.filter(p => p.id !== id);
  if (!L.valid(data) || !save()) { data.garage = prev; return; }
  openGarageSwitcherModal();
}

// Keep active garage snapshot synchronized on every save
const _baseSaveForGarage = save;
save = function() {
  if (data.garage && Array.isArray(data.garage.profiles)) {
    const active = data.garage.profiles.find(p => p.id === data.garage.activeId);
    if (active) active.snapshot = extractActiveSnapshot();
  }
  return _baseSaveForGarage();
};

// Hook smart form enhancements & switchType auto-dates cleanly
const _origOpenFormForSmart = openForm;
openForm = function(type = 'fuel', id) {
  _origOpenFormForSmart(type, id);
  const e = data.entries.find(x => x.id === id) || { type, note: '', cost: '', liters: '' };
  installSmartFormEnhancements(e, id);
};

const _origSwitchTypeForSmart = switchType;
switchType = function(t) {
  _origSwitchTypeForSmart(t);
  if (['insurance', 'vignette', 'inspection'].includes(t) && !draftEditId) {
    applySmartDocDates(t);
  }
};

// ===========================================================================
// 8. 1-GLANCE CAR HEALTH CARD (حالة سيارتي بنظرة وحدة) & VOICE / MAGIC BAR
// ===========================================================================
function computeCarHealth() {
  const alerts = [];
  const today = L.day();
  const km = currentKm();

  // Check oil due (including previous-owner archive fallback if no personal oil change yet)
  const lastOil = L.sorted(data).filter(e => e.type === 'oil').at(-1);
  const archiveOil = !lastOil ? (data.historicalRecords || []).filter(h => h.type === 'oil' && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
  const oilRef = lastOil || archiveOil;
  if (oilRef) {
    const plan = lastOil && typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil) : { km: data.vehicle.oilInterval || 10000, months: data.vehicle.oilMonths || 12, warnKm: 500 };
    const remKm = (oilRef.km + plan.km) - km;
    const nextDt = oilRef.date ? L.addMonths(oilRef.date, plan.months) : null;
    const remDays = nextDt ? (L.days(today, nextDt) - 1) : 999;
    if (remKm <= 0 || remDays <= 0) {
      alerts.push({ level: 'red', text: spText('Vidange à faire maintenant !', 'Oil change due now!', 'وقت الفيدانج وصل دابا!'), btn: spText('Enregistrer', 'Log oil', 'سجّل الفيدانج'), action: "openForm('oil')" });
    } else if (remKm <= (plan.warnKm || 500) || remDays <= 20) {
      alerts.push({ level: 'amber', text: spText(`Vidange bientôt : ${n(remKm)} km restants`, `Oil change soon: ${n(remKm)} km left`, `الفيدانج قريب: باقي ${n(remKm)} كم`), btn: spText('Préparer', 'Prepare', 'وجد الورقة'), action: "navigate('garageSheet')" });
    }
  }

  // Check insurance / inspection / vignette expiry
  const docNames = {
    insurance: spText('Assurance', 'Insurance', 'التأمين'),
    inspection: spText('Visite technique', 'Inspection', 'الفحص التقني'),
    vignette: spText('Vignette', 'Vignette', 'الضريبة السنوية')
  };
  for (const type of ['insurance', 'inspection', 'vignette']) {
    const last = (data.entries || []).filter(e => e.type === type && e.coverageEnd).sort((a, b) => a.coverageEnd.localeCompare(b.coverageEnd)).at(-1);
    if (!last) continue;
    const days = L.days(today, last.coverageEnd) - 1;
    if (days < 0) {
      alerts.push({ level: 'red', text: spText(`${docNames[type]} expirée depuis ${Math.abs(days)} j !`, `${docNames[type]} expired ${Math.abs(days)}d ago!`, `${docNames[type]} سالات منذ ${Math.abs(days)} يوم!`), btn: spText('Renouveler', 'Renew', 'تجديد'), action: `openForm('${type}')` });
    } else if (days <= 30) {
      alerts.push({ level: 'amber', text: spText(`${docNames[type]} expire dans ${days} j`, `${docNames[type]} expires in ${days}d`, `${docNames[type]} غادي تسالي خلال ${days} يوم`), btn: type === 'inspection' ? spText('Checklist', 'Checklist', 'قائمة التحضير') : spText('Voir', 'View', 'شوف'), action: type === 'inspection' ? "navigate('visiteCheck')" : "navigate('documents')" });
    }
  }

  if (alerts.some(a => a.level === 'red')) return { status: 'red', top: alerts.find(a => a.level === 'red'), count: alerts.length };
  if (alerts.length) return { status: 'amber', top: alerts[0], count: alerts.length };

  const okSub = oilRef
    ? spText(`Prochaine vidange dans ${n(Math.max(0, oilRef.km + (lastOil && typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil).km : (data.vehicle.oilInterval || 10000)) - km))} km`, `Next oil change in ${n(Math.max(0, oilRef.km + (data.vehicle.oilInterval || 10000) - km))} km`, `الفيدانج الجاي من بعد ${n(Math.max(0, oilRef.km + (lastOil && typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil).km : (data.vehicle.oilInterval || 10000)) - km))} كم`)
    : spText('Votre carnet est prêt · 2 clics pour tout noter', 'Your logbook is ready · 2 taps to log anything', 'تطبيقك جاهز · ضغطتين لتسجيل أي مصروف');
  return { status: 'ok', top: { text: okSub }, count: 0 };
}

function renderCarHealthCard() {
  const h = computeCarHealth();
  const title = h.status === 'red'
    ? '🔴 ' + spText('Attention requise', 'Action needed', 'انتبه! كاين إجراء مهم')
    : h.status === 'amber'
      ? '🟠 ' + spText('À prévoir bientôt', 'Coming up soon', 'تذكير قريب')
      : '🟢 ' + spText('Tout va bien !', 'All good!', 'طوموبيلتك بخير!');
  return `
    <div class="health-card health-${h.status}">
      <div style="flex:1;min-width:0">
        <b>${title}</b>
        <p>${esc(h.top.text)}</p>
      </div>
      ${h.top.btn ? `<button type="button" class="health-btn" onclick="${h.top.action}">${esc(h.top.btn)}</button>` : ''}
    </div>
  `;
}

function smartAutoProcessPhrase(raw) {
  const text = String(raw || '').trim();
  if (!text) {
    toast(spText('Dites ou tapez par exemple : « 200 DH mazout » ou « lavage 40 ».', 'Say or type e.g. "200 DH fuel" or "wash 40".', 'قول أو كتب مثلاً: "200 درهم مازوط" ولا "غسيل 40".'));
    return;
  }
  const parsed = typeof EaseLogic !== 'undefined' ? EaseLogic.parse(text) : null;
  if (!parsed || parsed.error) {
    toast(parsed?.error || spText('Phrase non comprise. Exemple : « 200 mazout ».', 'Could not understand. Example: "200 fuel".', 'ما فهمتش الجملة. مثال: "200 درهم مازوط".'));
    return;
  }
  openForm(parsed.type);
  if ($('date') && parsed.date) $('date').value = parsed.date;
  if ($('cost') && parsed.cost != null) {
    $('cost').value = parsed.cost;
    $('cost').dispatchEvent(new Event('input', { bubbles: true }));
  }
  if ($('km') && parsed.km != null) {
    $('km').value = parsed.km;
    $('km').dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (parsed.type === 'fuel' && $('liters') && parsed.liters != null) {
    $('liters').value = parsed.liters;
    $('liters').dispatchEvent(new Event('input', { bubbles: true }));
  }
  if ($('note') && parsed.note) $('note').value = parsed.note;
  const form = $('form');
  if (form) {
    const banner = document.createElement('div');
    banner.className = 'ocr-autofill-banner';
    banner.innerHTML = `⚡ ${spText('Préparé automatiquement — vérifiez et cliquez Enregistrer !', 'Auto-filled — review and tap Save!', 'تعمّر تلقائياً — راجع وضغط حفظ!')}`;
    form.prepend(banner);
    const submitBtn = form.querySelector('button.primary[type="submit"]') || form.querySelector('button.primary');
    if (submitBtn) submitBtn.textContent = '✓ ' + spText('Confirmer et enregistrer', 'Confirm & save', 'تأكيد وحفظ');
  }
}

let voiceRecActive = false;
function startSmartVoiceInput() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast(spText('Micro vocal indisponible ici : tapez simplement « 200 mazout » !', 'Voice mic unavailable here: just type "200 fuel"!', 'الميكرو ما خدامش هنا: كتب غير "200 مازوط" فالبلاصة!'));
    $('smartMagicInput')?.focus();
    return;
  }
  if (voiceRecActive) return;
  try {
    const rec = new SR();
    rec.lang = window.appLanguage === 'ar' ? 'ar-MA' : window.appLanguage === 'en' ? 'en-US' : 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    voiceRecActive = true;
    const btn = $('smartVoiceBtn');
    if (btn) btn.classList.add('listening');
    toast('🎤 ' + spText('Parlez maintenant… ex: « 200 dirhams mazout »', 'Speak now… e.g. "200 fuel"', 'هضر دابا… مثلاً: "درت 200 درهم مازوط"'));
    rec.onresult = ev => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      if ($('smartMagicInput')) $('smartMagicInput').value = spoken;
      if (spoken) smartAutoProcessPhrase(spoken);
    };
    rec.onerror = () => toast(spText('Micro non détecté : utilisez la saisie rapide ci-dessous.', 'Mic error: use quick text box below.', 'تعذر التقاط الصوت: استعمل الكتابة السريعة أسفله.'));
    rec.onend = () => {
      voiceRecActive = false;
      if ($('smartVoiceBtn')) $('smartVoiceBtn').classList.remove('listening');
    };
    rec.start();
  } catch (err) {
    voiceRecActive = false;
    toast(spText('Tapez simplement votre opération (ex: « 200 mazout »).', 'Just type your expense (e.g. "200 fuel").', 'كتب غير شنو درتي (مثال: "200 مازوط").'));
  }
}

function renderSmartMagicBar() {
  return `
    <div class="magic-bar-card">
      <div class="magic-bar-row">
        <button type="button" id="smartVoiceBtn" class="magic-mic-btn" onclick="startSmartVoiceInput()" aria-label="${spText('Dicter par la voix', 'Voice input', 'التسجيل بالصوت')}">🎤</button>
        <input id="smartMagicInput" type="text" placeholder="${spText('Ex : 200 mazout · lavage 40 · compteur 65200', 'e.g. 200 fuel · wash 40 · odometer 65200', 'مثال: 200 مازوط · غسيل 40 · عداد 65200')}" onkeydown="if(event.key==='Enter'){event.preventDefault();smartAutoProcessPhrase(this.value)}">
        <button type="button" class="magic-go-btn" onclick="smartAutoProcessPhrase($('smartMagicInput').value)">⚡</button>
      </div>
      <div class="smart-chips" style="margin-top:8px">
        <button type="button" class="smart-chip" onclick="quickLogCityExpense('parking',5,'Gardien')">🅿️ ${spText('Gardien 5 DH', 'Guard 5 DH', 'عساس 5 DH')}</button>
        <button type="button" class="smart-chip" onclick="quickLogCityExpense('parking',10,'Parking')">🅿️ ${spText('Parking 10 DH', 'Parking 10 DH', 'باركينغ 10 DH')}</button>
        <button type="button" class="smart-chip" onclick="quickLogCityExpense('wash',30,'Lavage')">🚿 ${spText('Lavage 30 DH', 'Wash 30 DH', 'غسيل 30 DH')}</button>
        <button type="button" class="smart-chip" onclick="smartAutoProcessPhrase('mazout 200 DH')">⛽ 200 DH</button>
      </div>
      ${renderUndoQuickExpenseBar()}
    </div>
  `;
}

// ===========================================================================
// 9. TABLEAU DE SUIVI VIDANGE, PNEUS & DOCUMENTS (lié au dernier compteur réel)
// ===========================================================================
function buildMaintenanceCountdownItems() {
  const today = L.day();
  const km = currentKm();
  const hasKmNow = km > 0;
  const items = [];

  // 1. Vidange (Oil change — with archive fallback if no personal oil change logged yet)
  const lastOil = L.sorted(data).filter(e => e.type === 'oil').at(-1);
  const archiveOil = !lastOil ? (data.historicalRecords || []).filter(h => h.type === 'oil' && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
  const oilRef = lastOil || archiveOil;
  if (oilRef) {
    const plan = lastOil && typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil) : { km: data.vehicle.oilInterval || 10000, months: data.vehicle.oilMonths || 12, warnKm: 500 };
    const nextKm = oilRef.km + plan.km;
    const remKm = hasKmNow ? (nextKm - km) : null;
    const nextDate = oilRef.date ? L.addMonths(oilRef.date, plan.months) : null;
    const remDays = nextDate ? (L.days(today, nextDate) - 1) : 999;
    const pctKm = hasKmNow && plan.km > 0 ? Math.max(0, Math.min(100, Math.round(((km - oilRef.km) / plan.km) * 100))) : 0;
    const status = (remKm !== null && remKm <= 0) || remDays <= 0 ? 'due' : (remKm !== null && remKm <= (plan.warnKm || 500)) || remDays <= 30 ? 'warn' : 'ok';
    const archTag = !lastOil ? spText(' · archive', ' · archive', ' · أرشيف') : '';
    const etaStr = remKm !== null && remKm > 0 ? formatPaceEta(remKm) : '';
    items.push({
      id: 'oil', icon: 'oil',
      title: spText('Vidange moteur', 'Oil change', 'الفيدانج (زيت المحرك)'),
      status, pct: pctKm,
      mainRight: remKm !== null
        ? (remKm > 0 ? spText(`Reste ${n(remKm)} km`, `${n(remKm)} km left`, `باقي ${n(remKm)} كم`) : spText(`Dépassée de ${n(Math.abs(remKm))} km`, `Overdue by ${n(Math.abs(remKm))} km`, `فاتت بـ ${n(Math.abs(remKm))} كم`))
        : (nextDate ? spText(`Échéance ${date(nextDate)}`, `Due ${date(nextDate)}`, `الموعد ${date(nextDate)}`) : '—'),
      sub: spText(`Dernière : ${n(oilRef.km)} km${oilRef.date ? ' (' + date(oilRef.date) + ')' : ''}${archTag} · Prochaine : ${n(nextKm)} km${etaStr ? ' (' + etaStr + ')' : nextDate ? ' ou ' + date(nextDate) : ''}`, `Last: ${n(oilRef.km)} km${oilRef.date ? ' (' + date(oilRef.date) + ')' : ''}${archTag} · Next: ${n(nextKm)} km${etaStr ? ' (' + etaStr + ')' : nextDate ? ' or ' + date(nextDate) : ''}`, `آخر فيدانج: ${n(oilRef.km)} كم${oilRef.date ? ' (' + date(oilRef.date) + ')' : ''}${archTag} · الجاي: ${n(nextKm)} كم${etaStr ? ' (' + etaStr + ')' : nextDate ? ' أو ' + date(nextDate) : ''}`),
      action: "openForm('oil')", btn: spText('Enregistrer', 'Log', 'تسجيل')
    });
  } else {
    items.push({
      id: 'oil', icon: 'oil', title: spText('Vidange moteur', 'Oil change', 'الفيدانج (زيت المحرك)'),
      status: 'missing', pct: 0,
      mainRight: spText('À renseigner', 'Not set', 'غير مسجّل'),
      sub: spText('Ajoutez votre dernière vidange pour suivre les km restants automatiquement.', 'Add your last oil change to track remaining km.', 'سجّل آخر فيدانج باش يحسب ليك شحال باقي أوتوماتيكياً.'),
      action: "openForm('oil')", btn: spText('Ajouter', 'Add', 'إضافة')
    });
  }

  // 2. Pneus (Tires — Avant & Arrière, with archive fallback if no personal tire change logged yet)
  const frontTire = L.tireLast(data, 'front'), rearTire = L.tireLast(data, 'rear');
  const archiveTire = (!frontTire && !rearTire) ? (data.historicalRecords || []).filter(h => h.type === 'tires' && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
  const tireList = frontTire && rearTire && frontTire.id === rearTire.id
    ? [[spText('Pneus (4 roues)', 'Tires (All 4)', 'العجلات (الرويض 4)'), frontTire, false]]
    : (!frontTire && !rearTire && archiveTire)
      ? [[spText('Pneus (durée de vie)', 'Tires (lifespan)', 'العجلات (الرويض)'), archiveTire, true]]
      : [[spText('Pneus Avant', 'Front Tires', 'العجلات الأمامية'), frontTire, false], [spText('Pneus Arrière', 'Rear Tires', 'العجلات الخلفية'), rearTire, false]];

  for (const [label, lastT, isArchive] of tireList) {
    if (lastT) {
      const intervalKm = data.vehicle.tireInterval || 40000;
      const intervalM = data.vehicle.tireMonths || 60;
      const nextKm = lastT.hasKm !== false && lastT.km > 0 ? lastT.km + intervalKm : null;
      const remKm = hasKmNow && nextKm !== null ? (nextKm - km) : null;
      const nextDate = lastT.date ? L.addMonths(lastT.date, intervalM) : null;
      const remDays = nextDate ? (L.days(today, nextDate) - 1) : 999;
      const pctKm = hasKmNow && nextKm !== null && intervalKm > 0 ? Math.max(0, Math.min(100, Math.round(((km - lastT.km) / intervalKm) * 100))) : 0;
      const status = (remKm !== null && remKm <= 0) || remDays <= 0 ? 'due' : (remKm !== null && remKm <= 3000) || remDays <= 60 ? 'warn' : 'ok';
      const archTag = isArchive ? spText(' · archive', ' · archive', ' · أرشيف') : '';
      const tireEta = remKm !== null && remKm > 0 ? formatPaceEta(remKm) : '';
      items.push({
        id: 'tires-' + label, icon: 'tires', title: label, status, pct: pctKm,
        mainRight: remKm !== null
          ? (remKm > 0 ? spText(`Reste ${n(remKm)} km`, `${n(remKm)} km left`, `باقي ${n(remKm)} كم`) : spText(`À changer (${n(Math.abs(remKm))} km)`, `Replace now`, `خاصهم يتبدّلو!`))
          : (nextDate ? spText(`Jusqu’au ${date(nextDate)}`, `Until ${date(nextDate)}`, `حتى ${date(nextDate)}`) : '—'),
        sub: spText(`Changés à ${lastT.hasKm !== false ? n(lastT.km) + ' km' : '—'}${lastT.date ? ' (' + date(lastT.date) + ')' : ''}${archTag} · Prévu à ${nextKm ? n(nextKm) + ' km' : (nextDate ? date(nextDate) : '—')}${tireEta ? ' (' + tireEta + ')' : ''}`, `Changed at ${lastT.hasKm !== false ? n(lastT.km) + ' km' : '—'}${lastT.date ? ' (' + date(lastT.date) + ')' : ''}${archTag}${tireEta ? ' (' + tireEta + ')' : ''}`, `تبدّلو فـ ${lastT.hasKm !== false ? n(lastT.km) + ' كم' : '—'}${lastT.date ? ' (' + date(lastT.date) + ')' : ''}${archTag} · الجاي فـ ${nextKm ? n(nextKm) + ' كم' : (nextDate ? date(nextDate) : '—')}${tireEta ? ' (' + tireEta + ')' : ''}`),
        action: "openForm('tires')", btn: spText('Changer', 'Log', 'تسجيل')
      });
    } else if (tireList.length === 1 || label.includes('Avant') || label.includes('Front') || label.includes('الأمامية')) {
      items.push({
        id: 'tires-none', icon: 'tires', title: spText('Pneus (durée de vie)', 'Tires (lifespan)', 'العجلات (الرويض)'),
        status: 'missing', pct: 0,
        mainRight: spText('À renseigner', 'Not set', 'غير مسجّل'),
        sub: spText(`Intervalle réglé : ${n(data.vehicle.tireInterval || 40000)} km · ajoutez le dernier changement.`, `Interval: ${n(data.vehicle.tireInterval || 40000)} km · log last change.`, `المسافة المحددة: ${n(data.vehicle.tireInterval || 40000)} كم · سجّل آخر مرة بدّلتي الرويض.`),
        action: "openForm('tires')", btn: spText('Ajouter', 'Add', 'إضافة')
      });
      break;
    }
  }

  // 3. Documents (Assurance 6/12m, Visite 12m, Vignette 12m)
  const docDefs = [
    ['insurance', spText('Assurance', 'Insurance', 'التأمين')],
    ['inspection', spText('Visite technique', 'Technical inspection', 'الفحص التقني')],
    ['vignette', spText('Vignette', 'Road tax (Vignette)', 'الضريبة السنوية')]
  ];
  for (const [type, title] of docDefs) {
    const lastD = (data.entries || []).filter(e => e.type === type).sort((a, b) => (a.coverageEnd || a.date).localeCompare(b.coverageEnd || b.date)).at(-1);
    if (lastD && lastD.coverageStart && lastD.coverageEnd) {
      const m = docCoverageMonths(lastD.coverageStart, lastD.coverageEnd, type);
      const totalD = Math.max(1, L.days(lastD.coverageStart, lastD.coverageEnd));
      const elapsed = Math.max(0, L.days(lastD.coverageStart, today));
      const remDays = L.days(today, lastD.coverageEnd) - 1;
      const pct = Math.max(0, Math.min(100, Math.round((elapsed / totalD) * 100)));
      const status = remDays < 0 ? 'due' : remDays <= 30 ? 'warn' : 'ok';
      const monthlyShare = lastD.cost > 0 ? money(lastD.cost / m) + '/' + spText('mois', 'mo', 'شهر') : '';
      items.push({
        id: type, icon: 'document', title, status, pct,
        mainRight: remDays < 0 ? spText(`Expirée (${Math.abs(remDays)} j)`, `Expired (${Math.abs(remDays)}d)`, `سالات (${Math.abs(remDays)} يوم)`) : spText(`Reste ${remDays} j`, `${remDays}d left`, `باقي ${remDays} يوم`),
        sub: `${money(lastD.cost)} (${m} ${spText('mois', 'mo', 'شهر')}${monthlyShare ? ' · ' + monthlyShare : ''}) · ${spText('jusqu’au ', 'until ', 'إلى غاية ')}${date(lastD.coverageEnd)}`,
        action: `openForm('${type}')`, btn: spText('Renouveler', 'Renew', 'تجديد')
      });
    } else {
      items.push({
        id: type, icon: 'document', title, status: 'missing', pct: 0,
        mainRight: spText('À renseigner', 'Not set', 'غير مسجّل'),
        sub: spText('Ajoutez la date de validité pour répartir le coût par mois et recevoir un rappel.', 'Add validity dates to split monthly cost and get reminders.', 'أدخل الثمن والمدة باش يتقسّم على الشهور وتوصّل بالتذكير.'),
        action: `openForm('${type}')`, btn: spText('Ajouter', 'Add', 'إضافة')
      });
    }
  }

  // 4. Enabled custom plans (Distribution, Freins, Batterie, Filtres…)
  for (const plan of (data.plans || []).filter(p => p.enabled)) {
    const next = L.nextService(data, plan);
    if (!next) continue;
    const remKm = hasKmNow && next.km ? (next.km - km) : null;
    const remDays = next.date ? (L.days(today, next.date) - 1) : null;
    const pct = hasKmNow && next.km && plan.kmInterval > 0 ? Math.max(0, Math.min(100, Math.round(((km - next.last.km) / plan.kmInterval) * 100))) : 0;
    const status = (remKm !== null && remKm <= 0) || (remDays !== null && remDays <= 0) ? 'due' : (remKm !== null && remKm <= 1000) || (remDays !== null && remDays <= 30) ? 'warn' : 'ok';
    items.push({
      id: 'plan-' + plan.type, icon: 'repair', title: labels[plan.type] || plan.type, status, pct,
      mainRight: remKm !== null ? spText(`Reste ${n(remKm)} km`, `${n(remKm)} km left`, `باقي ${n(remKm)} كم`) : (remDays !== null ? spText(`Reste ${remDays} j`, `${remDays}d left`, `باقي ${remDays} يوم`) : '—'),
      sub: spText(`Dernier : ${date(next.last.date)}${next.km ? ' · Prévu à ' + n(next.km) + ' km' : ''}`, `Last: ${date(next.last.date)}${next.km ? ' · Next at ' + n(next.km) + ' km' : ''}`, `آخر مرة: ${date(next.last.date)}${next.km ? ' · الجاي فـ ' + n(next.km) + ' كم' : ''}`),
      action: `openForm('${plan.type}')`, btn: spText('Enregistrer', 'Log', 'تسجيل')
    });
  }

  // 4b. Diesel Fuel Filter & Brake Pads (if logged or present in historicalRecords archive)
  const extraParts = [
    { key: 'fuelfilter', formType: 'oil', interval: 25000, title: spText('Filtre gasoil', 'Fuel filter', 'فلتر المازوط'), match: e => e.type === 'fuelfilter' || /filtr.*(?:gaso|mazo|carbur)|فلتر.*مازو/i.test((e.note || '') + ' ' + (e.serviceLines || []).map(x => x.name).join(' ')) },
    { key: 'brakes', formType: 'brakes', interval: 40000, title: spText('Plaquettes de freins', 'Brake pads', 'بلاكيط الفران'), match: e => e.type === 'brakes' }
  ];
  for (const part of extraParts) {
    if (items.some(it => it.id === 'plan-' + part.key)) continue;
    const liveP = L.sorted(data).filter(e => part.match(e) && e.hasKm !== false && e.km > 0).at(-1);
    const archP = !liveP ? (data.historicalRecords || []).filter(h => h.type === part.key && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
    const refP = liveP || archP;
    if (!refP || !hasKmNow) continue;
    const driven = Math.max(0, km - refP.km);
    const remKm = (refP.km + part.interval) - km;
    const pct = Math.max(0, Math.min(100, Math.round((driven / part.interval) * 100)));
    const status = remKm <= 0 ? 'due' : remKm <= 3000 ? 'warn' : 'ok';
    const archTag = !liveP ? spText(' · archive', ' · archive', ' · أرشيف') : '';
    items.push({
      id: 'part-' + part.key, icon: 'repair', title: part.title, status, pct,
      mainRight: remKm > 0 ? spText(`Reste ${n(remKm)} km`, `${n(remKm)} km left`, `باقي ${n(remKm)} كم`) : spText(`À contrôler (+${n(Math.abs(remKm))} km)`, `Check now (+${n(Math.abs(remKm))} km)`, `خاص يتراقب (+${n(Math.abs(remKm))} كم)`),
      sub: spText(`Dernier : ${n(refP.km)} km${refP.date ? ' (' + date(refP.date) + ')' : ''}${archTag} · Parcourus : ${n(driven)} km / ${n(part.interval)} km`, `Last: ${n(refP.km)} km${refP.date ? ' (' + date(refP.date) + ')' : ''}${archTag} · Driven: ${n(driven)} km`, `آخر مرة: ${n(refP.km)} كم${refP.date ? ' (' + date(refP.date) + ')' : ''}${archTag} · ضربتي عليه: ${n(driven)} كم`),
      action: `openForm('${part.formType}')`, btn: spText('Enregistrer', 'Log', 'تسجيل')
    });
  }

  return items;
}

function renderMaintenanceCountdownBoard(compact = false) {
  const items = buildMaintenanceCountdownItems();
  const shown = compact ? items.slice(0, 3) : items;
  const km = currentKm();
  return `
    <section class="card countdown-board" style="margin-top:14px">
      <div class="row" style="margin-bottom:10px">
        <div>
          <h3 style="margin:0">⏳ ${spText('Échéances en direct (Vidange, Pneus, Papiers)', 'Live Maintenance Countdown', 'متى تبدّل الفيدانج، الرويض والوثائق')}</h3>
          <small class="muted">${km > 0 ? spText('Basé sur votre dernier compteur : ', 'Based on latest odometer: ', 'حسب آخر عداد مسجّل: ') + '<b>' + n(km) + ' km</b>' : spText('Ajoutez un relevé compteur pour le suivi km', 'Add an odometer reading for km tracking', 'سجّل العداد باش يبان ليك شحال باقي بالكيلومتر')}</small>
        </div>
        ${compact ? `<button type="button" class="link" onclick="navigate('maintenance')">${spText('Tout voir', 'View all', 'الكل')} →</button>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${shown.map(it => `
          <div class="countdown-item st-${it.status}">
            <div class="row" style="gap:8px">
              <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px">${uiIcon(it.icon)} ${esc(it.title)}</span>
              <span class="road-check-badge ${it.status}">${esc(it.mainRight)}</span>
            </div>
            ${it.status !== 'missing' ? `<div class="progress" style="margin:7px 0 5px"><i class="cap-fill ${it.status === 'due' ? 'over' : it.status}" style="width:${it.pct}%"></i></div>` : ''}
            <div class="row" style="gap:8px;margin-top:3px">
              <small class="muted" style="flex:1;line-height:1.4">${esc(it.sub)}</small>
              <button type="button" class="link" style="padding:2px 6px;flex:none" onclick="${it.action}">${esc(it.btn)}</button>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

// ===========================================================================
// 10. EXPORT EXCEL CSV POUR N'IMPORTE QUELLE PÉRIODE (Du ... au ...)
// ===========================================================================
function exportRangeCsv(start, end) {
  const rows = L.sorted(data).filter(e => e.date >= start && e.date <= end);
  if (!rows.length) {
    toast(spText('Aucune dépense sur cette période.', 'No expenses in this period.', 'ما كاين حتى مصروف فهاد الفترة.'));
    return;
  }
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const header = ['Date', 'Catégorie', 'Montant (DH)', 'Kilométrage', 'Litres', 'Début validité', 'Fin validité', 'Note'].map(q).join(';');
  const lines = rows.map(e => [e.date, labels[e.type] || e.type, e.cost, e.hasKm === false ? '' : e.km, e.liters ?? '', e.coverageStart || '', e.coverageEnd || '', e.note || ''].map(q).join(';'));
  const csv = '\uFEFF' + [header, ...lines].join('\r\n');
  if (window.Android?.exportCsv) {
    Android.exportCsv(csv, start.slice(0, 7));
  } else {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `AutoCarnet-${start}_${end}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(spText('Export Excel CSV téléchargé.', 'Excel CSV downloaded.', 'تم تحميل ملف Excel CSV.'));
  }
}

function shareTcoWhatsApp(r) {
  const lines = [
    `📊 *AutoCarnet · Bilan Global (${r.start} → ${r.end})*`,
    `🚗 *Véhicule* : ${data.vehicle?.name || 'Ma voiture'}`,
    `💰 *Coût réel réparti* : *${money(r.allocated)}* (Payé : ${money(r.paid)})`,
    `📅 *Coût par mois* : *${money(r.perMonth)} / mois*`,
    `📆 *Coût par jour* : ${money(r.perDay)} / jour`,
    r.km > 0 ? `🛣️ *Distance* : ${n(r.km)} km (${money(r.perKm)} / km)` : '',
    '📱 _Généré par AutoCarnet_'
  ].filter(Boolean);
  const text = lines.join('\n');
  if (window.Android?.shareText) Android.shareText(text, 'Bilan Global AutoCarnet');
  else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

// ===========================================================================
// 11. PROVISION MENSUELLE AUTOMATIQUE ("شحال خاصني نخبي كل شهر؟")
// ===========================================================================
function computeMonthlyProvision() {
  const rows = [];
  const entries = L.sorted(data);

  // Documents (Assurance ÷ 3/6/12m, Vignette ÷ 12m, Visite ÷ 12m)
  const docSpecs = [
    ['insurance', spText('Assurance', 'Insurance', 'التأمين'), 12],
    ['vignette', spText('Vignette', 'Road tax', 'الضريبة السنوية'), 12],
    ['inspection', spText('Visite technique', 'Inspection', 'الفحص التقني'), 12]
  ];
  for (const [type, label, defMonths] of docSpecs) {
    const last = entries.filter(e => e.type === type && e.cost > 0).at(-1);
    if (last) {
      const m = last.coverageStart && last.coverageEnd ? docCoverageMonths(last.coverageStart, last.coverageEnd, type) : defMonths;
      rows.push({ type, label, monthly: last.cost / m, detail: `${money(last.cost)} ÷ ${m} ${spText('mois', 'mo', 'شهر')}` });
    }
  }

  // Vidange (from last oil change cost ÷ oilMonths)
  const lastOil = entries.filter(e => e.type === 'oil' && e.cost > 0).at(-1);
  if (lastOil) {
    const plan = typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil) : { months: data.vehicle.oilMonths || 12 };
    const m = Math.max(1, plan.months || 12);
    rows.push({ type: 'oil', label: spText('Vidange moteur', 'Oil change', 'الفيدانج'), monthly: lastOil.cost / m, detail: `${money(lastOil.cost)} ÷ ${m} ${spText('mois', 'mo', 'شهر')}` });
  }

  // Pneus (from last tire change cost ÷ tireMonths)
  const lastTire = entries.filter(e => e.type === 'tires' && e.cost > 0).at(-1);
  if (lastTire) {
    const m = Math.max(1, data.vehicle.tireMonths || 60);
    rows.push({ type: 'tires', label: spText('Pneus', 'Tires', 'العجلات'), monthly: lastTire.cost / m, detail: `${money(lastTire.cost)} ÷ ${m} ${spText('mois', 'mo', 'شهر')}` });
  }

  // Recurring monthly fixed charges (Gardien, Crédit, GPS…) + active Subscriptions (Parking mensuel…)
  const seenTitles = new Set();
  for (const b of (data.recurringBills || []).filter(x => x.enabled !== false && x.amount > 0)) {
    seenTitles.add(String(b.title || '').trim().toLowerCase());
    rows.push({ type: b.type || 'subscription', label: b.title, monthly: b.amount, detail: spText('Charge fixe mensuelle', 'Monthly fixed bill', 'مصروف شهري ثابت') });
  }
  for (const s of (data.subscriptions || []).filter(x => x.enabled !== false && x.amount > 0)) {
    const key = String(s.title || '').trim().toLowerCase();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    rows.push({ type: s.kind || 'subscription', label: s.title || spText('Abonnement mensuel', 'Monthly subscription', 'اشتراك شهري'), monthly: s.amount, detail: spText('Abonnement mensuel actif', 'Active monthly subscription', 'اشتراك شهري مفعّل') });
  }

  const totalMonthly = rows.reduce((s, r) => s + r.monthly, 0);
  return { totalMonthly, totalYearly: totalMonthly * 12, rows };
}

function renderMonthlyProvisionCard() {
  const p = computeMonthlyProvision();
  if (!p.rows.length) {
    return `
      <section class="accent-card" style="margin-top:14px">
        <h3>💰 ${spText('Combien mettre de côté chaque mois ?', 'Monthly Car Savings Target', 'شحال خاصني نخبي كل شهر؟')}</h3>
        <p class="muted">${spText('Enregistrez votre assurance, vignette, visite ou vidange pour calculer automatiquement le montant mensuel à prévoir sans surprise.', 'Log your insurance, vignette, inspection or oil change to auto-calculate your monthly reserve.', 'سجّل التأمين أو الفينييت أو الفيدانج باش يحسب ليك شحال تخبي كل شهر بلا مفاجآت.')}</p>
        <button type="button" class="secondary" onclick="openRecurringBillsModal()">💳 ${spText('Ajouter une charge fixe (Gardien, Crédit…)', 'Add fixed monthly bill (Guard, Loan…)', 'إضافة مصروف شهري ثابت (العساس، الكريدي…)')}</button>
      </section>
    `;
  }
  return `
    <section class="provision-card" style="margin-top:14px">
      <div class="row">
        <div>
          <small class="muted">💰 ${spText('TIRELIRE AUTO · SANS SURPRISE', 'AUTO SAVINGS TARGET', 'شحال خاصك تخبي كل شهر بلا مفاجأة')}</small>
          <strong style="display:block;font-size:28px;color:var(--green);letter-spacing:-1px;margin:4px 0">${money(p.totalMonthly)} <span style="font-size:13px;font-weight:500">/ ${spText('mois', 'mo', 'شهر')}</span></strong>
          <small class="muted">${spText('Soit ', 'Equals ', 'يعني ')}<b>${money(p.totalYearly)} / ${spText('an', 'year', 'عام')}</b> ${spText('hors carburant', 'excluding fuel', 'بلا مازوط')}</small>
        </div>
        <button type="button" class="secondary" style="width:auto;margin-top:0;padding:8px 12px;font-size:12px" onclick="openRecurringBillsModal()">＋ ${spText('Charges fixes', 'Fixed bills', 'مصاريف ثابتة')}</button>
      </div>
      <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">
        ${p.rows.map(r => `
          <div class="sub-box" style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;font-size:12px">
            <div><b>${esc(r.label)}</b><small class="muted" style="display:block">${esc(r.detail)}</small></div>
            <b class="val-green">${money(r.monthly)}</b>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

// ===========================================================================
// 12. PRÉVISION DES DÉPENSES DES 90 PROCHAINS JOURS
// ===========================================================================
function computeUpcoming90Days() {
  const today = L.day(), km = currentKm(), entries = L.sorted(data), list = [];
  const docNames = { insurance: spText('Assurance', 'Insurance', 'التأمين'), inspection: spText('Visite technique', 'Inspection', 'الفحص التقني'), vignette: spText('Vignette', 'Vignette', 'الفينييت') };

  for (const type of ['insurance', 'inspection', 'vignette']) {
    const last = entries.filter(e => e.type === type && e.coverageEnd).sort((a, b) => a.coverageEnd.localeCompare(b.coverageEnd)).at(-1);
    if (!last) continue;
    const days = L.days(today, last.coverageEnd) - 1;
    if (days <= 90) {
      list.push({ title: docNames[type], dueDate: last.coverageEnd, days, estCost: last.cost || 0, type, urgent: days <= 15 });
    }
  }

  const lastOil = entries.filter(e => e.type === 'oil').at(-1);
  const archiveOil = !lastOil ? (data.historicalRecords || []).filter(h => h.type === 'oil' && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
  const oilRef = lastOil || archiveOil;
  if (oilRef) {
    const plan = lastOil && typeof WorkflowLogic !== 'undefined' ? WorkflowLogic.plan(data, lastOil) : { km: data.vehicle.oilInterval || 10000, months: data.vehicle.oilMonths || 12 };
    const nextDate = oilRef.date ? L.addMonths(oilRef.date, plan.months) : null;
    const days = nextDate ? (L.days(today, nextDate) - 1) : 999;
    const remKm = km > 0 ? (oilRef.km + plan.km - km) : null;
    if (days <= 90 || (remKm !== null && remKm <= 2500)) {
      list.push({ title: spText('Vidange moteur', 'Oil change', 'الفيدانج'), dueDate: nextDate, days: nextDate ? days : null, remKm, estCost: lastOil ? (lastOil.cost || 0) : 0, type: 'oil', urgent: days <= 15 || (remKm !== null && remKm <= 500) });
    }
  }

  const lastTire = L.tireLast(data, 'front') || L.tireLast(data, 'rear');
  const archiveTire = !lastTire ? (data.historicalRecords || []).filter(h => h.type === 'tires' && h.km > 0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.km || 0) - (b.km || 0)).at(-1) : null;
  const tireRef = lastTire || archiveTire;
  if (tireRef && km > 0 && tireRef.hasKm !== false) {
    const remKm = (tireRef.km + (data.vehicle.tireInterval || 40000)) - km;
    if (remKm <= 3000) {
      list.push({ title: spText('Changement pneus', 'Tire replacement', 'تبديل العجلات'), dueDate: null, days: null, remKm, estCost: lastTire ? (lastTire.cost || 0) : 0, type: 'tires', urgent: remKm <= 500 });
    }
  }

  list.sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  return { items: list, totalEstimated: list.reduce((s, x) => s + (x.estCost || 0), 0) };
}

function renderUpcoming90DaysCard() {
  const up = computeUpcoming90Days();
  if (!up.items.length) return '';
  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:8px">
        <h3 style="margin:0">📅 ${spText('À prévoir dans les 90 jours', 'Upcoming in next 90 days', 'مصاريف متوقعة خلال 90 يوم')}</h3>
        ${up.totalEstimated > 0 ? `<span class="road-check-badge warn">≈ ${money(up.totalEstimated)}</span>` : ''}
      </div>
      ${up.items.map(it => `
        <div class="sub-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px">
          <div>
            <b>${esc(it.title)}</b>
            <small class="muted" style="display:block">${it.dueDate ? date(it.dueDate) + (it.days < 0 ? ' · ' + spText('expiré', 'overdue', 'فات الأجل') : ' · J-' + it.days) : ''}${it.remKm !== null && it.remKm !== undefined ? (it.dueDate ? ' · ' : '') + spText('reste ', '', 'باقي ') + n(Math.max(0, it.remKm)) + ' km' : ''}</small>
          </div>
          <div style="text-align:end">
            <b class="${it.urgent ? 'val-red' : 'val-amber'}">${it.estCost > 0 ? '≈ ' + money(it.estCost) : '—'}</b>
            <button type="button" class="link" style="display:block;padding:0;font-size:11px" onclick="openForm('${it.type}')">${spText('Enregistrer', 'Log', 'تسجيل')}</button>
          </div>
        </div>
      `).join('')}
    </section>
  `;
}

// ===========================================================================
// 13. COMPARATEUR INTELLIGENT DES STATIONS (Meilleur Prix DH/L Réel)
// ===========================================================================
function computeSmartStations() {
  const fuels = L.sorted(data).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0);
  if (!fuels.length) return null;
  const map = {};
  for (const e of fuels) {
    const st = SMART_STATIONS.find(s => (e.note || '').toLowerCase().includes(s.toLowerCase()));
    if (!st) continue;
    if (!map[st]) map[st] = { name: st, count: 0, liters: 0, cost: 0 };
    map[st].count++;
    map[st].liters += e.liters;
    map[st].cost += e.cost;
  }
  const stations = Object.values(map).map(s => ({ ...s, avgPrice: s.cost / s.liters })).sort((a, b) => a.avgPrice - b.avgPrice);
  const last = fuels.at(-1);
  const lastPrice = last.cost / last.liters;
  const cutoff = L.addMonths(L.day(), -3);
  const recent = fuels.filter(e => e.date >= cutoff);
  const avg3m = recent.length ? recent.reduce((s, e) => s + e.cost, 0) / recent.reduce((s, e) => s + e.liters, 0) : lastPrice;
  const allPrices = fuels.map(e => e.cost / e.liters);
  const minPrice = Math.min(...allPrices), maxPrice = Math.max(...allPrices);
  const totalLiters = fuels.reduce((s, e) => s + e.liters, 0);
  const totalCost = fuels.reduce((s, e) => s + e.cost, 0);
  const savedVsMax = maxPrice > minPrice ? Math.max(0, Math.round(totalLiters * maxPrice - totalCost)) : 0;
  return { stations, cheapest: stations[0] || null, priciest: stations.length > 1 ? stations[stations.length - 1] : null, lastPrice, avg3m, delta: lastPrice - avg3m, minPrice, maxPrice, savedVsMax };
}

function renderSmartStationInsight() {
  const info = computeSmartStations();
  if (!info || (!info.stations.length && Math.abs(info.delta) < 0.01 && info.savedVsMax <= 0)) return '';
  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:8px">
        <h3 style="margin:0">⛽ ${spText('Analyse Stations & Prix du Litre', 'Smart Fuel Station Insight', 'مقارنة المحطات وثمن اللتر')}</h3>
        <span class="road-check-badge ${info.delta <= 0 ? 'ok' : 'warn'}"><bdi dir="ltr">${info.delta <= 0 ? '▼' : '▲'} ${info.delta >= 0 ? '+' : ''}${n(info.delta, 2)} DH/L</bdi></span>
      </div>
      <p class="muted" style="margin:0 0 10px">${spText(`Dernier plein : ${money(info.lastPrice)}/L · Moyenne 3 mois : ${money(info.avg3m)}/L.`, `Last fill-up: ${money(info.lastPrice)}/L · 3-month avg: ${money(info.avg3m)}/L.`, `آخر تعبئة: ${money(info.lastPrice)}/لتر · معدل 3 شهور: ${money(info.avg3m)}/لتر.`)}</p>
      ${info.savedVsMax >= 5 ? `<div class="sub-box" style="margin-bottom:8px">💸 ${spText('Fourchette réelle payée', 'Real price range paid', 'أرخص وأغلى ثمن عمّرتي بيه')} : <bdi dir="ltr"><b>${n(info.minPrice, 2)}</b> → <b>${n(info.maxPrice, 2)} DH/L</b></bdi> · <span class="val-green">${spText('Économisé vs prix max', 'Saved vs max price', 'وفّرتي مقارنة بأغلى ثمن')} : <bdi dir="ltr"><b>≈ ${money(info.savedVsMax)}</b></bdi></span></div>` : ''}
      ${info.cheapest ? `<div class="sub-box" style="margin-bottom:8px;border-color:var(--green)">🏆 <b>${esc(info.cheapest.name)}</b> — ${spText('la plus économique chez vous', 'best average price', 'الأرخص حسب تعبئاتك')} : <bdi dir="ltr" class="val-green"><b>${money(info.cheapest.avgPrice)}/L</b></bdi> (${info.cheapest.count} ${spText('pleins', 'fill-ups', 'تعبئات')})</div>` : ''}
      ${info.stations.length > 1 ? `<div class="station-grid">${info.stations.map(s => `<div class="station-card"><b>${esc(s.name)}</b><strong dir="ltr">${n(s.avgPrice, 2)} DH/L</strong><small dir="ltr">${s.count}× · ${n(s.liters, 1)} L</small></div>`).join('')}</div>` : ''}
    </section>
  `;
}

// ===========================================================================
// 14. CHARGES FIXES MENSUELLES EN 1 CLIC (Gardien, Crédit, GPS…)
// ===========================================================================
function getPendingRecurringBills(periodMonth) {
  const dismissedKey = 'autocarnet-rec-skip-' + periodMonth;
  let skipped = [];
  try { skipped = JSON.parse(localStorage.getItem(dismissedKey) || '[]'); } catch (e) {}
  const pending = [];
  const seenTitles = new Set();

  for (const b of (data.recurringBills || []).filter(x => x.enabled !== false && x.amount > 0)) {
    const key = String(b.title || '').trim().toLowerCase();
    seenTitles.add(key);
    if (skipped.includes(b.id)) continue;
    const alreadyPaid = (data.entries || []).some(e => e.date.startsWith(periodMonth) && e.type === (b.type || 'subscription') && (e.note || '').includes(b.title));
    if (!alreadyPaid) pending.push({ id: b.id, title: b.title, amount: b.amount, type: b.type || 'subscription', source: 'recurring' });
  }

  for (const s of (data.subscriptions || []).filter(x => x.enabled !== false && x.amount > 0)) {
    const title = s.title || spText('Abonnement mensuel', 'Monthly subscription', 'اشتراك شهري');
    const key = title.trim().toLowerCase();
    if (seenTitles.has(key) || skipped.includes(s.id)) continue;
    if (s.startDate && s.startDate.slice(0, 7) > periodMonth) continue;
    seenTitles.add(key);
    const alreadyPaid = (data.entries || []).some(e =>
      (e.subscriptionId === s.id && e.subscriptionPeriod === periodMonth) ||
      (e.date.startsWith(periodMonth) && e.type === (s.kind || 'subscription') && (e.note || '').toLowerCase().includes(key))
    );
    if (!alreadyPaid) pending.push({ id: s.id, title, amount: s.amount, type: s.kind || 'subscription', source: 'subscription' });
  }

  return pending;
}

function confirmRecurringBill(id, periodMonth) {
  const pm = periodMonth || L.day().slice(0, 7);
  const bill = (data.recurringBills || []).find(b => b.id === id);
  const sub = !bill ? (data.subscriptions || []).find(s => s.id === id) : null;
  const item = bill || sub;
  if (!item) return;
  const title = item.title || spText('Abonnement mensuel', 'Monthly subscription', 'اشتراك شهري');
  const rawType = bill ? bill.type : item.kind;
  const oldEntries = data.entries;
  const entry = {
    id: crypto.randomUUID(),
    type: ['parking', 'subscription', 'wash', 'other'].includes(rawType) ? rawType : 'subscription',
    date: L.day(),
    km: 0,
    hasKm: false,
    cost: Number(item.amount),
    note: sub ? `${title} · période ${pm}` : title,
    photos: [],
    ...(sub ? { subscriptionId: sub.id, subscriptionPeriod: pm } : {})
  };
  data.entries = [...data.entries, entry];
  if (!L.valid(data) || !save()) { data.entries = oldEntries; toast(spText('Enregistrement impossible.', 'Save failed.', 'تعذر الحفظ.')); return; }
  render();
  toast('✓ ' + title + ' (' + money(item.amount) + ') ' + spText('enregistré !', 'logged!', 'تسجّل!'));
}

function skipRecurringBillForMonth(id, periodMonth) {
  const key = 'autocarnet-rec-skip-' + periodMonth;
  let list = [];
  try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
  if (!list.includes(id)) list.push(id);
  try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
  render();
}

function renderRecurringDueBanner(periodMonth) {
  const due = getPendingRecurringBills(periodMonth);
  if (!due.length) return '';
  return due.slice(0, 2).map(b => `
    <div class="recurring-nudge">
      <div style="flex:1;min-width:0">
        <b>💳 ${spText('Payé ce mois-ci ?', 'Paid this month?', 'واش خلّصتي هاد الشهر؟')}</b>
        <small>${esc(b.title)} · <b>${money(b.amount)}</b></small>
      </div>
      <button type="button" class="primary" style="width:auto;margin-top:0;padding:8px 12px;font-size:12px;min-height:36px" onclick="confirmRecurringBill('${esc(b.id)}','${periodMonth}')">✓ ${spText('Oui, noter', 'Yes, log', 'نعم، سجّل')}</button>
      <button type="button" class="link" style="padding:4px 6px" onclick="skipRecurringBillForMonth('${esc(b.id)}','${periodMonth}')" aria-label="Plus tard">✕</button>
    </div>
  `).join('');
}

function openRecurringBillsModal() {
  const bills = data.recurringBills || [];
  $('form').dataset.mode = 'recurringBills';
  $('formtitle').textContent = spText('Charges Fixes Mensuelles', 'Fixed Monthly Bills', 'المصاريف الشهرية الثابتة');
  $('form').innerHTML = `
    <p class="muted">${spText('Ajoutez vos frais mensuels fixes (Gardien parking, Crédit auto, GPS…). AutoCarnet vous proposera de les noter en 1 clic chaque mois.', 'Add recurring bills (Parking guard, Car loan, GPS…). Confirm them in 1 tap each month.', 'زيد مصاريفك الثابتة (العساس، الكريدي، GPS…). كل شهر غادي تسجلهم بضغطة وحدة.')}</p>
    ${bills.length ? `<div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${bills.map(b => `
      <div class="sub-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><b>${esc(b.title)}</b><small class="muted" style="display:block">${money(b.amount)} / ${spText('mois', 'mo', 'شهر')} · ${esc(labels[b.type] || b.type)}</small></div>
        <button type="button" class="link danger" onclick="deleteRecurringBill('${esc(b.id)}')">✕</button>
      </div>
    `).join('')}</div>` : ''}
    <div class="card" style="margin-top:12px">
      <h3 style="margin-bottom:8px">＋ ${spText('Nouvelle charge fixe', 'Add fixed bill', 'مصروف شهري جديد')}</h3>
      <div class="smart-chips" style="margin-bottom:8px">
        <button type="button" class="smart-chip" onclick="$('recTitle').value='Parking gardien';$('recAmount').value='100';$('recType').value='parking'">🅿️ ${spText('Gardien 100 DH', 'Guard 100 DH', 'العساس 100 DH')}</button>
        <button type="button" class="smart-chip" onclick="$('recTitle').value='Crédit / Traite auto';$('recType').value='subscription'">🏦 ${spText('Crédit auto', 'Car loan', 'كريدي السيارة')}</button>
        <button type="button" class="smart-chip" onclick="$('recTitle').value='Abonnement GPS';$('recAmount').value='50';$('recType').value='subscription'">📡 GPS 50 DH</button>
      </div>
      ${field('recTitle', spText('Nom de la charge', 'Bill name', 'اسم المصروف'), 'text', '', 'required maxlength="80" placeholder="Ex. Gardien parking"')}
      <div class="fields">
        <div>${field('recAmount', spText('Montant / mois (DH)', 'Amount / month (DH)', 'المبلغ الشهري (درهم)'), 'number', '', 'required min="1" max="100000" step="1"')}</div>
        <div><label for="recType">${spText('Catégorie', 'Category', 'الفئة')}</label><select id="recType"><option value="parking">Parking</option><option value="subscription">${spText('Abonnement / Crédit', 'Subscription / Loan', 'اشتراك / كريدي')}</option><option value="wash">${spText('Lavage', 'Wash', 'غسيل')}</option><option value="other">${spText('Autre', 'Other', 'أخرى')}</option></select></div>
      </div>
      <button type="submit" class="primary">${spText('Enregistrer cette charge fixe', 'Save fixed bill', 'حفظ المصروف الثابت')}</button>
    </div>
  `;
  $('form').onsubmit = ev => {
    ev.preventDefault();
    const title = ($('recTitle')?.value || '').trim();
    const amount = Number($('recAmount')?.value || 0);
    const type = $('recType')?.value || 'subscription';
    if (!title || !Number.isFinite(amount) || amount <= 0) return;
    const prev = data.recurringBills;
    data.recurringBills = [...(data.recurringBills || []), { id: 'rec-' + crypto.randomUUID().slice(0, 8), title, amount, type, enabled: true }];
    if (!L.valid(data) || !save()) { data.recurringBills = prev; return; }
    toast('✓ ' + title + ' ' + spText('ajouté.', 'added.', 'تزاد.'));
    openRecurringBillsModal();
  };
  if (!$('dialog').open) $('dialog').showModal();
}

function deleteRecurringBill(id) {
  const prev = data.recurringBills;
  data.recurringBills = (data.recurringBills || []).filter(b => b.id !== id);
  if (!L.valid(data) || !save()) { data.recurringBills = prev; return; }
  openRecurringBillsModal();
}

// ===========================================================================
// 15. RAPPEL SAUVEGARDE ZIP (30 JOURS) & AUTONOMIE DERNIER PLEIN
// ===========================================================================
function renderBackupNudgeBanner() {
  if ((data.entries || []).length < 3) return '';
  try {
    if (window.Android?.backupStatus) {
      const st = JSON.parse(Android.backupStatus() || '{}');
      if (st.enabled) return '';
    }
    const lastExp = Number(localStorage.getItem('autocarnet-last-export') || 0);
    const snoozeUntil = Number(localStorage.getItem('autocarnet-backup-snooze') || 0);
    const now = Date.now();
    if (snoozeUntil > now) return '';
    if (lastExp > 0 && (now - lastExp) < 30 * 86400000) return '';
    if (lastExp === 0) {
      localStorage.setItem('autocarnet-last-export', String(now - 25 * 86400000));
      return '';
    }
  } catch (e) { return ''; }
  return `
    <div class="backup-nudge">
      <div style="flex:1">
        <b>🛡️ ${spText('Protégez vos données (30 j sans sauvegarde)', 'Protect your data (30d since last backup)', 'احمِ بياناتك (دازت 30 يوم بلا Backup)')}</b>
        <small>${spText('Exportez un fichier ZIP complet en 1 clic.', 'Export a full ZIP backup in 1 tap.', 'احفظ نسخة ZIP كاملة بضغطة وحدة.')}</small>
      </div>
      <button type="button" class="secondary" style="width:auto;margin-top:0;padding:8px 12px;font-size:12px" onclick="exportData()">↓ ZIP</button>
      <button type="button" class="link" style="padding:4px 6px" onclick="localStorage.setItem('autocarnet-backup-snooze',String(Date.now()+7*86400000));render()" aria-label="Plus tard">✕</button>
    </div>
  `;
}

function renderLastFuelAutonomyPill() {
  const lastFuel = L.sorted(data).filter(e => e.type === 'fuel' && e.liters > 0).at(-1);
  if (!lastFuel) return '';
  const cons = L.consumption(data) || 5.2;
  const estKm = Math.round((lastFuel.liters / cons) * 100);
  return `
    <div class="autonomy-pill">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span>⛽ ${spText('Dernier plein', 'Last fuel', 'آخر مازوط')} <small class="muted">(${date(lastFuel.date)})</small></span>
        <bdi dir="ltr" style="font-weight:700">${money(lastFuel.cost)} · ${n(lastFuel.liters, 1)} L · <span class="val-green">≈ ${n(estKm)} km</span></bdi>
      </div>
    </div>
  `;
}

// ===========================================================================
// 16. CALCULATEUR INTELLIGENT KM (Interpolation 2-3j) + VILLE vs VOYAGE + HOME
// ===========================================================================
function isVoyageEntry(e) {
  if (!e) return false;
  if (e.context?.mode === 'highway') return true;
  return /voyage|autoroute|safar|سفر|طريق سيار/i.test(e.note || '');
}

function getOdometerAnchors(d) {
  const src = d || data;
  const map = new Map();
  const push = (dt, km, voyage) => {
    if (!dt || !Number.isFinite(km) || km <= 0) return;
    const prev = map.get(dt);
    if (!prev) map.set(dt, { date: dt, minKm: km, maxKm: km, voyage: !!voyage });
    else {
      if (km < prev.minKm) prev.minKm = km;
      if (km > prev.maxKm) prev.maxKm = km;
      if (voyage) prev.voyage = true;
    }
  };
  if (src.vehicle?.baselineDate && src.vehicle?.baselineKm > 0) {
    push(src.vehicle.baselineDate, Number(src.vehicle.baselineKm), false);
  }
  for (const e of (src.entries || [])) {
    if (e.hasKm !== false && Number(e.km) > 0 && e.date) {
      push(e.date, Number(e.km), isVoyageEntry(e));
    }
  }
  const list = [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  // Guard against accidental out-of-order lower readings
  const clean = [];
  for (const a of list) {
    if (clean.length && a.maxKm < clean[clean.length - 1].maxKm) continue;
    clean.push(a);
  }
  return clean;
}

function computeMedianCityDailyKm(d) {
  const anchors = getOdometerAnchors(d);
  if (anchors.length < 2) return { cityDailyKm: 0, overallDailyKm: 0, lastVoyageDate: null, totalDays: 0, totalKm: 0 };
  const allRates = [], cityRates = [];
  let lastVoyageDate = null;
  for (let i = 1; i < anchors.length; i++) {
    const prev = anchors[i - 1], cur = anchors[i];
    const spanDays = Math.max(1, L.days(prev.date, cur.date) - 1);
    const deltaKm = Math.max(0, cur.maxKm - prev.maxKm);
    const rate = deltaKm / spanDays;
    const voyageSeg = rate > 120 || (deltaKm >= 250 && spanDays <= 3) || ((prev.voyage || cur.voyage) && (rate > 70 || deltaKm >= 150));
    if (voyageSeg) lastVoyageDate = cur.date;
    allRates.push(rate);
    if (!voyageSeg && rate > 0) cityRates.push(rate);
  }
  const median = arr => {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };
  const first = anchors[0], last = anchors[anchors.length - 1];
  const totalDays = Math.max(1, L.days(first.date, last.date) - 1);
  const totalKm = Math.max(0, last.maxKm - first.minKm);
  const overallDailyKm = totalKm / totalDays;
  const cityDailyKm = cityRates.length ? median(cityRates) : (median(allRates) || overallDailyKm);
  return { cityDailyKm, overallDailyKm, lastVoyageDate, totalDays, totalKm };
}

function formatPaceEta(remKm) {
  if (!Number.isFinite(remKm) || remKm <= 0) return '';
  const pace = computeMedianCityDailyKm(data);
  const daily = pace.cityDailyKm || pace.overallDailyKm;
  if (!daily || daily < 3) return '';
  const daysLeft = Math.round(remKm / daily);
  if (daysLeft > 1460) return '';
  const etaIso = shiftIsoDays(L.day(), daysLeft);
  const dt = new Date(etaIso + 'T12:00:00Z');
  const loc = window.appLanguage === 'ar' ? 'ar-MA' : window.appLanguage === 'en' ? 'en-US' : 'fr-FR';
  const label = dt.toLocaleDateString(loc, { month: 'short', year: 'numeric' });
  return `≈ ${label}`;
}

function shiftIsoDays(iso, delta) {
  const dt = new Date(iso + 'T12:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function weekBoundsISO(offsetWeeks = 0) {
  const today = L.day();
  const dt = new Date(today + 'T12:00:00Z');
  const dow = (dt.getUTCDay() + 6) % 7; // Monday = 0
  dt.setUTCDate(dt.getUTCDate() - dow + offsetWeeks * 7);
  const start = dt.toISOString().slice(0, 10);
  const end = shiftIsoDays(start, 6);
  return { start, end };
}

function resolveKmAtDate(anchors, targetDate, side, cityDailyKm, today) {
  const first = anchors[0], last = anchors[anchors.length - 1];
  const exact = anchors.find(a => a.date === targetDate);
  if (exact) {
    return { km: side === 'start' ? exact.minKm : exact.maxKm, confirmedKm: side === 'start' ? exact.minKm : exact.maxKm, precision: 'exact', missingDays: 0, anchors: [exact] };
  }
  if (targetDate < first.date) {
    return { km: first.minKm, confirmedKm: first.minKm, precision: 'clamped', missingDays: 0, anchors: [first] };
  }
  if (targetDate > last.date) {
    const capDate = targetDate > today ? today : targetDate;
    const missingDays = Math.max(0, L.days(last.date, capDate) - 1);
    const extra = missingDays > 0 && cityDailyKm > 0 ? missingDays * cityDailyKm : 0;
    return { km: last.maxKm + extra, confirmedKm: last.maxKm, precision: missingDays > 0 ? 'estimated' : 'exact', missingDays, anchors: [last] };
  }
  // Strictly between two real readings: piecewise-linear interpolation
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (a.date < targetDate && targetDate < b.date) {
      const span = Math.max(1, L.days(a.date, b.date) - 1);
      const offset = Math.max(0, L.days(a.date, targetDate) - 1);
      const km = a.maxKm + (b.minKm - a.maxKm) * (offset / span);
      return { km, confirmedKm: km, precision: 'interpolated', missingDays: 0, anchors: [a, b] };
    }
  }
  return { km: last.maxKm, confirmedKm: last.maxKm, precision: 'exact', missingDays: 0, anchors: [last] };
}

function estimateKmRange(d, startDate, endDate) {
  const src = d || data;
  const today = L.day();
  const anchors = getOdometerAnchors(src);
  const effectiveEnd = endDate > today ? today : endDate;
  if (!anchors.length || effectiveEnd < startDate) {
    return { startDate, endDate, effectiveEnd, days: 0, estimatedKm: 0, confirmedKm: 0, dailyAvg: 0, cityPace: 0, precision: 'insufficient', missingDaysAfterLast: 0, anchorsUsed: [], estFuelLiters: 0, estFuelCost: 0 };
  }
  const pace = computeMedianCityDailyKm(src);
  const startInfo = resolveKmAtDate(anchors, startDate, 'start', pace.cityDailyKm, today);
  const endInfo = resolveKmAtDate(anchors, effectiveEnd, 'end', pace.cityDailyKm, today);
  const effectiveStart = startDate < anchors[0].date ? anchors[0].date : startDate;
  const days = Math.max(1, L.days(effectiveStart, effectiveEnd));
  const estimatedKm = Math.max(0, Math.round(endInfo.km - startInfo.km));
  const confirmedKm = Math.max(0, Math.round(endInfo.confirmedKm - startInfo.confirmedKm));
  const dailyAvg = Math.round((estimatedKm / days) * 10) / 10;

  let precision = 'exact';
  if (endInfo.precision === 'estimated' || startInfo.precision === 'estimated') precision = 'estimated';
  else if (startInfo.precision === 'interpolated' || endInfo.precision === 'interpolated' || startInfo.precision === 'clamped') precision = 'interpolated';

  const anchorMap = new Map();
  for (const a of [...startInfo.anchors, ...endInfo.anchors]) anchorMap.set(a.date, a);
  const anchorsUsed = [...anchorMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  const cons = L.consumption(src) || 5.5;
  const lastFuel = (src.entries || []).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const unitPrice = lastFuel ? (lastFuel.cost / lastFuel.liters) : getSmartFuelPrice();
  const estFuelLiters = Math.round((estimatedKm * cons / 100) * 10) / 10;
  const estFuelCost = Math.round(estFuelLiters * unitPrice);

  return {
    startDate, endDate, effectiveEnd, effectiveStart, days,
    estimatedKm, confirmedKm, dailyAvg,
    cityPace: Math.round(pace.cityDailyKm * 10) / 10,
    precision,
    missingDaysAfterLast: endInfo.missingDays || 0,
    lastAnchorDate: anchors[anchors.length - 1].date,
    anchorsUsed,
    estFuelLiters, estFuelCost,
    unitPrice, cons
  };
}

function computeDailyKmBreakdown(d, startDate, endDate) {
  const src = d || data;
  const today = L.day();
  const anchors = getOdometerAnchors(src);
  const effectiveEnd = endDate > today ? today : endDate;
  if (anchors.length < 2 || effectiveEnd < startDate) return [];
  const pace = computeMedianCityDailyKm(src);
  const cons = L.consumption(src) || 5.5;
  const lastFuel = (src.entries || []).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const unitPrice = lastFuel ? (lastFuel.cost / lastFuel.liters) : getSmartFuelPrice();
  const totalDays = Math.min(35, Math.max(1, L.days(startDate, effectiveEnd)));
  const out = [];
  for (let i = 0; i < totalDays; i++) {
    const dayIso = shiftIsoDays(startDate, i);
    const prevIso = shiftIsoDays(dayIso, -1);
    const a = resolveKmAtDate(anchors, prevIso, 'end', pace.cityDailyKm, today);
    const b = resolveKmAtDate(anchors, dayIso, 'end', pace.cityDailyKm, today);
    const km = Math.max(0, Math.round(b.km - a.km));
    const liters = Math.round((km * cons / 100) * 10) / 10;
    const cost = Math.round(liters * unitPrice);
    const mode = b.precision === 'estimated' ? 'estimated' : (a.precision === 'exact' && b.precision === 'exact' ? 'exact' : 'interpolated');
    out.push({ date: dayIso, km, liters, cost, mode });
  }
  return out;
}

function computeCityVsVoyage(d, startDate, endDate) {
  const src = d || data;
  const anchors = getOdometerAnchors(src);
  let cityKm = 0, voyageKm = 0, cityDays = 0, voyageDays = 0;
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (b.date < startDate || a.date > endDate) continue;
    const span = Math.max(1, L.days(a.date, b.date) - 1);
    const delta = Math.max(0, b.maxKm - a.maxKm);
    const rate = delta / span;
    const isV = rate > 120 || (delta >= 250 && span <= 3) || ((a.voyage || b.voyage) && (rate > 70 || delta >= 150));
    if (isV) { voyageKm += delta; voyageDays += span; }
    else { cityKm += delta; cityDays += span; }
  }
  const fuels = (src.entries || []).filter(e => e.type === 'fuel' && e.date >= startDate && e.date <= endDate);
  let voyageFuelCost = 0, cityFuelCost = 0;
  for (const e of fuels) {
    if (isVoyageEntry(e)) voyageFuelCost += e.cost;
    else cityFuelCost += e.cost;
  }
  const pace = computeMedianCityDailyKm(src);
  return {
    cityKm: Math.round(cityKm),
    voyageKm: Math.round(voyageKm),
    cityDays, voyageDays,
    cityFuelCost, voyageFuelCost,
    cityDailyPace: Math.round(pace.cityDailyKm * 10) / 10,
    estCityMonthlyKm: Math.round(pace.cityDailyKm * 30.4)
  };
}

function renderCityVsVoyageCard(startDate, endDate) {
  const cv = computeCityVsVoyage(data, startDate, endDate);
  if (cv.cityKm <= 0 && cv.voyageKm <= 0) return '';
  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:8px">
        <h3 style="margin:0">🏙️ ${spText('Ville / Quotidien vs Voyages', 'City Daily vs Road Trips', 'الاستعمال فالمدينة مقابل السفريات')}</h3>
        ${cv.cityDailyPace > 0 ? `<span class="road-check-badge ok">~${n(cv.cityDailyPace, 0)} km/j ${spText('ville', 'city', 'مدينة')}</span>` : ''}
      </div>
      <div class="grid" style="gap:8px">
        <div class="sub-box">
          <small class="muted">🏙️ ${spText('Quotidien (Ville)', 'Daily City', 'المدينة / الخدمة')}</small>
          <strong style="display:block;font-size:18px;margin:2px 0">${n(cv.cityKm)} km</strong>
          <small class="muted">${cv.estCityMonthlyKm > 0 ? spText(`Rythme normal ≈ ${n(cv.estCityMonthlyKm)} km/mois`, `Normal pace ≈ ${n(cv.estCityMonthlyKm)} km/mo`, `وتيرتك العادية ≈ ${n(cv.estCityMonthlyKm)} كم/شهر`) : money(cv.cityFuelCost)}</small>
        </div>
        <div class="sub-box">
          <small class="muted">🛣️ ${spText('Voyages / Autoroute', 'Road Trips', 'السفريات / لوطوروت')}</small>
          <strong style="display:block;font-size:18px;margin:2px 0">${n(cv.voyageKm)} km</strong>
          <small class="muted">${cv.voyageFuelCost > 0 ? money(cv.voyageFuelCost) + ' ' + spText('carburant tagué', 'tagged fuel', 'مازوط سفر') : spText('Trajets longue distance', 'Long-distance trips', 'مسافات طويلة')}</small>
        </div>
      </div>
    </section>
  `;
}

// Smart Km Calculator Modal + Bilan Card
window.smartKmState = window.smartKmState || { preset: 'thisWeek', start: '', end: '' };

function applySmartKmPreset(preset) {
  const today = L.day();
  let start, end;
  if (preset === 'thisWeek') { ({ start, end } = weekBoundsISO(0)); }
  else if (preset === 'lastWeek') { ({ start, end } = weekBoundsISO(-1)); }
  else if (preset === 'last7') { start = shiftIsoDays(today, -6); end = today; }
  else if (preset === 'thisMonth') { start = today.slice(0, 7) + '-01'; end = today; }
  else if (preset === 'lastMonth') {
    const pm = L.addMonths(today.slice(0, 7) + '-01', -1).slice(0, 7);
    const [y, m] = pm.split('-').map(Number);
    start = pm + '-01';
    end = `${pm}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
  } else {
    start = window.smartKmState.start || shiftIsoDays(today, -6);
    end = window.smartKmState.end || today;
  }
  window.smartKmState = { preset, start, end };
  if ($('dialog')?.open && $('form')?.dataset.mode === 'smartKm') openSmartKmModal();
  else render();
}

function buildSmartKmResultHtml(res) {
  if (res.precision === 'insufficient') {
    return `<p class="muted">${spText('Ajoutez au moins 2 relevés de compteur pour estimer vos kilomètres.', 'Add at least 2 odometer readings to estimate distance.', 'سجّل على الأقل 2 قراءات للعداد باش نحسبو ليك الكيلومتراج.')}</p>`;
  }
  const badge = res.precision === 'exact'
    ? `<span class="road-check-badge ok">🟢 ${spText('Exact', 'Exact', 'مضبوط 100%')}</span>`
    : res.precision === 'interpolated'
      ? `<span class="road-check-badge ok" style="background:rgba(37,99,235,.12);color:#2563eb">🔵 ${spText('Interpolé', 'Interpolated', 'محسوب بذكاء')}</span>`
      : `<span class="road-check-badge warn">🟠 ${spText('Estimé', 'Estimated', 'تقديري')}</span>`;

  const anchorsText = res.anchorsUsed.map(a => `${date(a.date)} (${n(a.maxKm)} km)`).join(' · ');
  let breakdownHtml = '';
  const daily = res.days <= 14 ? computeDailyKmBreakdown(data, res.effectiveStart || res.startDate, res.effectiveEnd) : [];
  if (daily.length > 1) {
    const maxKm = Math.max(1, ...daily.map(x => x.km));
    const loc = window.appLanguage === 'ar' ? 'ar-MA' : window.appLanguage === 'en' ? 'en-US' : 'fr-FR';
    breakdownHtml = `
      <div class="daily-km-bars">
        <small class="muted" style="display:block;margin-bottom:6px">📊 ${spText('Détail jour par jour (réparti automatiquement sur les jours sans relevé)', 'Day-by-day estimate (auto-distributed across missed days)', 'التفصيل يوم بيوم (كيوزّع أوتوماتيكياً على الأيام اللي نسيتي)')}</small>
        ${daily.map(x => {
          const pct = Math.max(4, Math.round((x.km / maxKm) * 100));
          const lbl = new Date(x.date + 'T12:00:00Z').toLocaleDateString(loc, { weekday: 'short', day: '2-digit' });
          const prefix = x.mode === 'exact' ? '' : '≈ ';
          return `
            <div class="daily-km-row">
              <span class="daily-km-lbl">${esc(lbl)}</span>
              <div class="daily-km-track"><i class="daily-km-fill m-${x.mode}" style="width:${pct}%"></i></div>
              <span class="daily-km-val"><b>${prefix}${x.km} km</b> <small class="muted">· ${x.cost} DH</small></span>
            </div>`;
        }).join('')}
      </div>
    `;
  }
  return `
    <div class="sub-box" style="margin-top:10px;padding:12px">
      <div class="row" style="margin-bottom:6px">
        <small class="muted">${date(res.startDate)} → ${date(res.effectiveEnd)} (${res.days} ${spText('j', 'd', 'يوم')})</small>
        ${badge}
      </div>
      <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">
        <strong style="font-size:28px;color:var(--green);letter-spacing:-1px">${res.precision === 'exact' ? '' : '≈ '}${n(res.estimatedKm)} km</strong>
        <small class="muted"><b>${n(res.dailyAvg, 1)} km/${spText('j', 'd', 'يوم')}</b> · ${spText('carburant', 'fuel', 'مازوط')} ≈ <b>${money(res.estFuelCost)}</b> (${n(res.estFuelLiters, 1)} L)</small>
      </div>
      ${res.missingDaysAfterLast > 0 ? `<small class="val-amber" style="display:block;margin-top:6px">⚡ ${spText(`Confirmé jusqu’au ${date(res.lastAnchorDate)} : ${n(res.confirmedKm)} km · +${res.missingDaysAfterLast} j estimés au rythme ville (${n(res.cityPace, 0)} km/j).`, `Confirmed to ${date(res.lastAnchorDate)}: ${n(res.confirmedKm)} km · +${res.missingDaysAfterLast}d estimated at city pace (${n(res.cityPace, 0)} km/d).`, `المؤكد حتى ${date(res.lastAnchorDate)}: ${n(res.confirmedKm)} كم · +${res.missingDaysAfterLast} يوم تقديري حسب وتيرتك فالمدينة (${n(res.cityPace, 0)} كم/يوم).`)}</small>` : ''}
      ${breakdownHtml}
      <small class="muted" style="display:block;margin-top:8px">📍 ${spText('Relevés utilisés', 'Readings used', 'القراءات المعتمدة')} : ${esc(anchorsText)}</small>
    </div>
  `;
}

function renderSmartKmCard() {
  if (!getOdometerAnchors(data).length) return '';
  if (!window.smartKmState.start) {
    const w = weekBoundsISO(0);
    window.smartKmState = { preset: 'thisWeek', start: w.start, end: w.end };
  }
  const st = window.smartKmState;
  const res = estimateKmRange(data, st.start, st.end);
  const presets = [
    ['thisWeek', spText('Cette semaine', 'This week', 'هاد الأسبوع')],
    ['lastWeek', spText('Semaine dernière', 'Last week', 'الأسبوع اللي فات')],
    ['last7', spText('7 derniers jours', 'Last 7 days', 'آخر 7 أيام')],
    ['thisMonth', spText('Ce mois', 'This month', 'هاد الشهر')],
    ['custom', spText('Du… au…', 'Custom', 'من… إلى…')]
  ];
  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:8px">
        <h3 style="margin:0">🎯 ${spText('Calculateur Km Intelligent', 'Smart Mileage Estimator', 'حاسبة الكيلومتراج الذكية')}</h3>
        <button type="button" class="link" style="padding:2px 6px" onclick="openSmartKmModal()">${spText('Plein écran', 'Expand', 'تكبير')}</button>
      </div>
      <div class="smart-chips">
        ${presets.map(([k, lbl]) => `<button type="button" class="smart-chip ${st.preset === k ? 'selected' : ''}" onclick="applySmartKmPreset('${k}')">${lbl}</button>`).join('')}
      </div>
      ${st.preset === 'custom' ? `
        <div class="fields" style="margin-top:8px">
          <div><label for="skmFrom">${spText('Du', 'From', 'من')}</label><input id="skmFrom" type="date" value="${st.start}" max="${L.day()}" onchange="window.smartKmState.start=this.value;render()"></div>
          <div><label for="skmTo">${spText('Au', 'To', 'إلى')}</label><input id="skmTo" type="date" value="${st.end}" max="${L.day()}" onchange="window.smartKmState.end=this.value;render()"></div>
        </div>
      ` : ''}
      ${buildSmartKmResultHtml(res)}
    </section>
  `;
}

function openSmartKmModal() {
  if (!window.smartKmState.start) {
    const w = weekBoundsISO(0);
    window.smartKmState = { preset: 'thisWeek', start: w.start, end: w.end };
  }
  const st = window.smartKmState;
  const res = estimateKmRange(data, st.start, st.end);
  const presets = [
    ['thisWeek', spText('Cette semaine', 'This week', 'هاد الأسبوع')],
    ['lastWeek', spText('Semaine dernière', 'Last week', 'الأسبوع اللي فات')],
    ['last7', spText('7 derniers jours', 'Last 7 days', 'آخر 7 أيام')],
    ['thisMonth', spText('Ce mois', 'This month', 'هاد الشهر')],
    ['lastMonth', spText('Mois dernier', 'Last month', 'الشهر اللي فات')]
  ];
  $('form').dataset.mode = 'smartKm';
  $('formtitle').textContent = spText('Calculateur Km Intelligent', 'Smart Mileage Estimator', 'حاسبة الكيلومتراج الذكية');
  $('form').innerHTML = `
    <p class="muted">${spText('Estime automatiquement vos km sur n’importe quelle période, même si vous notez votre compteur tous les 2 ou 3 jours.', 'Automatically estimates your km over any period, even if you log your odometer every 2–3 days.', 'كتحسب ليك الكيلومترات لأي فترة بغيتي، وخا تسجّل العداد غير كل يومين ولا 3 أيام.')}</p>
    <div class="smart-chips" style="margin:10px 0">
      ${presets.map(([k, lbl]) => `<button type="button" class="smart-chip ${st.preset === k ? 'selected' : ''}" onclick="applySmartKmPreset('${k}')">${lbl}</button>`).join('')}
    </div>
    <div class="fields">
      <div><label for="skmModalFrom">${spText('Du', 'From', 'من')}</label><input id="skmModalFrom" type="date" value="${st.start}" max="${L.day()}" onchange="window.smartKmState={preset:'custom',start:this.value,end:$('skmModalTo').value};openSmartKmModal()"></div>
      <div><label for="skmModalTo">${spText('Au', 'To', 'إلى')}</label><input id="skmModalTo" type="date" value="${st.end}" max="${L.day()}" onchange="window.smartKmState={preset:'custom',start:$('skmModalFrom').value,end:this.value};openSmartKmModal()"></div>
    </div>
    ${buildSmartKmResultHtml(res)}
    <button type="button" class="secondary" style="margin-top:12px" onclick="closeForm()">${spText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  $('form').onsubmit = ev => { ev.preventDefault(); closeForm(); };
  if (!$('dialog').open) $('dialog').showModal();
}

// Home Screen: Quick Odometer Bar (1-second reading)
function renderQuickOdometerBar() {
  const cur = currentKm();
  const commutes = getEffectiveCommutes(data);
  return `
    <div class="quick-odo-bar">
      <div class="row" style="margin-bottom:8px;gap:8px">
        <span style="font-size:12.5px;font-weight:700">🧭 ${spText('Relevé compteur', 'Quick odometer', 'تسجيل العداد')} ${cur > 0 ? '<bdi dir="ltr" class="val-green" style="margin-inline-start:4px">' + n(cur) + ' km</bdi>' : ''}</span>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="link" style="padding:2px 4px;font-size:11.5px" onclick="openSmartRemindersModal()" aria-label="Rappel">🔔</button>
          <button type="button" class="link" style="padding:2px 4px;font-size:11.5px" onclick="openCommutesModal()">⚙️ ${spText('Mes trajets', 'My routes', 'مشاويري')}</button>
        </div>
      </div>
      <div class="quick-odo-row">
        <input id="quickOdoInput" type="number" inputmode="numeric" min="${Math.max(1, cur)}" max="9999999" step="1" placeholder="${cur > 0 ? String(cur + (commutes[0]?.km || 30)) : '65000'}" onkeydown="if(event.key==='Enter'){event.preventDefault();quickSaveOdometer()}">
        <button type="button" class="quick-odo-save" onclick="quickSaveOdometer()" aria-label="OK">✓</button>
        <button type="button" class="quick-odo-cam" onclick="flashCompteur()" aria-label="Photo">${typeof uiIcon === 'function' ? uiIcon('camera') : '📷'}</button>
      </div>
      ${cur > 0 && commutes.length ? `
        <div class="smart-chips" style="margin-top:9px">
          ${commutes.map(c => `<button type="button" class="smart-chip" onclick="quickApplyCommute('${esc(c.id)}',${c.km},'${esc(c.title).replace(/'/g, '')}')">${c.icon || '🚗'} ${esc(c.title)} <bdi dir="ltr" style="font-weight:800;margin-inline-start:3px">+${c.km} km</bdi></button>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function quickSaveOdometer() {
  const input = $('quickOdoInput');
  const val = Math.round(Number(input?.value || 0));
  const cur = currentKm();
  if (!Number.isFinite(val) || val <= 0) {
    toast(spText('Entrez le kilométrage affiché au tableau.', 'Enter the odometer reading.', 'كتب الرقم اللي فالطابلو.'));
    return;
  }
  if (cur > 0 && val < cur) {
    toast(spText(`Le compteur doit être ≥ ${n(cur)} km.`, `Odometer must be ≥ ${n(cur)} km.`, `العداد خاصو يكون أكبر من ${n(cur)} كم.`));
    return;
  }
  const prev = data.entries;
  const entry = { id: crypto.randomUUID(), type: 'reading', date: L.day(), km: val, hasKm: true, cost: 0, note: '', photos: [] };
  data.entries = [...data.entries, entry];
  if (!L.valid(data) || !save()) { data.entries = prev; toast(spText('Enregistrement impossible.', 'Save failed.', 'تعذر الحفظ.')); return; }
  const diff = cur > 0 ? (val - cur) : 0;
  const wk = weekBoundsISO(0);
  const wRes = estimateKmRange(data, wk.start, wk.end);
  render();
  toast(`✅ ${n(val)} km${diff > 0 ? ' (+' + n(diff) + ' km)' : ''} · ${spText('Semaine', 'Week', 'الأسبوع')}: ≈ ${n(wRes.estimatedKm)} km`);
}

// Home Screen: Weekly Pulse Card (clickable -> Smart Km Modal)
function renderWeeklyPulseCard() {
  if (getOdometerAnchors(data).length < 2) return '';
  const wk = weekBoundsISO(0);
  const res = estimateKmRange(data, wk.start, wk.end);
  const wkFuel = (data.entries || []).filter(e => e.type === 'fuel' && e.date >= wk.start && e.date <= wk.end).reduce((s, e) => s + e.cost, 0);
  return `
    <button type="button" class="weekly-pulse-card" onclick="openSmartKmModal()">
      <div style="text-align:start;flex:1;min-width:0">
        <small class="muted">🗓️ ${spText('Cette semaine', 'This week', 'هاد الأسبوع')} (${date(wk.start)} → ${date(res.effectiveEnd)})</small>
        <div style="font-weight:800;font-size:15px;margin-top:2px">
          ${res.precision === 'exact' ? '' : '≈ '}${n(res.estimatedKm)} km
          <span class="muted" style="font-weight:500;font-size:12px">· ${n(res.dailyAvg, 0)} km/j${wkFuel > 0 ? ' · ' + money(wkFuel) + ' ⛽' : ''}</span>
        </div>
      </div>
      <span class="road-check-badge ok" style="flex:none">🎯 ${spText('Calculer', 'Period', 'حساب فترة')}</span>
    </button>
  `;
}

// Home Screen: 1-Tap Centre-Ville Quick Expenses with 5-second Undo
window._lastQuickExpense = window._lastQuickExpense || null;

function quickLogCityExpense(type, amount, label) {
  const prev = data.entries;
  const entry = {
    id: crypto.randomUUID(),
    type,
    date: L.day(),
    km: 0,
    hasKm: false,
    cost: Number(amount),
    note: label,
    photos: []
  };
  data.entries = [...data.entries, entry];
  if (!L.valid(data) || !save()) { data.entries = prev; toast(spText('Enregistrement impossible.', 'Save failed.', 'تعذر الحفظ.')); return; }
  window._lastQuickExpense = { id: entry.id, label, amount, expiresAt: Date.now() + 8000 };
  render();
  toast(`✓ ${label} (${money(amount)}) ${spText('ajouté !', 'logged!', 'تسجّل!')}`);
  setTimeout(() => {
    if (window._lastQuickExpense?.id === entry.id) {
      window._lastQuickExpense = null;
      render();
    }
  }, 8100);
}

function undoLastQuickExpense() {
  const q = window._lastQuickExpense;
  if (!q) return;
  const prev = data.entries;
  data.entries = data.entries.filter(e => e.id !== q.id);
  window._lastQuickExpense = null;
  if (!L.valid(data) || !save()) { data.entries = prev; return; }
  render();
  toast(spText('Annulé.', 'Undone.', 'تم التراجع.'));
}

function renderUndoQuickExpenseBar() {
  const q = window._lastQuickExpense;
  if (!q || Date.now() > q.expiresAt) return '';
  return `
    <div class="undo-quick-bar">
      <span>✓ ${esc(q.label)}${q.isReading ? '' : ' · <b>' + money(q.amount) + '</b>'}</span>
      <button type="button" class="link danger" style="padding:2px 6px" onclick="undoLastQuickExpense()">↩ ${spText('Annuler', 'Undo', 'تراجع')}</button>
    </div>
  `;
}

// Home Screen: Soft Diesel City FAP / EGR Tip (after 21 days of city-only driving)
function renderDieselFapTip() {
  const isDiesel = ((data.vehicle?.fuel || '') + ' ' + (data.vehicle?.name || '')).toLowerCase().includes('diesel') || ((data.vehicle?.fuel || '').toLowerCase().includes('gasoil'));
  if (!isDiesel) return '';
  try {
    const snooze = Number(localStorage.getItem('autocarnet-fap-snooze') || 0);
    if (snooze > Date.now()) return '';
  } catch (e) {}
  const pace = computeMedianCityDailyKm(data);
  if (pace.totalDays < 14) return '';
  const today = L.day();
  const daysSinceVoyage = pace.lastVoyageDate ? (L.days(pace.lastVoyageDate, today) - 1) : pace.totalDays;
  if (daysSinceVoyage < 21) return '';
  return `
    <div class="fap-tip-banner">
      <div style="flex:1">
        <b>💨 ${spText('Conseil Diesel Ville (FAP / EGR)', 'City Diesel Tip (DPF / EGR)', 'نصيحة ديزل المدينة (FAP / EGR)')}</b>
        <small>${spText(`${daysSinceVoyage} jours en ville sans autoroute. Un trajet de 20 min à ~2 500 tr/min aide à garder le FAP et la vanne EGR propres.`, `${daysSinceVoyage} days of city-only driving. A 20-min highway drive keeps your DPF & EGR clean.`, `دازو ${daysSinceVoyage} يوم غير فالمدينة بلا طريق سريعة. 20 دقيقة فلوطوروت كتعاون تنقّي الـ FAP و EGR وتحافظ على الموطور.`)}</small>
      </div>
      <button type="button" class="link" style="padding:4px 6px" onclick="localStorage.setItem('autocarnet-fap-snooze',String(Date.now()+10*86400000));render()" aria-label="OK">✕</button>
    </div>
  `;
}

// ===========================================================================
// 17. MODERN COCKPIT (v3.20): JAUGE RÉSERVOIR RÉELLE + SPARKLINE + ECO-SCORE + TRAJETS
// ===========================================================================
function computeVirtualFuelGauge(d) {
  const src = d || data;
  const cons = L.consumption(src);
  if (!cons || !Number.isFinite(cons) || cons <= 0) return null;
  const fuels = L.sorted(src).filter(e => e.type === 'fuel' && e.hasKm !== false && e.km > 0 && e.liters > 0);
  const fullFills = fuels.filter(e => e.full === true);
  if (!fullFills.length) return null;

  const maxFullLiters = Math.max(...fullFills.map(e => e.liters));
  const tankCap = Math.max(50, Math.min(90, Math.ceil(maxFullLiters)));
  const lastFull = fullFills[fullFills.length - 1];
  const lastFullIdx = fuels.lastIndexOf(lastFull);

  // Chronological physical simulation from the latest real full tank
  let level = tankCap;
  let prevKm = lastFull.km;
  for (let i = lastFullIdx + 1; i < fuels.length; i++) {
    const f = fuels[i];
    const deltaKm = Math.max(0, f.km - prevKm);
    const burned = (deltaKm * cons) / 100;
    level = Math.max(2, level - burned);
    level = Math.min(tankCap, level + f.liters);
    prevKm = f.km;
  }
  const curKm = Math.max(prevKm, currentKm());
  const finalBurn = (Math.max(0, curKm - prevKm) * cons) / 100;
  const litersLeft = Math.max(0, Math.min(tankCap, Math.round((level - finalBurn) * 10) / 10));
  const pct = Math.max(0, Math.min(100, Math.round((litersLeft / tankCap) * 100)));
  const rangeKm = Math.max(0, Math.round((litersLeft / cons) * 100));
  const pace = computeMedianCityDailyKm(src);
  const cityDaysLeft = pace.cityDailyKm >= 5 ? Math.round(rangeKm / pace.cityDailyKm) : null;
  const latestFill = fuels[fuels.length - 1];
  return {
    litersLeft, tankCap, pct, rangeKm, cityDaysLeft,
    cons: Math.round(cons * 100) / 100,
    basedOnDate: latestFill.date,
    basedOnKm: curKm,
    status: pct <= 18 ? 'red' : pct <= 35 ? 'amber' : 'green'
  };
}

function renderVirtualFuelGaugeCard() {
  const g = computeVirtualFuelGauge(data);
  if (!g) return '';
  const r = 40, circ = Math.PI * r;
  const dash = Math.round((g.pct / 100) * circ);
  const strokeColor = g.status === 'red' ? '#ef4444' : g.status === 'amber' ? '#f59e0b' : '#22c55e';
  return `
    <div class="cockpit-gauge-card">
      <div class="gauge-svg-wrap" dir="ltr">
        <svg class="cockpit-gauge-svg" viewBox="0 0 100 58" width="108" height="62" aria-hidden="true">
          <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8.5" stroke-linecap="round"/>
          <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${strokeColor}" stroke-width="8.5" stroke-linecap="round" stroke-dasharray="${dash} ${Math.ceil(circ)}"/>
          <text x="50" y="40" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">${g.pct}%</text>
          <text x="50" y="53" text-anchor="middle" fill="rgba(255,255,255,.78)" font-size="8.2">~${n(g.litersLeft, 1)} / ${g.tankCap} L</text>
        </svg>
      </div>
      <div class="gauge-info">
        <small class="gauge-kicker">⛽ ${spText('RÉSERVOIR ESTIMÉ', 'LIVE FUEL GAUGE', 'المازوط التقريبي فالريزيرفوار')}</small>
        <div class="gauge-range"><bdi dir="ltr">≈ ${n(g.rangeKm)} km</bdi> <span>${spText('restants', 'left', 'باقية')}</span></div>
        <div class="gauge-meta">
          ${g.cityDaysLeft !== null ? `<span class="gauge-tag">🏙️ ≈ ${g.cityDaysLeft} ${spText('j en ville', 'city d', 'يوم فالمدينة')}</span>` : ''}
          <bdi dir="ltr" class="gauge-sub">${n(g.cons, 2)} L/100 · ${n(g.basedOnKm)} km</bdi>
        </div>
      </div>
    </div>
  `;
}

function getEffectiveCommutes(d) {
  const src = d || data;
  if (Array.isArray(src.commutes) && src.commutes.length) return src.commutes;
  const pace = computeMedianCityDailyKm(src);
  if (pace.cityDailyKm >= 5) {
    const km = Math.round(pace.cityDailyKm);
    return [{ id: 'learned-city', title: spText('Journée ville', 'City day', 'نهار فالمدينة'), km, icon: '🏙️', learned: true }];
  }
  return [];
}

function quickApplyCommute(id, kmDelta, title) {
  const cur = currentKm();
  const delta = Math.round(Number(kmDelta));
  if (!cur || !Number.isFinite(delta) || delta <= 0) return;
  const nextKm = cur + delta;
  const prev = data.entries;
  const entry = {
    id: crypto.randomUUID(),
    type: 'reading',
    date: L.day(),
    km: nextKm,
    hasKm: true,
    cost: 0,
    note: spText('Trajet habituel · ', 'Routine trip · ', 'مشوار معتاد · ') + title,
    photos: []
  };
  data.entries = [...data.entries, entry];
  if (!L.valid(data) || !save()) { data.entries = prev; toast(spText('Enregistrement impossible.', 'Save failed.', 'تعذر الحفظ.')); return; }
  window._lastQuickExpense = { id: entry.id, label: `${title} (+${delta} km)`, amount: 0, isReading: true, expiresAt: Date.now() + 8000 };
  render();
  toast(`🧭 ${title} (+${delta} km) → ${n(nextKm)} km`);
  setTimeout(() => {
    if (window._lastQuickExpense?.id === entry.id) { window._lastQuickExpense = null; render(); }
  }, 8100);
}

function openCommutesModal() {
  const list = data.commutes || [];
  const pace = computeMedianCityDailyKm(data);
  const learnedKm = pace.cityDailyKm >= 5 ? Math.round(pace.cityDailyKm) : '';
  $('form').dataset.mode = 'commutes';
  $('formtitle').textContent = spText('Mes trajets habituels (1 clic)', 'My Routine Routes (1 tap)', 'مشاويري المعتادة (بضغطة وحدة)');
  $('form').innerHTML = `
    <p class="muted">${spText('Enregistrez vos distances réelles (ex: Travail A/R, Centre-ville). Un clic met à jour votre compteur même sans regarder le tableau de bord.', 'Save your real everyday distances (Work round-trip, Downtown). One tap updates your odometer.', 'سجّل المسافات الحقيقية ديال مشاويرك اليومية (الخدمة ذهاب وإياب، سونطر فيل…). ضغطة وحدة كتزيدهم فالعداد بلا ما تشوف الطابلو.')}</p>
    ${learnedKm ? `<div class="sub-box" style="margin:8px 0">🧠 ${spText('Votre moyenne ville réelle détectée', 'Your real detected city average', 'معدّلك اليومي الحقيقي فالمدينة')} : <b>${learnedKm} km / ${spText('jour', 'day', 'نهار')}</b></div>` : ''}
    ${list.length ? `<div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${list.map(c => `
      <div class="sub-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><b>${c.icon || '🚗'} ${esc(c.title)}</b><small class="muted" style="display:block">+${c.km} km</small></div>
        <button type="button" class="link danger" onclick="deleteCommute('${esc(c.id)}')">✕</button>
      </div>
    `).join('')}</div>` : ''}
    <div class="card" style="margin-top:12px">
      <h3 style="margin-bottom:8px">＋ ${spText('Ajouter un trajet habituel', 'Add routine route', 'إضافة مشوار معتاد')}</h3>
      <div class="smart-chips" style="margin-bottom:8px">
        <button type="button" class="smart-chip" onclick="$('cmTitle').value='Travail (A/R)';$('cmIcon').value='🏢'${learnedKm ? `;$('cmKm').value='${learnedKm}'` : ''}">🏢 ${spText('Travail A/R', 'Work A/R', 'الخدمة A/R')}</button>
        <button type="button" class="smart-chip" onclick="$('cmTitle').value='Centre-ville';$('cmIcon').value='🏙️'">🏙️ ${spText('Centre-ville', 'Downtown', 'سونطر فيل')}</button>
        <button type="button" class="smart-chip" onclick="$('cmTitle').value='Famille / Sortie';$('cmIcon').value='🏠'">🏠 ${spText('Famille', 'Family', 'العائلة')}</button>
      </div>
      ${field('cmTitle', spText('Nom du trajet', 'Route name', 'اسم المشوار'), 'text', '', 'required maxlength="60" placeholder="Ex. Travail (A/R)"')}
      <div class="fields">
        <div>${field('cmKm', spText('Distance réelle (km)', 'Real distance (km)', 'المسافة الحقيقية (كم)'), 'number', learnedKm, 'required min="1" max="1000" step="1"')}</div>
        <div><label for="cmIcon">${spText('Icône', 'Icon', 'أيقونة')}</label><select id="cmIcon"><option value="🏢">🏢 Travail</option><option value="🏙️">🏙️ Ville</option><option value="🏠">🏠 Maison</option><option value="🛣️">🛣️ Route</option></select></div>
      </div>
      <button type="submit" class="primary">${spText('Enregistrer ce trajet', 'Save route', 'حفظ المشوار')}</button>
    </div>
  `;
  $('form').onsubmit = ev => {
    ev.preventDefault();
    const title = ($('cmTitle')?.value || '').trim();
    const km = Math.round(Number($('cmKm')?.value || 0));
    const icon = $('cmIcon')?.value || '🚗';
    if (!title || !Number.isFinite(km) || km <= 0 || km > 1000) return;
    const prev = data.commutes;
    data.commutes = [...(data.commutes || []), { id: 'cm-' + crypto.randomUUID().slice(0, 8), title, km, icon }];
    if (!L.valid(data) || !save()) { data.commutes = prev; return; }
    toast('✓ ' + title + ' (+' + km + ' km)');
    openCommutesModal();
  };
  if (!$('dialog').open) $('dialog').showModal();
}

function deleteCommute(id) {
  const prev = data.commutes;
  data.commutes = (data.commutes || []).filter(c => c.id !== id);
  if (!L.valid(data) || !save()) { data.commutes = prev; return; }
  openCommutesModal();
}

function computeRealEcoScore(d) {
  const src = d || data;
  const pillars = [];
  const cons = L.consumption(src);
  if (cons && cons > 0) {
    const isEss = ((src.vehicle?.fuel || '').toLowerCase().includes('essence'));
    const ideal = isEss ? 6.2 : 5.2;
    const score = Math.max(35, Math.min(100, Math.round(100 - Math.max(0, cons - ideal) * 14)));
    pillars.push({ label: spText('Consommation', 'Consumption', 'الاستهلاك'), score, detail: `${n(cons, 2)} L/100 km` });
  }
  const anchors = getOdometerAnchors(src);
  if (anchors.length >= 2) {
    const daysAgo = Math.max(0, L.days(anchors[anchors.length - 1].date, L.day()) - 1);
    const score = daysAgo <= 3 ? 100 : daysAgo <= 7 ? 85 : daysAgo <= 14 ? 65 : 45;
    pillars.push({ label: spText('Régularité compteur', 'Odometer tracking', 'انتظام العداد'), score, detail: daysAgo === 0 ? spText('Aujourd’hui', 'Today', 'اليوم') : spText(`Il y a ${daysAgo} j`, `${daysAgo}d ago`, `منذ ${daysAgo} يوم`) });
  }
  if (typeof data !== 'undefined' && src === data) {
    const board = buildMaintenanceCountdownItems().filter(x => ['oil', 'insurance', 'inspection', 'vignette'].includes(x.id) && x.status !== 'missing');
    if (board.length) {
      const okCount = board.filter(x => x.status === 'ok').length;
      const warnCount = board.filter(x => x.status === 'warn').length;
      const score = Math.round(((okCount + warnCount * 0.6) / board.length) * 100);
      pillars.push({ label: spText('Papiers & Entretien', 'Papers & Service', 'الوثائق والصيانة'), score, detail: `${okCount}/${board.length} OK` });
    }
    const st = computeSmartStations();
    if (st && Number.isFinite(st.delta)) {
      const score = st.delta <= 0 ? Math.min(100, Math.round(90 + Math.abs(st.delta) * 15)) : Math.max(50, Math.round(85 - st.delta * 15));
      pillars.push({ label: spText('Prix carburant', 'Fuel price', 'ثمن المازوط'), score, detail: `${st.delta <= 0 ? '' : '+'}${n(st.delta, 2)} DH/L` });
    }
  }
  if (pillars.length < 2) return null;
  const total = Math.round(pillars.reduce((s, p) => s + p.score, 0) / pillars.length);
  return { total, pillars };
}

function buildMiniSparklineSvg(daily) {
  if (!daily || daily.length < 2) return '';
  const w = 300, h = 58, padX = 10, padTop = 8, padBot = 16;
  const max = Math.max(1, ...daily.map(x => x.km));
  const loc = window.appLanguage === 'ar' ? 'ar-MA' : window.appLanguage === 'en' ? 'en-US' : 'fr-FR';
  const pts = daily.map((x, i) => {
    const px = padX + (i / (daily.length - 1)) * (w - padX * 2);
    const py = (h - padBot) - (x.km / max) * (h - padTop - padBot);
    const dayLbl = new Date(x.date + 'T12:00:00Z').toLocaleDateString(loc, { weekday: 'narrow' });
    return { x: Math.round(px * 10) / 10, y: Math.round(py * 10) / 10, km: x.km, lbl: dayLbl };
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  const baseY = h - padBot;
  const area = `${line} L${pts[pts.length - 1].x} ${baseY} L${pts[0].x} ${baseY} Z`;
  const last = pts[pts.length - 1];
  return `
    <div class="cockpit-spark-wrap" dir="ltr">
      <svg viewBox="0 0 ${w} ${h}" class="cockpit-spark-svg" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="acSparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${baseY}" x2="${w - padX}" y2="${baseY}" stroke="currentColor" stroke-opacity="0.12" stroke-width="1"/>
        <line x1="${padX}" y1="${Math.round((padTop + baseY) / 2)}" x2="${w - padX}" y2="${Math.round((padTop + baseY) / 2)}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3" stroke-width="1"/>
        <path d="${area}" fill="url(#acSparkGrad)"/>
        <path d="${line}" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        ${pts.map((p, idx) => idx === pts.length - 1
          ? `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#10b981" stroke="#ffffff" stroke-width="1.5"/>`
          : `<circle cx="${p.x}" cy="${p.y}" r="2.2" fill="#10b981" fill-opacity="0.75"/>`).join('')}
        ${pts.map(p => `<text x="${p.x}" y="${h - 2}" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="8.5">${esc(p.lbl)}</text>`).join('')}
      </svg>
    </div>
  `;
}

function openEcoScoreModal() {
  const eco = computeRealEcoScore(data);
  if (!eco) return;
  $('form').dataset.mode = 'ecoScore';
  $('formtitle').textContent = `🏆 Eco-Score AutoCarnet · ${eco.total}/100`;
  $('form').innerHTML = `
    <p class="muted">${spText('Score calculé uniquement à partir de vos vraies données enregistrées (aucune estimation inventée).', 'Score calculated strictly from your real recorded data (zero invented numbers).', 'نقطة محسوبة 100% من بياناتك الحقيقية المسجّلة فالتطبيق بلا أي تخمين.')}</p>
    <div style="display:flex;flex-direction:column;gap:8px;margin:12px 0">
      ${eco.pillars.map(p => `
        <div class="sub-box">
          <div class="row"><b>${esc(p.label)}</b><bdi dir="ltr" class="val-green" style="font-weight:800">${p.score}/100</bdi></div>
          <div class="progress" style="margin:6px 0 4px"><i class="cap-fill ok" style="width:${p.score}%"></i></div>
          <small class="muted"><bdi dir="ltr">${esc(p.detail)}</bdi></small>
        </div>
      `).join('')}
    </div>
    <button type="button" class="secondary" onclick="closeForm()">${spText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  $('form').onsubmit = ev => { ev.preventDefault(); closeForm(); };
  if (!$('dialog').open) $('dialog').showModal();
}

function renderWeeklyCockpitCard() {
  if (getOdometerAnchors(data).length < 2) return '';
  const wk = weekBoundsISO(0), prevWk = weekBoundsISO(-1);
  const curRes = estimateKmRange(data, wk.start, wk.end);
  const prevRes = estimateKmRange(data, prevWk.start, prevWk.end);
  const last7 = computeDailyKmBreakdown(data, shiftIsoDays(L.day(), -6), L.day());
  const eco = computeRealEcoScore(data);
  const prevDaily = prevRes.days > 0 ? prevRes.dailyAvg : 0;
  const deltaPct = prevDaily > 0 ? Math.round(((curRes.dailyAvg - prevDaily) / prevDaily) * 100) : null;
  const deltaBadge = deltaPct !== null
    ? `<span class="cockpit-delta ${deltaPct <= 5 ? 'ok' : 'warn'}"><bdi dir="ltr">${deltaPct <= 0 ? '▼' : '▲'} ${deltaPct > 0 ? '+' : ''}${deltaPct}%</bdi> ${spText('vs S-1', 'vs last wk', 'عن الأسبوع الفائت')}</span>`
    : '';
  const arrow = window.appLanguage === 'ar' ? '←' : '→';
  return `
    <div class="cockpit-week-card">
      <div class="cockpit-head">
        <button type="button" class="cockpit-title-btn" onclick="openSmartKmModal()">🗓️ ${spText('Cette semaine', 'This week', 'هاد الأسبوع')} <span>${spText('Détail', 'Details', 'التفصيل')} ${arrow}</span></button>
        ${eco ? `<button type="button" class="eco-pill-btn" onclick="openEcoScoreModal()">🏆 <bdi dir="ltr">${eco.total}/100</bdi></button>` : ''}
      </div>
      <div class="cockpit-hero-row" onclick="openSmartKmModal()">
        <bdi dir="ltr" class="cockpit-big-km">${curRes.precision === 'exact' ? '' : '≈ '}${n(curRes.estimatedKm)} km</bdi>
        ${deltaBadge}
      </div>
      <div onclick="openSmartKmModal()">${buildMiniSparklineSvg(last7)}</div>
      <div class="cockpit-stats-2col" onclick="openSmartKmModal()">
        <div class="cockpit-stat-box">
          <small class="muted">${spText('Moyenne & carburant', 'Daily avg & fuel', 'المعدّل والمازوط')}</small>
          <bdi dir="ltr"><b>${n(curRes.dailyAvg, 0)} km/j</b> · ≈ ${money(curRes.estFuelCost)}</bdi>
        </div>
        <div class="cockpit-stat-box">
          <small class="muted">${spText('Semaine dernière', 'Last week', 'الأسبوع اللي فات')}</small>
          <bdi dir="ltr"><b>${prevRes.estimatedKm > 0 ? n(prevRes.estimatedKm) + ' km' : '—'}</b>${prevRes.dailyAvg > 0 ? ' · ' + n(prevRes.dailyAvg, 0) + ' km/j' : ''}</bdi>
        </div>
      </div>
    </div>
  `;
}

// ===========================================================================
// 18. RAPPELS INTELLIGENTS + DIRECT REPLY + COÛT RÉEL D'UN TRAJET (v3.21)
// ===========================================================================
window.syncFromNativeStore = function() {
  try {
    if (!window.Android?.load) return;
    const raw = Android.load();
    if (!raw || raw === 'INVALID') return;
    const parsed = JSON.parse(raw);
    if (parsed && L.valid(parsed) && (parsed.entries?.length !== data.entries?.length || JSON.stringify(parsed.entries?.at(-1)) !== JSON.stringify(data.entries?.at(-1)))) {
      data = parsed;
      render();
    }
  } catch (e) {}
};

function getSmartReminderSettings() {
  const def = { enabled: false, allowed: true, mode: 'smart3', hour: 20, minute: 0, weeklyDigest: true, lowFuelAlert: true };
  try {
    if (window.Android?.getSmartReminderPrefs) {
      return { ...def, ...JSON.parse(Android.getSmartReminderPrefs() || '{}') };
    }
    const raw = localStorage.getItem('autocarnet-smart-reminders');
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch (e) {}
  return def;
}

function openSmartRemindersModal() {
  const st = getSmartReminderSettings();
  const hh = String(st.hour ?? 20).padStart(2, '0');
  const mm = String(st.minute ?? 0).padStart(2, '0');
  const timeVal = `${hh}:${mm}`;
  $('form').dataset.mode = 'smartReminders';
  $('formtitle').textContent = spText('Rappels Intelligents & Direct Reply', 'Smart Reminders & Direct Reply', 'التذكيرات الذكية والرد المباشر');
  $('form').innerHTML = `
    <p class="muted">${spText('Choisissez votre heure préférée. Si vous avez déjà noté votre compteur aujourd’hui, aucun rappel ne vous dérange ! Vous pouvez répondre directement depuis la notification sans ouvrir l’app.', 'Pick your preferred hour. Silent if you already logged today! Reply directly from the notification without opening the app.', 'ختار الساعة اللي كتناسبك (مثلاً ملي كتوصل للدار). إلا كنتي أصلاً سجلتي اليوم ما كيصدّعكش، وتقدر تردّ بالرقم مباشرة من الإشعار بلا ما تحل التطبيق!')}</p>
    <div class="card" style="margin:12px 0">
      <label for="srMode">${spText('Fréquence du rappel compteur', 'Odometer reminder mode', 'وتيرة تذكير العداد')}</label>
      <select id="srMode">
        <option value="daily" ${st.mode === 'daily' ? 'selected' : ''}>⏰ ${spText('Chaque jour à mon heure choisie', 'Every day at my chosen time', 'كل نهار فالساعة اللي نختارها')}</option>
        <option value="smart3" ${st.mode === 'smart3' ? 'selected' : ''}>🧠 ${spText('Intelligent (seulement après 3 j d’oubli)', 'Smart (only after 3 missed days)', 'ذكي (غير إلا نسيت 3 أيام)')}</option>
        <option value="off" ${st.mode === 'off' ? 'selected' : ''}>🔕 ${spText('Désactivé', 'Off', 'مطفي')}</option>
      </select>
      <label for="srTime" style="margin-top:10px">${spText('Heure du rappel quotidien', 'Daily reminder time', 'ساعة التذكير اليومي')}</label>
      <input id="srTime" type="time" value="${timeVal}">
      <div class="smart-chips" style="margin-top:8px">
        ${['19:00', '20:00', '21:00', '22:00'].map(t => `<button type="button" class="smart-chip ${timeVal === t ? 'selected' : ''}" onclick="$('srTime').value='${t}'">🕗 ${t}</button>`).join('')}
      </div>
      <label class="check" style="margin-top:12px"><input id="srDigest" type="checkbox" ${st.weeklyDigest ? 'checked' : ''}> 🗓️ ${spText('Résumé automatique chaque dimanche soir', 'Sunday evening weekly digest', 'ملخّص تلقائي كل أحد فالعشية')}</label>
      <label class="check" style="margin-top:8px"><input id="srLowFuel" type="checkbox" ${st.lowFuelAlert ? 'checked' : ''}> ⛽ ${spText('Alerte réservoir estimé bas (< 20 %)', 'Low virtual fuel tank alert (< 20%)', 'تنبيه ملي الريزيرفوار يهبط تحت 20%')}</label>
    </div>
    <button type="submit" class="primary">✓ ${spText('Enregistrer mes rappels', 'Save reminder settings', 'حفظ إعدادات التذكير')}</button>
    <button type="button" class="secondary" onclick="testDirectReplyNotification()">🔔 ${spText('Tester la notification Direct Reply maintenant', 'Test Direct Reply notification now', 'جرّب إشعار الرد المباشر دابا')}</button>
  `;
  $('form').onsubmit = ev => {
    ev.preventDefault();
    const mode = $('srMode')?.value || 'smart3';
    const [hStr, mStr] = ($('srTime')?.value || '20:00').split(':');
    const hour = Math.max(0, Math.min(23, Number(hStr) || 20));
    const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
    const weeklyDigest = !!$('srDigest')?.checked;
    const lowFuelAlert = !!$('srLowFuel')?.checked;
    const cfg = { enabled: mode !== 'off' || weeklyDigest || lowFuelAlert, mode, hour, minute, weeklyDigest, lowFuelAlert };
    try { localStorage.setItem('autocarnet-smart-reminders', JSON.stringify(cfg)); } catch (e) {}
    if (window.Android?.saveSmartReminderPrefs) {
      Android.saveSmartReminderPrefs(mode, hour, minute, weeklyDigest, lowFuelAlert);
    }
    closeForm();
    toast(`🔔 ${spText(`Rappels enregistrés (${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}).`, `Reminders saved (${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}).`, `تم الحفظ (${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}).`)}`);
  };
  if (!$('dialog').open) $('dialog').showModal();
}

function testDirectReplyNotification() {
  if (window.Android?.testOdometerNotification) {
    Android.testOdometerNotification();
    toast(spText('Notification envoyée ! Regardez votre barre en haut pour tester la réponse directe.', 'Notification sent! Swipe down to try Direct Reply.', 'تصيفط الإشعار! هبّط شريط الإشعارات باش تجرّب الرد المباشر.'));
  } else {
    toast(spText('Disponible sur votre téléphone Android (APK installé).', 'Available on Android device.', 'هاد الميزة كتخدم مباشرة على تلفونك Android.'));
  }
}

function computeRealTripCost(d, km, opts = {}) {
  const src = d || data;
  const dist = Math.max(0, Number(km) || 0);
  const cons = L.consumption(src) || 5.5;
  const lastFuel = (src.entries || []).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const unitPrice = lastFuel ? (lastFuel.cost / lastFuel.liters) : getSmartFuelPrice();
  const liters = Math.round((dist * cons / 100) * 100) / 100;
  const fuelCost = Math.round(liters * unitPrice * 100) / 100;
  const toll = Math.max(0, Number(opts.toll) || 0);
  const prov = computeMonthlyProvision();
  const pace = computeMedianCityDailyKm(src);
  const monthlyKm = pace.cityDailyKm >= 5 ? (pace.cityDailyKm * 30.4) : 1000;
  const fixedPerKm = prov.totalMonthly > 0 && monthlyKm > 0 ? (prov.totalMonthly / monthlyKm) : 0;
  const wearShare = Math.round(dist * fixedPerKm * 100) / 100;
  const directTotal = Math.round((fuelCost + toll) * 100) / 100;
  const fullTotal = Math.round((fuelCost + toll + wearShare) * 100) / 100;
  return {
    dist, cons: Math.round(cons * 100) / 100, unitPrice: Math.round(unitPrice * 100) / 100,
    liters, fuelCost, toll, wearShare, directTotal, fullTotal,
    perKmDirect: dist > 0 ? Math.round((directTotal / dist) * 100) / 100 : 0,
    perKmFull: dist > 0 ? Math.round((fullTotal / dist) * 100) / 100 : 0
  };
}

function openTripCostModal() {
  const pace = computeMedianCityDailyKm(data);
  const defaultDaily = pace.cityDailyKm >= 5 ? Math.round(pace.cityDailyKm) : 30;
  $('form').dataset.mode = 'tripCost';
  $('formtitle').textContent = spText('Coût Réel d’un Trajet / Travail', 'Real Trip & Commute Cost', 'شحال كيتقام عليّ المشوار / الخدمة؟');
  $('form').innerHTML = `
    <p class="muted">${spText('Calculé 100 % avec votre vraie consommation, votre dernier prix carburant et vos frais fixes réels.', 'Calculated 100% from your real fuel rate, pump price and fixed costs.', 'محسوب 100% من استهلاكك الحقيقي، آخر ثمن مازوط، ومصاريفك الثابتة.')}</p>
    <div class="smart-chips" style="margin:8px 0 10px">
      <button type="button" class="smart-chip selected" id="tcModeWork" onclick="tcSwitchMode('work')">🏢 ${spText('Trajet Travail / Mois', 'Monthly Commute', 'طريق الخدمة فالشهر')}</button>
      <button type="button" class="smart-chip" id="tcModeTrip" onclick="tcSwitchMode('trip')">🛣️ ${spText('Voyage / Trajet unique', 'Single Trip', 'سفر / مشوار واحد')}</button>
    </div>
    <div id="tcWorkInputs" class="fields">
      <div>${field('tcDailyKm', spText('Km / jour (A/R)', 'Km / day (round-trip)', 'كم / يوم (ذهاب وإياب)'), 'number', defaultDaily, 'min="1" max="500" step="1" oninput="updateTripCostPreview()"')}</div>
      <div>${field('tcWorkDays', spText('Jours / mois', 'Days / month', 'أيام / شهر'), 'number', 22, 'min="1" max="31" step="1" oninput="updateTripCostPreview()"')}</div>
    </div>
    <div id="tcTripInputs" hidden>
      <div class="fields">
        <div>${field('tcTripKm', spText('Distance aller (km)', 'One-way km', 'المسافة (كم)'), 'number', 120, 'min="1" max="5000" step="1" oninput="updateTripCostPreview()"')}</div>
        <div>${field('tcToll', spText('Péage Jawaz (DH)', 'Highway toll (DH)', 'البيياج (درهم)'), 'number', 0, 'min="0" max="2000" step="1" oninput="updateTripCostPreview()"')}</div>
      </div>
      <label class="check" style="margin-top:6px"><input id="tcRoundTrip" type="checkbox" checked onchange="updateTripCostPreview()"> 🔁 ${spText('Aller-Retour (×2)', 'Round-trip (×2)', 'ذهاب وإياب (×2)')}</label>
    </div>
    <div id="tcResultBox" style="margin-top:12px"></div>
    <button type="button" class="secondary" style="margin-top:10px" onclick="closeForm()">${spText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  window._tcMode = 'work';
  window.tcSwitchMode = m => {
    window._tcMode = m;
    $('tcModeWork')?.classList.toggle('selected', m === 'work');
    $('tcModeTrip')?.classList.toggle('selected', m === 'trip');
    if ($('tcWorkInputs')) $('tcWorkInputs').hidden = m !== 'work';
    if ($('tcTripInputs')) $('tcTripInputs').hidden = m !== 'trip';
    updateTripCostPreview();
  };
  window.updateTripCostPreview = () => {
    const isWork = window._tcMode === 'work';
    const km = isWork
      ? (Number($('tcDailyKm')?.value || 0) * Number($('tcWorkDays')?.value || 22))
      : (Number($('tcTripKm')?.value || 0) * ($('tcRoundTrip')?.checked ? 2 : 1));
    const toll = isWork ? 0 : (Number($('tcToll')?.value || 0) * ($('tcRoundTrip')?.checked ? 2 : 1));
    const r = computeRealTripCost(data, km, { toll });
    const box = $('tcResultBox');
    if (!box) return;
    box.innerHTML = `
      <div class="provision-card" style="margin-top:0">
        <small class="muted">${isWork ? spText('COÛT MENSUEL RÉEL DU TRAJET', 'REAL MONTHLY COMMUTE COST', 'تكلفة طريق الخدمة فالشهر') : spText('COÛT RÉEL DU TRAJET', 'REAL TRIP COST', 'التكلفة الحقيقية للمشوار')} · <bdi dir="ltr"><b>${n(r.dist)} km</b></bdi></small>
        <div class="grid" style="margin-top:8px;gap:8px">
          <div class="sub-box">
            <small class="muted">⛽ ${spText('Carburant + péage', 'Fuel + toll', 'مازوط + بيياج')}</small>
            <strong style="display:block;font-size:20px;color:var(--green)"><bdi dir="ltr">${money(r.directTotal)}</bdi></strong>
            <small class="muted"><bdi dir="ltr">${n(r.liters, 1)} L · ${n(r.cons, 2)} L/100 · ${n(r.unitPrice, 2)} DH/L</bdi></small>
          </div>
          <div class="sub-box">
            <small class="muted">📊 ${spText('Coût total (avec fixes)', 'Full cost (incl. fixed)', 'التكلفة الشاملة (بالتأمين/الصيانة)')}</small>
            <strong style="display:block;font-size:20px"><bdi dir="ltr">${money(r.fullTotal)}</bdi></strong>
            <small class="muted"><bdi dir="ltr">${n(r.perKmFull, 2)} DH/km</bdi>${r.wearShare > 0 ? ` (+${money(r.wearShare)})` : ''}</small>
          </div>
        </div>
        ${!isWork && r.directTotal > 0 ? `<small class="muted" style="display:block;margin-top:8px">👥 ${spText('Covoiturage', 'Carpool split', 'تقسيم المصاريف')} : <bdi dir="ltr">÷2 = <b>${money(r.directTotal / 2)}</b> · ÷3 = <b>${money(r.directTotal / 3)}</b> · ÷4 = <b>${money(r.directTotal / 4)}</b></bdi></small>` : ''}
      </div>
    `;
  };
  updateTripCostPreview();
  $('form').onsubmit = ev => { ev.preventDefault(); closeForm(); };
  if (!$('dialog').open) $('dialog').showModal();
}

// ===========================================================================
// 19. V3.22 PRO SUITE: HEATMAP CALENDRIER + MOIS vs M-1 + SOS + MÉCANICIEN + ACCUEIL
// ===========================================================================
function getHomeLayoutPrefs() {
  const def = { gauge: true, quickOdo: true, weeklyCockpit: true, lastFuel: true, magicBar: true, countdown: true, tips: true };
  try {
    const raw = localStorage.getItem('autocarnet-home-layout');
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch (e) {}
  return def;
}

function openCustomizeHomeModal() {
  const cfg = getHomeLayoutPrefs();
  const rows = [
    ['gauge', '⛽ ' + spText('Jauge Réservoir Virtuelle', 'Virtual Fuel Gauge', 'عدّاد المازوط الحي (Gauge)')],
    ['quickOdo', '🧭 ' + spText('Relevé compteur 1 seconde', '1-sec Odometer Bar', 'خانة تسجيل العداد فثانية')],
    ['weeklyCockpit', '📈 ' + spText('Cockpit Semaine & Sparkline', 'Weekly Cockpit & Sparkline', 'بطاقة الأسبوع والمنحنى + Eco-Score')],
    ['lastFuel', '⛽ ' + spText('Bandeau Dernier plein', 'Last Fuel Pill', 'شريط آخر تعميرة مازوط')],
    ['magicBar', '🎤 ' + spText('Barre vocale & 1-clic (5/10/30 DH)', 'Voice & 1-tap City Bar', 'شريط الصوت وأزرار 5/10/30 DH')],
    ['countdown', '⏳ ' + spText('Tableau Échéances en direct', 'Live Maintenance Countdown', 'العدّاد التنازلي للفيدانج والوثائق')],
    ['tips', '💡 ' + spText('Conseils saisonniers & FAP', 'Seasonal & Diesel FAP Tips', 'نصائح الموسم و FAP ديزل')]
  ];
  $('form').dataset.mode = 'customizeHome';
  $('formtitle').textContent = spText('Personnaliser mon Accueil', 'Customize Home Screen', 'تخصيص الصفحة الرئيسية');
  $('form').innerHTML = `
    <p class="muted">${spText('Activez ou masquez les blocs de votre écran d’accueil pour garder une interface légère selon vos besoins.', 'Toggle Home screen cards on or off to keep your dashboard clean and tailored.', 'فعّل أو خبي البطاقات اللي بغيتي باش تبقى الصفحة الرئيسية خفيفة ومرتّبة على ذوقك.')}</p>
    <div style="display:flex;flex-direction:column;gap:8px;margin:12px 0">
      ${rows.map(([k, lbl]) => `
        <label class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;margin:0">
          <span style="font-size:13px;font-weight:600">${lbl}</span>
          <input type="checkbox" data-hl-key="${k}" ${cfg[k] !== false ? 'checked' : ''} style="width:20px;height:20px;min-height:20px;margin:0;flex:none">
        </label>
      `).join('')}
    </div>
    <button type="submit" class="primary">✓ ${spText('Appliquer', 'Apply', 'تطبيق')}</button>
  `;
  $('form').onsubmit = ev => {
    ev.preventDefault();
    const next = { ...cfg };
    $('form').querySelectorAll('[data-hl-key]').forEach(el => { next[el.dataset.hlKey] = !!el.checked; });
    try { localStorage.setItem('autocarnet-home-layout', JSON.stringify(next)); } catch (e) {}
    closeForm();
    render();
    toast('✓ ' + spText('Accueil personnalisé.', 'Home updated.', 'تم تخصيص الصفحة الرئيسية.'));
  };
  if (!$('dialog').open) $('dialog').showModal();
}

// 19B. Comparaison Ce Mois vs Mois Dernier
function computeMonthVsPrev(d, ym) {
  const src = d || data;
  const targetYm = ym || L.day().slice(0, 7);
  const prevYm = L.addMonths(targetYm + '-01', -1).slice(0, 7);
  const bounds = m => {
    const [y, mo] = m.split('-').map(Number);
    const last = String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0');
    return { start: `${m}-01`, end: `${m}-${last}` };
  };
  const bCur = bounds(targetYm), bPrev = bounds(prevYm);
  const rCur = FinanceLogic.range(src, bCur.start, bCur.end);
  const rPrev = FinanceLogic.range(src, bPrev.start, bPrev.end);
  const kmCur = estimateKmRange(src, bCur.start, bCur.end).estimatedKm;
  const kmPrev = estimateKmRange(src, bPrev.start, bPrev.end).estimatedKm;
  const fuelCur = (rCur.rows.find(r => r.type === 'fuel')?.paid) || 0;
  const fuelPrev = (rPrev.rows.find(r => r.type === 'fuel')?.paid) || 0;
  const pct = (a, b) => b > 0 ? Math.round(((a - b) / b) * 100) : null;
  return {
    curYm: targetYm, prevYm,
    cur: { allocated: rCur.allocated, paid: rCur.paid, fuel: fuelCur, km: kmCur, perKm: kmCur > 0 ? rCur.allocated / kmCur : null },
    prev: { allocated: rPrev.allocated, paid: rPrev.paid, fuel: fuelPrev, km: kmPrev, perKm: kmPrev > 0 ? rPrev.allocated / kmPrev : null },
    deltaAllocPct: pct(rCur.allocated, rPrev.allocated),
    deltaFuelPct: pct(fuelCur, fuelPrev),
    deltaKmPct: pct(kmCur, kmPrev)
  };
}

function renderMonthVsPrevCard(ym) {
  const cmp = computeMonthVsPrev(data, ym);
  if (cmp.cur.allocated <= 0 && cmp.prev.allocated <= 0) return '';
  const pill = (p, invertGood = true) => {
    if (p === null) return '';
    const good = invertGood ? p <= 0 : p >= 0;
    return `<span class="cockpit-delta ${good ? 'ok' : 'warn'}" style="padding:2px 7px;font-size:10.5px"><bdi dir="ltr">${p <= 0 ? '▼' : '▲'} ${p > 0 ? '+' : ''}${p}%</bdi></span>`;
  };
  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:10px;gap:8px">
        <h3 style="margin:0">📊 ${spText('Mois vs Mois précédent', 'This Month vs Last Month', 'مقارنة هاد الشهر بالشهر اللي فات')}</h3>
        <small class="muted"><bdi dir="ltr">${cmp.curYm} vs ${cmp.prevYm}</bdi></small>
      </div>
      <div class="cmp-grid">
        <div class="cockpit-stat-box">
          <div class="row" style="gap:4px"><small class="muted">${spText('Coût réel', 'Real cost', 'التكلفة الحقيقية')}</small>${pill(cmp.deltaAllocPct, true)}</div>
          <bdi dir="ltr" style="font-size:15px;font-weight:800">${money(cmp.cur.allocated)}</bdi>
          <small class="muted">${spText('Avant', 'Prev', 'قبل')}: <bdi dir="ltr">${money(cmp.prev.allocated)}</bdi></small>
        </div>
        <div class="cockpit-stat-box">
          <div class="row" style="gap:4px"><small class="muted">⛽ ${spText('Carburant', 'Fuel', 'المازوط')}</small>${pill(cmp.deltaFuelPct, true)}</div>
          <bdi dir="ltr" style="font-size:15px;font-weight:800">${money(cmp.cur.fuel)}</bdi>
          <small class="muted">${spText('Avant', 'Prev', 'قبل')}: <bdi dir="ltr">${money(cmp.prev.fuel)}</bdi></small>
        </div>
        <div class="cockpit-stat-box">
          <div class="row" style="gap:4px"><small class="muted">🛣️ ${spText('Distance', 'Distance', 'المسافة')}</small>${pill(cmp.deltaKmPct, false)}</div>
          <bdi dir="ltr" style="font-size:15px;font-weight:800">${n(cmp.cur.km)} km</bdi>
          <small class="muted">${spText('Avant', 'Prev', 'قبل')}: <bdi dir="ltr">${n(cmp.prev.km)} km</bdi></small>
        </div>
        <div class="cockpit-stat-box">
          <small class="muted">⚡ ${spText('Coût / km', 'Cost / km', 'درهم / كم')}</small>
          <bdi dir="ltr" style="font-size:15px;font-weight:800">${cmp.cur.perKm !== null ? n(cmp.cur.perKm, 2) + ' DH/km' : '—'}</bdi>
          <small class="muted">${spText('Avant', 'Prev', 'قبل')}: <bdi dir="ltr">${cmp.prev.perKm !== null ? n(cmp.prev.perKm, 2) + ' DH/km' : '—'}</bdi></small>
        </div>
      </div>
    </section>
  `;
}

// 19C. Calendrier Visuel Heatmap (1 -> 31)
window.heatmapState = window.heatmapState || { ym: '', selectedDay: '' };

function shiftHeatmapMonth(delta) {
  const cur = window.heatmapState.ym || L.day().slice(0, 7);
  window.heatmapState = { ym: L.addMonths(cur + '-01', delta).slice(0, 7), selectedDay: '' };
  render();
}

function selectHeatmapDay(iso) {
  window.heatmapState.selectedDay = window.heatmapState.selectedDay === iso ? '' : iso;
  render();
}

function renderMonthlyHeatmapCard(defaultYm) {
  const today = L.day();
  if (!window.heatmapState.ym) window.heatmapState.ym = defaultYm || today.slice(0, 7);
  const ym = window.heatmapState.ym;
  const [y, m] = ym.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Mon=0
  const startIso = `${ym}-01`, endIso = `${ym}-${String(daysInMonth).padStart(2, '0')}`;
  const dailyMap = new Map();
  for (const x of computeDailyKmBreakdown(data, startIso, endIso > today ? today : endIso)) {
    dailyMap.set(x.date, x);
  }
  const byDayEntries = new Map();
  for (const e of (data.entries || [])) {
    if (!e.date || !e.date.startsWith(ym)) continue;
    if (!byDayEntries.has(e.date)) byDayEntries.set(e.date, []);
    byDayEntries.get(e.date).push(e);
  }
  const loc = window.appLanguage === 'ar' ? 'ar-MA' : window.appLanguage === 'en' ? 'en-US' : 'fr-FR';
  const monthLabel = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
  const dayNames = window.appLanguage === 'ar' ? ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'] : window.appLanguage === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push('<div class="hm-cell hm-empty"></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${ym}-${String(d).padStart(2, '0')}`;
    const info = dailyMap.get(iso);
    const list = byDayEntries.get(iso) || [];
    const hasFuel = list.some(e => e.type === 'fuel');
    const hasSpend = list.some(e => e.type !== 'fuel' && e.cost > 0);
    const km = info?.km || 0;
    const lvl = iso > today ? 'future' : km >= 110 ? 'voyage' : km >= 45 ? 'high' : km > 0 ? 'city' : 'none';
    const sel = window.heatmapState.selectedDay === iso ? ' selected' : '';
    cells.push(`
      <button type="button" class="hm-cell hm-${lvl}${sel}" onclick="selectHeatmapDay('${iso}')" ${iso > today ? 'disabled' : ''}>
        <span class="hm-num">${d}</span>
        ${(hasFuel || hasSpend) ? `<span class="hm-dots">${hasFuel ? '<i class="hm-d-fuel"></i>' : ''}${hasSpend ? '<i class="hm-d-exp"></i>' : ''}</span>` : ''}
      </button>
    `);
  }

  let detailHtml = '';
  const selIso = window.heatmapState.selectedDay;
  if (selIso && selIso.startsWith(ym)) {
    const dInfo = dailyMap.get(selIso);
    const dList = byDayEntries.get(selIso) || [];
    detailHtml = `
      <div class="sub-box" style="margin-top:10px;padding:10px 12px">
        <div class="row" style="margin-bottom:4px">
          <b>📅 ${date(selIso)}</b>
          ${dInfo ? `<bdi dir="ltr" class="val-green" style="font-weight:800">${dInfo.mode === 'exact' ? '' : '≈ '}${dInfo.km} km · ${dInfo.cost} DH</bdi>` : '<small class="muted">—</small>'}
        </div>
        ${dList.length ? dList.map(e => `
          <div class="row" style="font-size:12px;margin-top:4px;gap:6px">
            <span>${esc(labels[e.type] || e.type)}${e.note ? ' · ' + esc(e.note) : ''}</span>
            <bdi dir="ltr"><b>${e.cost > 0 ? money(e.cost) : (e.hasKm !== false && e.km > 0 ? n(e.km) + ' km' : '—')}</b></bdi>
          </div>
        `).join('') : `<small class="muted">${spText('Aucune opération saisie ce jour (distance estimée entre relevés).', 'No entry logged on this day (distance interpolated).', 'ما تسجّلات حتى عملية فهاد النهار (المسافة محسوبة بين القراءات).')}</small>`}
      </div>
    `;
  }

  return `
    <section class="card" style="margin-top:14px">
      <div class="row" style="margin-bottom:8px;gap:6px">
        <h3 style="margin:0">📅 ${spText('Calendrier Conduite & Dépenses', 'Driving & Spending Heatmap', 'روزنامة القيادة والمصاريف')}</h3>
        <div style="display:flex;align-items:center;gap:4px">
          <button type="button" class="link" style="padding:2px 8px" onclick="shiftHeatmapMonth(-1)">‹</button>
          <small style="font-weight:700;text-transform:capitalize">${esc(monthLabel)}</small>
          <button type="button" class="link" style="padding:2px 8px" onclick="shiftHeatmapMonth(1)">›</button>
        </div>
      </div>
      <div class="hm-weekdays">${dayNames.map(dn => `<span>${dn}</span>`).join('')}</div>
      <div class="hm-grid">${cells.join('')}</div>
      <div class="hm-legend">
        <span><i class="hm-sw hm-city"></i> ${spText('Ville', 'City', 'مدينة')}</span>
        <span><i class="hm-sw hm-voyage"></i> ${spText('Voyage', 'Trip', 'سفر')}</span>
        <span><i class="hm-d-fuel"></i> ${spText('Carburant', 'Fuel', 'مازوط')}</span>
        <span><i class="hm-d-exp"></i> ${spText('Dépense', 'Expense', 'مصروف')}</span>
      </div>
      ${detailHtml}
    </section>
  `;
}

// 19D. Carte Urgence Route (SOS Panne / Accident + GPS WhatsApp)
function dialNumberSafe(num) {
  const clean = String(num || '').replace(/[^+0-9]/g, '');
  if (!clean) return;
  if (window.Android?.dial) Android.dial(clean);
  else window.location.href = 'tel:' + clean;
}

function shareSosLocationWhatsApp() {
  const veh = `${data.vehicle?.name || 'Ma voiture'}${data.vehicle?.plate ? ' (' + data.vehicle.plate + ')' : ''}`;
  const sendWithCoords = (lat, lng) => {
    const mapUrl = (lat && lng) ? `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}` : '';
    const msg = mapUrl
      ? `🚨 *SOS Panne / Assistance AutoCarnet*\n🚗 ${veh}\n📍 Ma position GPS exacte :\n${mapUrl}`
      : `🚨 *SOS Panne / Assistance AutoCarnet*\n🚗 ${veh}\n⚠️ Besoin d’aide sur la route (position GPS indisponible).`;
    if (window.Android?.shareText) Android.shareText(msg, 'SOS AutoCarnet');
    else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(msg), '_blank');
  };
  if (navigator.geolocation) {
    toast(spText('Recherche de votre position GPS…', 'Finding GPS location…', 'جاري تحديد موقعك GPS…'));
    navigator.geolocation.getCurrentPosition(
      pos => sendWithCoords(pos.coords.latitude, pos.coords.longitude),
      () => sendWithCoords(null, null),
      { enableHighAccuracy: true, timeout: 6000 }
    );
  } else {
    sendWithCoords(null, null);
  }
}

function openSosRouteModal() {
  let savedAssist = '';
  try { savedAssist = localStorage.getItem('autocarnet-sos-assist') || data.assistance?.phone || ''; } catch (e) {}
  $('form').dataset.mode = 'sosRoute';
  $('formtitle').textContent = '🚨 ' + spText('Urgence Route (SOS Panne / Accident)', 'Roadside SOS Emergency', 'طوارئ الطريق (بانة / حادثة)');
  $('form').innerHTML = `
    <button type="button" class="primary btn-whatsapp" style="margin-top:0" onclick="shareSosLocationWhatsApp()">📍 ${spText('Envoyer ma position GPS sur WhatsApp', 'Share exact GPS on WhatsApp', 'صيفط موقعي GPS فواتساب دابا')}</button>
    <div class="sos-grid" style="margin-top:12px">
      <button type="button" class="sos-call-btn" onclick="dialNumberSafe('19')"><span>👮 ${spText('Police', 'Police', 'الشرطة')}</span><b dir="ltr">19</b></button>
      <button type="button" class="sos-call-btn" onclick="dialNumberSafe('177')"><span>🛡️ ${spText('Gendarmerie', 'Gendarmerie', 'الدرك الملكي')}</span><b dir="ltr">177</b></button>
      <button type="button" class="sos-call-btn" onclick="dialNumberSafe('15')"><span>🚑 ${spText('Pompiers / SAMU', 'Ambulance', 'الوقاية المدنية')}</span><b dir="ltr">15</b></button>
      <button type="button" class="sos-call-btn" onclick="dialNumberSafe('5050')"><span>🛣️ ${spText('Autoroutes ADM', 'ADM Highway', 'طرق السيارة')}</span><b dir="ltr">5050</b></button>
    </div>
    <div class="card" style="margin-top:12px">
      <label for="sosAssistPhone">🚚 ${spText('Numéro Assistance / Dépannage (Assurance)', 'Insurance Towing / Assistance Phone', 'رقم التأمين / الديپاناج ديالك')}</label>
      <div class="quick-odo-row">
        <input id="sosAssistPhone" type="tel" value="${esc(savedAssist)}" placeholder="Ex. 0522XXXXXX" onchange="try{localStorage.setItem('autocarnet-sos-assist',this.value.trim())}catch(e){}">
        <button type="button" class="primary" style="width:auto;margin-top:0;padding:8px 14px;min-height:40px" onclick="const v=$('sosAssistPhone').value.trim();try{localStorage.setItem('autocarnet-sos-assist',v)}catch(e){};if(v)dialNumberSafe(v);else toast('${spText('Entrez le numéro d’assistance.', 'Enter assistance number.', 'كتب رقم الديپاناج.')}')">📞</button>
      </div>
    </div>
    <div class="quick" style="grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <button type="button" class="secondary" style="margin-top:0" onclick="closeForm();navigate('accidentReport')">🚨 ${spText('Constat', 'Accident', 'معاينة الحادثة')}</button>
      <button type="button" class="secondary" style="margin-top:0" onclick="closeForm();navigate('dashLights')">⚠️ ${spText('Voyants', 'Warning lights', 'أضواء الطابلو')}</button>
    </div>
    <button type="button" class="link" style="display:block;margin:10px auto 0" onclick="closeForm()">${spText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  $('form').onsubmit = ev => { ev.preventDefault(); closeForm(); };
  if (!$('dialog').open) $('dialog').showModal();
}

// 19E. Fiche Mécanicien Intelligente (préparer le prochain passage garage)
function buildSmartMechanicSummary() {
  const km = currentKm();
  const board = buildMaintenanceCountdownItems();
  const watchItems = board.filter(x => ['oil', 'part-fuelfilter', 'part-brakes'].includes(x.id) || x.id.startsWith('tires') || x.status === 'due' || x.status === 'warn');
  const recentServices = L.sorted(data).filter(e => ['oil', 'tires', 'repair', 'brakes', 'fuelfilter', 'battery', 'distribution'].includes(e.type) && e.cost > 0).slice(-4).reverse();
  const specOil = data.vehicleSpecs?.oil || (data.historicalRecords || []).map(h => h.text || '').join(' ').match(/\b\d+W\d+\b/i)?.[0] || '5W30';
  return { km, watchItems, recentServices, specOil };
}

function shareSmartMechanicWhatsApp() {
  const s = buildSmartMechanicSummary();
  const lines = [
    `🔧 *Fiche Entretien AutoCarnet*`,
    `🚗 *Véhicule* : ${data.vehicle?.name || 'Ma voiture'} (${data.vehicle?.plate || '—'})`,
    `🧭 *Compteur actuel* : ${n(s.km)} km · Huile : ${s.specOil}`,
    '',
    `📋 *Points à vérifier / faire au garage* :`,
    ...s.watchItems.map(it => `• ${it.status === 'due' ? '🔴' : it.status === 'warn' ? '🟠' : '🟢'} ${it.title} — ${it.mainRight} (${it.sub})`)
  ];
  const txt = lines.join('\n');
  if (window.Android?.shareText) Android.shareText(txt, 'Fiche Mécanicien AutoCarnet');
  else window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(txt), '_blank');
}

function openSmartMechanicModal() {
  const s = buildSmartMechanicSummary();
  $('form').dataset.mode = 'smartMechanic';
  $('formtitle').textContent = '🔧 ' + spText('Fiche Mécanicien Intelligente', 'Smart Mechanic Visit Sheet', 'ورقة الميكانيسيان الذكية');
  $('form').innerHTML = `
    <div class="sub-box" style="margin-bottom:10px">
      <b>🚗 ${esc(data.vehicle?.name || 'Ma voiture')}</b> <small class="muted">${esc(data.vehicle?.plate || '')}</small>
      <div style="margin-top:4px;font-size:12.5px">🧭 <bdi dir="ltr"><b>${n(s.km)} km</b></bdi> · 🛢️ ${spText('Huile', 'Oil', 'الزيت')}: <bdi dir="ltr"><b>${esc(s.specOil)}</b></bdi></div>
    </div>
    <h3 style="margin:8px 0 6px">📋 ${spText('À vérifier lors du prochain passage', 'Checklist for next garage visit', 'شنو تراقب فالزيارة الجاية للكاراج')}</h3>
    <div style="display:flex;flex-direction:column;gap:8px">
      ${s.watchItems.map(it => `
        <div class="countdown-item st-${it.status}">
          <div class="row" style="gap:6px">
            <b style="font-size:13px">${esc(it.title)}</b>
            <span class="road-check-badge ${it.status}">${esc(it.mainRight)}</span>
          </div>
          <small class="muted" style="display:block;margin-top:3px">${esc(it.sub)}</small>
        </div>
      `).join('')}
    </div>
    ${s.recentServices.length ? `
      <h3 style="margin:12px 0 6px">💰 ${spText('Derniers prix payés (repères)', 'Recent service prices paid', 'آخر أثمنة خلّصتيهم (مرجع ليك)')}</h3>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${s.recentServices.map(e => `<div class="sub-box row" style="font-size:12px"><span>${date(e.date)} · ${esc(labels[e.type] || e.type)}${e.note ? ' (' + esc(e.note) + ')' : ''}</span><bdi dir="ltr"><b>${money(e.cost)}</b></bdi></div>`).join('')}
      </div>
    ` : ''}
    <button type="button" class="primary btn-whatsapp" style="margin-top:12px" onclick="shareSmartMechanicWhatsApp()">💬 ${spText('Envoyer au mécanicien (WhatsApp)', 'Share with mechanic (WhatsApp)', 'صيفطها للميكانيسيان فواتساب')}</button>
    <button type="button" class="secondary" onclick="closeForm()">${spText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  $('form').onsubmit = ev => { ev.preventDefault(); closeForm(); };
  if (!$('dialog').open) $('dialog').showModal();
}
