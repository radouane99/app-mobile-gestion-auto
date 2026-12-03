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

function installSmartFormEnhancements(e, id) {
  const form = $('form');
  if (!form || !$('type')) return;
  const type = e.type || $('type').value;

  // A. Smart Fuel Box (Station chips + Quick DH amounts + Auto-Liters from Unit Price)
  const fuelBox = $('fuelfields');
  if (fuelBox && !$('smartFuelPanel')) {
    const detectedSt = SMART_STATIONS.find(s => (e.note || '').toLowerCase().includes(s.toLowerCase())) || '';
    const initialPrice = (e.cost > 0 && e.liters > 0) ? Math.round((e.cost / e.liters) * 100) / 100 : getSmartFuelPrice(detectedSt);
    const panel = document.createElement('div');
    panel.id = 'smartFuelPanel';
    panel.className = 'smart-fuel-panel';
    panel.innerHTML = `
      <div class="smart-chip-group">
        <small class="muted">${spText('Montant rapide', 'Quick amount', 'مبلغ سريع')}</small>
        <div class="smart-chips">
          ${[100, 150, 200, 300, 500].map(v => `<button type="button" class="smart-chip" data-quick-cost="${v}">${v} DH</button>`).join('')}
        </div>
      </div>
      <div class="smart-chip-group" style="margin-top:8px">
        <small class="muted">${spText('Station (mémorise le prix/L)', 'Station (remembers price/L)', 'المحطة (تحفظ ثمن اللتر)')}</small>
        <div class="smart-chips">
          ${SMART_STATIONS.map(st => `<button type="button" class="smart-chip ${detectedSt === st ? 'selected' : ''}" data-station="${esc(st)}">${esc(st)}</button>`).join('')}
        </div>
      </div>
      <div class="smart-price-row">
        <label for="smartUnitPrice">⚡ ${spText('Prix station (DH / L) · calcul litres auto', 'Station price (DH / L) · auto liters', 'ثمن اللتر فالمحطة · حساب اللترات تلقائياً')}</label>
        <input id="smartUnitPrice" type="number" min="1" max="50" step="0.01" value="${initialPrice}" inputmode="decimal">
        <small id="smartFuelHint" class="val-green" style="display:block;margin-top:4px;font-size:11px"></small>
      </div>
    `;
    fuelBox.prepend(panel);

    let activeStation = detectedSt;
    let manualLitersLock = !!(id && e.liters > 0);
    const costEl = $('cost'), litersEl = $('liters'), priceEl = $('smartUnitPrice'), hintEl = $('smartFuelHint');

    function syncLitersFromCost() {
      if ($('type')?.value !== 'fuel') return;
      const c = Number(costEl?.value), p = Number(priceEl?.value);
      if (c > 0 && p > 0) {
        const calc = computeSmartLiters(c, p);
        if (calc !== null && !manualLitersLock) {
          litersEl.value = calc;
          if ($('unitprice')) $('unitprice').textContent = spText('Prix station : ', 'Station price: ', 'ثمن اللتر: ') + money(p) + ' / L';
          if (hintEl) hintEl.textContent = '⚡ ' + spText(`Automatique : ${c} DH ÷ ${n(p, 2)} DH/L = ${calc} L`, `Auto: ${c} DH ÷ ${n(p, 2)} DH/L = ${calc} L`, `تلقائياً: ${c} درهم ÷ ${n(p, 2)} = ${calc} لتر`);
        }
      } else if (hintEl) {
        hintEl.textContent = spText('Tapez juste le montant en DH : les litres se calculent seuls.', 'Just type the amount in DH: liters fill automatically.', 'كتب غير الثمن بالدرهم: اللترات كيتحسبو بوحدهم.');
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
          if (hintEl) hintEl.textContent = spText('Litres saisis manuellement · prix/L mis à jour.', 'Manual liters · price/L updated.', 'لترات يدوية · تم تحديث ثمن اللتر.');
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

    syncLitersFromCost();
  }

  // B. Smart Odometer Helper (shows current km + quick delta chips + OCR shortcut)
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
  }

  // C. Smart Document Auto-Dates (Assurance / Vignette / Visite Technique)
  if (!id && ['insurance', 'vignette', 'inspection'].includes(type)) {
    applySmartDocDates(type);
  }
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
  'drivingTags', 'drivingReminder', 'fuelPrices'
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
