// AutoCarnet · Outils Pratiques Maroc (Amendes NARSA, Pression Pneus, Alerte Vignette & Mutation Carte Grise)
'use strict';

const moroccoFines = [
  // 1ère Classe (700 DH)
  { id: 'vit_30_50', cls: 1, title: 'Excès de vitesse entre 30 et 50 km/h', titleAr: 'تجاوز السرعة بـ 30 إلى أقل من 50 كلم/س', base: 700, d24: 400, d15: 500, points: 4, cat: 'speed' },
  { id: 'feu_rouge', cls: 1, title: 'Non-respect de l’arrêt au feu rouge ou Stop', titleAr: 'عدم احترام الوقوف الإجباري عند الضوء الأحمر أو علامة قف', base: 700, d24: 400, d15: 500, points: 4, cat: 'priority' },
  { id: 'ligne_continue', cls: 1, title: 'Franchissement de la ligne continue', titleAr: 'عبور الخط المتصل', base: 700, d24: 400, d15: 500, points: 4, cat: 'maneuver' },
  { id: 'sens_interdit', cls: 1, title: 'Circulation en sens interdit', titleAr: 'السير في الاتجاه الممنوع', base: 700, d24: 400, d15: 500, points: 4, cat: 'maneuver' },
  { id: 'depassement_dangereux', cls: 1, title: 'Dépassement défectueux ou dangereux', titleAr: 'التجاوز المعيب أو الخطير', base: 700, d24: 400, d15: 500, points: 4, cat: 'maneuver' },
  { id: 'arret_urgence', cls: 1, title: 'Arrêt ou circulation sur bande d’arrêt d’urgence', titleAr: 'السير أو التوقف على شريط التوقف العاجل بالطريق السيار', base: 700, d24: 400, d15: 500, points: 0, cat: 'highway' },

  // 2ème Classe (500 DH)
  { id: 'vit_20_30', cls: 2, title: 'Excès de vitesse entre 20 et 30 km/h', titleAr: 'تجاوز السرعة بـ 20 إلى أقل من 30 كلم/س', base: 500, d24: 300, d15: 350, points: 2, cat: 'speed' },
  { id: 'telephone', cls: 2, title: 'Usage du téléphone tenu en main au volant', titleAr: 'استعمال الهاتف باليد أثناء السياقة', base: 500, d24: 300, d15: 350, points: 1, cat: 'safety' },
  { id: 'priorite_droite', cls: 2, title: 'Non-respect de la priorité à droite', titleAr: 'عدم احترام حق الأسبقية لليمين', base: 500, d24: 300, d15: 350, points: 2, cat: 'priority' },
  { id: 'pneus_lisses', cls: 2, title: 'Pneumatiques détériorés ou lisses', titleAr: 'إطارات ملساء أو غير مطابقة للمواصفات', base: 500, d24: 300, d15: 350, points: 0, cat: 'vehicle' },
  { id: 'surcharge_passagers', cls: 2, title: 'Dépassement du nombre de personnes autorisé', titleAr: 'تجاوز عدد الركاب المسموح به في بطاقة السيارة', base: 500, d24: 300, d15: 350, points: 0, cat: 'safety' },

  // 3ème Classe (300 DH)
  { id: 'vit_inf_20', cls: 3, title: 'Excès de vitesse de moins de 20 km/h', titleAr: 'تجاوز السرعة بأقل من 20 كلم/س', base: 300, d24: 150, d15: 200, points: 0, cat: 'speed' },
  { id: 'ceinture', cls: 3, title: 'Non-port de la ceinture de sécurité', titleAr: 'عدم وضع حزام السلامة', base: 300, d24: 150, d15: 200, points: 1, cat: 'safety' },
  { id: 'stationnement_interdit', cls: 3, title: 'Stationnement non réglementaire ou interdit', titleAr: 'الوقوف والتوقف غير القانوني أو الممنوع', base: 300, d24: 150, d15: 200, points: 0, cat: 'parking' },
  { id: 'feux_defaillants', cls: 3, title: 'Défaut ou panne d’éclairage ou de feux', titleAr: 'نقص أو عطل في أضواء السيارة', base: 300, d24: 150, d15: 200, points: 0, cat: 'vehicle' }
];

let fineFilter = 'all';

function mfText(fr, en, ar) {
  return appLanguage === 'ar' ? ar : appLanguage === 'en' ? en : fr;
}

// ---------------------------------------------------------------------------
// 1. Barème des Amendes & Points NARSA (100% Hors-ligne)
// ---------------------------------------------------------------------------
function renderTrafficFines() {
  if (page !== 'trafficFines') return;
  $('add').style.display = 'none';

  const list = moroccoFines.filter(f => {
    if (fineFilter === 'all') return true;
    if (fineFilter === 'speed') return f.cat === 'speed';
    if (fineFilter === 'points') return f.points > 0;
    if (fineFilter === 'cls1') return f.cls === 1;
    if (fineFilter === 'cls2') return f.cls === 2;
    if (fineFilter === 'cls3') return f.cls === 3;
    return true;
  });

  $('main').innerHTML = `
    <div class="fines-hero">
      <h2>⚖️ ${mfText('Code de la Route · دليل الغرامات والنقاط', 'Morocco Traffic Fines & Points', 'دليل مخالفات السير والنقاط بالمغرب')}</h2>
      <p>${mfText('Barème officiel NARSA des infractions au Maroc. Payez sous 24h ou 15 jours pour bénéficier d’une remise jusqu’à 50% !', 'Official Moroccan fines & point system. Pay within 24h or 15 days to save up to 50%!', 'الجدول الرسمي لغرامات السير بالمغرب. استفد من تخفيض حتى لـ 50% إلا خلستي فـ 24 ساعة!')}</p>
    </div>

    <div style="display:flex;gap:10px;margin-bottom:14px">
      <button class="secondary" style="flex:1;margin-top:0" onclick="navigate('roadCheck')">👮 ${mfText('Contrôle Routier', 'Police check', 'فحص الشرطة')}</button>
      <button class="secondary" style="flex:1;margin-top:0" onclick="navigate('home')">⌂ ${mfText('Accueil', 'Home', 'الرئيسية')}</button>
    </div>

    <!-- Récapitulatif Remises Légales Maroc -->
    <section class="accent-card">
      <h3>⚡ ${mfText('Tarifs avec Réduction Rapide (Loi marocaine)', 'Discounted Fast-Pay Rates', 'جدول الأداء السريع مع التخفيض')}</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px;text-align:center">
        <div class="sub-box" style="padding:8px">
          <small class="val-red">1ère Classe</small>
          <div style="font-size:12px;margin:3px 0"><strike class="muted">700 DH</strike></div>
          <span class="val-green">400 DH</span> <small class="muted" style="font-size:10px">(24h)</small><br>
          <span class="val-amber">500 DH</span> <small class="muted" style="font-size:10px">(15j)</small>
        </div>
        <div class="sub-box" style="padding:8px">
          <small class="val-red">2ème Classe</small>
          <div style="font-size:12px;margin:3px 0"><strike class="muted">500 DH</strike></div>
          <span class="val-green">300 DH</span> <small class="muted" style="font-size:10px">(24h)</small><br>
          <span class="val-amber">350 DH</span> <small class="muted" style="font-size:10px">(15j)</small>
        </div>
        <div class="sub-box" style="padding:8px">
          <small class="val-red">3ème Classe</small>
          <div style="font-size:12px;margin:3px 0"><strike class="muted">300 DH</strike></div>
          <span class="val-green">150 DH</span> <small class="muted" style="font-size:10px">(24h)</small><br>
          <span class="val-amber">200 DH</span> <small class="muted" style="font-size:10px">(15j)</small>
        </div>
      </div>
    </section>

    <!-- Filtres -->
    <div class="filter" style="margin-bottom:12px">
      ${[
        ['all', mfText('Toutes', 'All', 'الكل')],
        ['speed', mfText('Vitesse', 'Speed', 'السرعة')],
        ['points', mfText('Avec retrait points', 'With points', 'فيها سحب نقاط')],
        ['cls1', '1ère (700 DH)'],
        ['cls2', '2ème (500 DH)'],
        ['cls3', '3ème (300 DH)']
      ].map(([k, t]) => `<button class="${fineFilter === k ? 'selected' : ''}" onclick="fineFilter='${k}';renderTrafficFines()">${t}</button>`).join('')}
    </div>

    <!-- Liste des Infractions -->
    <div style="display:flex;flex-direction:column;gap:10px">
      ${list.map(f => `
        <article class="card" style="padding:14px;margin-bottom:0">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <h3 style="font-size:14px;margin:0;flex:1">${appLanguage === 'ar' ? f.titleAr : f.title}</h3>
            ${f.points > 0 ? `<span class="road-check-badge due">-${f.points} ${mfText('pts', 'pts', 'نقط')}</span>` : '<span class="road-check-badge ok">0 pt</span>'}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:8px;border-top:1px solid var(--line);flex-wrap:wrap;gap:6px">
            <div>
              <span class="muted" style="font-size:11px">${mfText('Tarif normal', 'Normal fee', 'التعريفة العادية')} : </span>
              <b>${f.base} DH</b>
            </div>
            <div>
              <span class="val-green" style="font-size:12px">⚡ 24h : ${f.d24} DH</span>
              <span class="val-amber" style="font-size:12px;margin-inline-start:8px">15j : ${f.d15} DH</span>
            </div>
          </div>
        </article>
      `).join('')}
    </div>

    <!-- Règle de récupération des points -->
    <section class="card" style="margin-top:16px">
      <h3>💡 ${mfText('Comment récupérer ses points au Maroc ?', 'How to recover points?', 'كيفاش ترجع النقاط ديالك فالمغرب؟')}</h3>
      <ul style="font-size:12px;line-height:1.7;margin:8px 0;padding-inline-start:18px" class="muted">
        <li><b>+4 ${mfText('points', 'points', 'نقاط')}</b> : ${mfText('automatiquement si aucune infraction pendant 1 an.', 'automatically if no violation for 1 year.', 'كتزادك تلقائيا إلا ما درتي حتى مخالفة لمدة سنة كاملة.')}</li>
        <li><b>${mfText('Totalité des 30 points', 'All 30 points', 'استرجاع 30 نقطة كاملة')}</b> : ${mfText('si aucune infraction pendant 3 années consécutives.', 'if no violation for 3 consecutive years.', 'إلا دازت 3 سنين بلا حتى مخالفة كترجع ليك 30 نقطة كاملة.')}</li>
        <li><b>+4 ${mfText('points', 'points', 'نقاط')}</b> : ${mfText('en effectuant une session d’éducation à la sécurité routière agréée par la NARSA.', 'after taking a road safety course.', 'بإجراء دورة التربية على السلامة الطرقية لدى مؤسسة مرخصة.')}</li>
      </ul>
    </section>
  `;
}

// ---------------------------------------------------------------------------
// 2. Fiche Technique Personnalisable : Pression Pneus, Huile, Batterie & Ampoules
// ---------------------------------------------------------------------------
function getVehicleSpecs() {
  const isLogan = ((data.vehicle?.name || '').toLowerCase().includes('dacia') || (data.vehicle?.name || '').toLowerCase().includes('logan'));
  const defaults = isLogan ? {
    cv: 6,
    tireFront: '2.0 bar (2.2 chargé)',
    tireRear: '2.0 bar (2.2 chargé)',
    tireSpare: '2.5 bar (36 PSI)',
    tireSize: '185/65 R15 88T',
    oilCapacity: '4.5 Litres',
    oilGrade: '5W-30 (RN0720 / C4)',
    tankCapacity: '50 Litres (Gasoil 10)',
    battery: '12V 60Ah à 70Ah',
    wipers: '550 mm / 500 mm',
    bulbs: 'H4 / H7'
  } : {
    cv: 6,
    tireFront: '2.2 bar',
    tireRear: '2.2 bar',
    tireSpare: '2.5 bar',
    tireSize: '',
    oilCapacity: '',
    oilGrade: '',
    tankCapacity: '',
    battery: '',
    wipers: '',
    bulbs: ''
  };
  let savedCv = null;
  try {
    const rawCv = localStorage.getItem('autocarnet-vehicle-cv');
    if (rawCv && Number.isInteger(Number(rawCv))) savedCv = Number(rawCv);
  } catch (e) {}
  const stored = (typeof data !== 'undefined' && data.vehicleSpecs && typeof data.vehicleSpecs === 'object') ? data.vehicleSpecs : {};
  return Object.assign({}, defaults, savedCv ? { cv: savedCv } : {}, stored);
}

function saveVehicleSpecs(patch) {
  const next = Object.assign(getVehicleSpecs(), patch);
  if (next.cv) {
    next.cv = Math.max(1, Math.min(60, Math.round(Number(next.cv) || 6)));
    try { localStorage.setItem('autocarnet-vehicle-cv', String(next.cv)); } catch (e) {}
  }
  if (typeof data !== 'undefined' && typeof save === 'function') {
    const prev = data.vehicleSpecs;
    data.vehicleSpecs = next;
    if (!L.valid(data) || !save()) data.vehicleSpecs = prev;
  }
}

let quickSpecsEditing = false;

function renderQuickSpecs(editMode = false) {
  quickSpecsEditing = !!editMode;
  const s = getVehicleSpecs();

  $('form').dataset.mode = 'quickSpecs';
  $('formtitle').textContent = mfText('Fiche Technique Express', 'Quick Vehicle Specs', 'البطاقة التقنية للسيارة');

  if (quickSpecsEditing) {
    $('form').innerHTML = `
      <p class="muted">${mfText('Personnalisez les valeurs de votre voiture (enregistrées dans votre sauvegarde ZIP).', 'Customize your car specs (included in ZIP backup).', 'عدّل مقاييس سيارتك (محفوظة في النسخة الاحتياطية).')}</p>
      <div class="fields">
        <div>${field('specFront', mfText('Pression Avant', 'Front pressure', 'ضغط الأمام'), 'text', s.tireFront, 'placeholder="Ex. 2.2 bar" maxlength="40"')}</div>
        <div>${field('specRear', mfText('Pression Arrière', 'Rear pressure', 'ضغط الخلف'), 'text', s.tireRear, 'placeholder="Ex. 2.2 bar" maxlength="40"')}</div>
      </div>
      <div class="fields">
        <div>${field('specSpare', mfText('Roue de secours', 'Spare tire', 'عجلة السكور'), 'text', s.tireSpare, 'placeholder="Ex. 2.5 bar" maxlength="40"')}</div>
        <div>${field('specTireSize', mfText('Dimension Pneus', 'Tire size', 'قياس العجلات'), 'text', s.tireSize, 'placeholder="Ex. 185/65 R15" maxlength="40"')}</div>
      </div>
      <div class="fields">
        <div>${field('specOilCap', mfText('Capacité huile', 'Oil capacity', 'سعة الزيت'), 'text', s.oilCapacity, 'placeholder="Ex. 4.5 Litres" maxlength="40"')}</div>
        <div>${field('specOilGrade', mfText('Norme / Viscosité', 'Oil grade', 'نوع الزيت'), 'text', s.oilGrade, 'placeholder="Ex. 5W-30 C4" maxlength="50"')}</div>
      </div>
      <div class="fields">
        <div>${field('specTank', mfText('Réservoir', 'Fuel tank', 'خزان الوقود'), 'text', s.tankCapacity, 'placeholder="Ex. 50 Litres" maxlength="40"')}</div>
        <div>${field('specBattery', mfText('Batterie', 'Battery', 'البطارية'), 'text', s.battery, 'placeholder="Ex. 12V 60Ah" maxlength="40"')}</div>
      </div>
      <div class="fields">
        <div>${field('specWipers', mfText('Essuie-glaces', 'Wipers', 'السويكلاص'), 'text', s.wipers, 'placeholder="Ex. 550 / 500 mm" maxlength="40"')}</div>
        <div>${field('specBulbs', mfText('Ampoules / Feux', 'Bulbs', 'المصابيح'), 'text', s.bulbs, 'placeholder="Ex. H4 / H7" maxlength="40"')}</div>
      </div>
      <button type="submit" class="primary">${mfText('Enregistrer ma fiche', 'Save specs', 'حفظ المقاييس')}</button>
      <button type="button" class="secondary" onclick="applyLoganSpecsPreset()">${mfText('Remplir avec preset Dacia Logan 1.5 dCi', 'Apply Dacia Logan 1.5 dCi preset', 'تطبيق مقاييس داسيا لوغان 1.5 dCi')}</button>
      <button type="button" class="secondary" onclick="renderQuickSpecs(false)">${mfText('Annuler', 'Cancel', 'إلغاء')}</button>
    `;
    $('form').onsubmit = e => {
      e.preventDefault();
      saveVehicleSpecs({
        tireFront: $('specFront').value.trim(),
        tireRear: $('specRear').value.trim(),
        tireSpare: $('specSpare').value.trim(),
        tireSize: $('specTireSize').value.trim(),
        oilCapacity: $('specOilCap').value.trim(),
        oilGrade: $('specOilGrade').value.trim(),
        tankCapacity: $('specTank').value.trim(),
        battery: $('specBattery').value.trim(),
        wipers: $('specWipers').value.trim(),
        bulbs: $('specBulbs').value.trim()
      });
      toast(mfText('Fiche technique enregistrée.', 'Vehicle specs saved.', 'تم حفظ البطاقة التقنية.'));
      renderQuickSpecs(false);
    };
  } else {
    const val = (v) => esc(v) || '<span class="muted">—</span>';
    $('form').innerHTML = `
      <div style="text-align:center;margin-bottom:12px">
        <h3 style="margin:4px 0">${esc(data.vehicle?.name || mfText('Ma voiture', 'My vehicle', 'سيارتي'))}</h3>
        <small class="muted">${mfText('Recommandations constructeur pour station de gonflage et vidange', 'Manufacturer specifications for tire shop & oil change', 'المقاييس الموصى بها لمحطة نفخ العجلات وتغيير الزيت')}</small>
      </div>

      <div class="accent-card" style="margin-bottom:12px">
        <h3 style="margin-bottom:8px">${uiIcon('tires')} ${mfText('Pression des Pneus (à froid)', 'Cold Tire Pressure', 'ضغط العجلات (على البارد)')}</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div class="sub-box" style="text-align:center">
            <small class="muted">${mfText('Avant', 'Front', 'الأمام')}</small>
            <div class="val-green" style="font-size:17px;margin-top:4px">${val(s.tireFront)}</div>
          </div>
          <div class="sub-box" style="text-align:center">
            <small class="muted">${mfText('Arrière', 'Rear', 'الخلف')}</small>
            <div class="val-green" style="font-size:17px;margin-top:4px">${val(s.tireRear)}</div>
          </div>
        </div>
        <div class="sub-box" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
          <span>${mfText('Roue de secours', 'Spare tire', 'عجلة السكور')} :</span>
          <span class="val-amber">${val(s.tireSpare)}</span>
        </div>
        ${s.tireSize ? `<div class="sub-box" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center"><span>${mfText('Dimension', 'Tire size', 'القياس')} :</span><b>${esc(s.tireSize)}</b></div>` : ''}
      </div>

      <div class="accent-card" style="margin-bottom:12px">
        <h3 style="margin-bottom:8px">${uiIcon('oil')} ${mfText('Huile, Batterie & Consommables', 'Oil, Battery & Specs', 'الزيت، البطارية واللوازم')}</h3>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:13px">
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Capacité huile', 'Oil capacity', 'سعة الزيت')} :</span><b>${val(s.oilCapacity)}</b></div>
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Viscosité / Norme', 'Oil grade', 'نوع الزيت')} :</span><span class="val-green">${val(s.oilGrade)}</span></div>
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Réservoir', 'Fuel tank', 'خزان الوقود')} :</span><b>${val(s.tankCapacity)}</b></div>
          <div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Batterie', 'Battery', 'البطارية')} :</span><b>${val(s.battery)}</b></div>
          ${s.wipers ? `<div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Essuie-glaces', 'Wipers', 'السويكلاص')} :</span><b>${esc(s.wipers)}</b></div>` : ''}
          ${s.bulbs ? `<div style="display:flex;justify-content:space-between;gap:8px"><span class="muted">${mfText('Ampoules', 'Bulbs', 'المصابيح')} :</span><b>${esc(s.bulbs)}</b></div>` : ''}
        </div>
      </div>

      <button type="button" class="secondary" style="width:100%" onclick="renderQuickSpecs(true)">${mfText('Modifier les valeurs de ma voiture', 'Edit my vehicle specs', 'تعديل مقاييس سيارتي')}</button>
      <button type="button" class="primary" style="width:100%;margin-top:8px" onclick="$('dialog').close()">${mfText('Fermer', 'Close', 'إغلاق')}</button>
    `;
    $('form').onsubmit = e => e.preventDefault();
  }
  if (!$('dialog').open) $('dialog').showModal();
}

function applyLoganSpecsPreset() {
  saveVehicleSpecs({
    cv: 6,
    tireFront: '2.0 bar (2.2 chargé)',
    tireRear: '2.0 bar (2.2 chargé)',
    tireSpare: '2.5 bar (36 PSI)',
    tireSize: '185/65 R15 88T',
    oilCapacity: '4.5 Litres',
    oilGrade: '5W-30 (RN0720 / C4)',
    tankCapacity: '50 Litres (Gasoil 10)',
    battery: '12V 60Ah à 70Ah',
    wipers: '550 mm / 500 mm',
    bulbs: 'H4 / H7'
  });
  toast(mfText('Preset Dacia Logan 1.5 dCi appliqué.', 'Dacia Logan 1.5 dCi preset applied.', 'تم تطبيق مقاييس داسيا لوغان 1.5 dCi.'));
  renderQuickSpecs(false);
}

// ---------------------------------------------------------------------------
// 3. Alerte Intelligente « Vignette Maroc » (Majoration & Délais DGI)
// ---------------------------------------------------------------------------
function getMoroccoVignetteInfo(targetYear) {
  const currentDay = L.day();
  const year = targetYear || currentDay.slice(0, 4);
  const currentMonth = Number(currentDay.slice(5, 7));

  const fuelRaw = ((data.vehicle?.fuel || '') + ' ' + (data.vehicle?.name || '')).toLowerCase();
  const isDiesel = fuelRaw.includes('diesel') || fuelRaw.includes('dci') || fuelRaw.includes('gasoil') || fuelRaw.includes('hdi');
  const isElectric = fuelRaw.includes('electrique') || fuelRaw.includes('electric');

  const cv = getVehicleSpecs().cv;

  let baseRate = 700;
  if (isElectric) {
    baseRate = 0;
  } else if (isDiesel) {
    if (cv < 8) baseRate = 700;
    else if (cv <= 10) baseRate = 1500;
    else if (cv <= 14) baseRate = 6000;
    else baseRate = 20000;
  } else {
    if (cv < 8) baseRate = 350;
    else if (cv <= 10) baseRate = 650;
    else if (cv <= 14) baseRate = 3000;
    else baseRate = 8000;
  }

  const paidEntry = (data.entries || []).find(e =>
    e.type === 'vignette' && (
      e.date.startsWith(year) ||
      (e.coverageStart && e.coverageStart.startsWith(year)) ||
      (e.coverageEnd && e.coverageEnd >= year + '-12-31')
    )
  );

  const isPaid = !!paidEntry;
  const deadline = year + '-01-31';
  const isLate = !isPaid && currentDay > deadline;
  const isJanuary = currentDay.startsWith(year + '-01');
  const isDecember = currentDay.startsWith(String(Number(year) - 1) + '-12');

  let penaltyForfait = 0;
  let majorationMois = 0;
  let monthsLate = 0;
  let totalWithPenalty = baseRate;

  if (isLate && baseRate > 0) {
    if (Number(currentDay.slice(0, 4)) === Number(year)) {
      monthsLate = Math.max(1, currentMonth - 1);
    } else if (Number(currentDay.slice(0, 4)) > Number(year)) {
      monthsLate = 12 * (Number(currentDay.slice(0, 4)) - Number(year)) + currentMonth - 1;
    }
    penaltyForfait = Math.max(100, Math.round(baseRate * 0.10));
    const extraMonths = Math.max(0, monthsLate - 1);
    const rateMajoration = 0.05 + (extraMonths * 0.005);
    majorationMois = Math.round(baseRate * rateMajoration);
    totalWithPenalty = baseRate + penaltyForfait + majorationMois;
  }

  return {
    year,
    cv,
    isDiesel,
    baseRate,
    isPaid,
    paidEntry,
    isLate,
    isJanuary,
    isDecember,
    monthsLate,
    penaltyForfait,
    majorationMois,
    totalWithPenalty,
    deadline
  };
}

function openVignetteQuickForm() {
  const info = getMoroccoVignetteInfo();
  openForm('vignette');

  if ($('cost')) $('cost').value = info.isLate ? info.totalWithPenalty : info.baseRate;
  if ($('date')) $('date').value = L.day();
  if ($('coverageStart')) $('coverageStart').value = info.year + '-01-01';
  if ($('coverageEnd')) $('coverageEnd').value = info.year + '-12-31';
  if ($('reminderDate')) $('reminderDate').value = (Number(info.year) + 1) + '-01-15';
  if ($('note')) $('note').value = 'Vignette Maroc ' + info.year + ' (' + info.cv + ' CV ' + (info.isDiesel ? 'Diesel' : 'Essence') + ')' + (info.isLate ? ' · payée en retard' : '');
}

function renderVignetteCard() {
  const info = getMoroccoVignetteInfo();

  let badgeHtml = '';
  let detailHtml = '';
  let actionHtml = '';

  if (info.isPaid) {
    badgeHtml = `<span class="road-check-badge ok">✓ ${mfText('Payée', 'Paid', 'مخلّصة')} (${info.year})</span>`;
    detailHtml = `
      <p class="val-green" style="margin:6px 0;font-size:13px">
        ✓ ${mfText('Vignette ' + info.year + ' en règle jusqu’au 31 Décembre ' + info.year + '.', 'Vignette ' + info.year + ' is valid until Dec 31, ' + info.year + '.', 'الضريبة السنوية لسنة ' + info.year + ' مخلصة وقانونية إلى غاية 31 دجنبر ' + info.year + '.')}
      </p>
      <small class="muted">${mfText('Montant réglé : ' + money(info.paidEntry.cost) + ' le ' + date(info.paidEntry.date), 'Paid: ' + money(info.paidEntry.cost) + ' on ' + date(info.paidEntry.date), 'المبلغ المؤدى: ' + money(info.paidEntry.cost) + ' بتاريخ ' + date(info.paidEntry.date))}</small>
    `;
  } else if (info.isLate) {
    badgeHtml = `<span class="road-check-badge due">🚨 ${mfText('Majoration Retard', 'Late Penalty', 'غرامة التأخير')}</span>`;
    detailHtml = `
      <p class="val-red" style="margin:6px 0;font-size:13px">
        ⚠️ ${mfText('La date limite du 31 Janvier est dépassée ! Une majoration légale de ' + (info.penaltyForfait + info.majorationMois) + ' DH s’applique.', 'Jan 31 deadline passed! Legal late fee of ' + (info.penaltyForfait + info.majorationMois) + ' DH applies.', 'فات أجل 31 يناير! كاين ذعيرة تأخير قانونية ديال ' + (info.penaltyForfait + info.majorationMois) + ' درهم.')}
      </p>
      <div class="sub-box" style="font-size:12px;margin:8px 0">
        <div>${mfText('Tarif de base', 'Base fee', 'الثمن الأصلي')} : <b>${info.baseRate} DH</b></div>
        <div>${mfText('Pénalité légale (10%)', 'Penalty (10%)', 'ذعيرة التأخير (10%)')} : <span class="val-red">+${info.penaltyForfait} DH</span></div>
        <div>${mfText('Majoration par mois de retard (' + info.monthsLate + ' m)', 'Monthly late fee', 'الزيادة الشهرية')} : <span class="val-red">+${info.majorationMois} DH</span></div>
        <div style="margin-top:6px;padding-top:6px;border-top:1px solid var(--line);font-size:13px">
          <b>${mfText('Total estimé à payer', 'Total estimated', 'المجموع التقديري')} : <span class="val-amber">${info.totalWithPenalty} DH</span></b>
        </div>
      </div>
    `;
    actionHtml = `
      <button type="button" class="primary" style="width:100%" onclick="openVignetteQuickForm()">
        ＋ ${mfText('J’ai payé ma Vignette ' + info.year, 'I paid my Vignette', 'سجّل أداء الضريبة ديال ' + info.year)}
      </button>
    `;
  } else {
    badgeHtml = `<span class="road-check-badge warn">⏳ ${mfText('À régler avant 31 Janvier', 'Due Jan 31', 'قبل 31 يناير')}</span>`;
    detailHtml = `
      <p style="margin:6px 0;font-size:13px">
        ${mfText('Période officielle de paiement de la Vignette ' + info.year + ' (1er au 31 Janvier). Évitez les 10% + 5% de majoration !', 'Official Vignette payment period (Jan 1-31). Pay on time to avoid 10% + 5% penalty!', 'الفترة القانونية لأداء ضريبة السيارات ' + info.year + ' (من 1 إلى 31 يناير). خلّص قبل الأجل باش تفادى الغرامة!')}
      </p>
      <div style="font-size:14px;margin:6px 0">
        ${mfText('Tarif légal (' + info.cv + ' CV ' + (info.isDiesel ? 'Diesel' : 'Essence') + ')', 'Legal fee', 'التعريفة القانونية')} : <span class="val-green">${info.baseRate} DH</span>
      </div>
    `;
    actionHtml = `
      <button type="button" class="primary" style="width:100%" onclick="openVignetteQuickForm()">
        ＋ ${mfText('Enregistrer le paiement (' + info.baseRate + ' DH)', 'Record payment', 'تسجيل أداء الضريبة (' + info.baseRate + ' درهم)')}
      </button>
    `;
  }

  return `
    <article class="accent-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">💡 ${mfText('Vignette Maroc ' + info.year, 'Morocco Vignette ' + info.year, 'الضريبة السنوية على السيارات ' + info.year)}</h3>
        ${badgeHtml}
      </div>
      ${detailHtml}
      ${actionHtml}
      <button type="button" class="link" style="margin-top:8px;font-size:12px" onclick="renderVignetteSimulatorModal()">
        📊 ${mfText('Voir le barème officiel DGI Maroc & simulation', 'See official DGI tax scale', 'عرض جدول الضرائب وطريقة الحساب DGI')}
      </button>
    </article>
  `;
}

function renderVignetteSimulatorModal() {
  if ($('dialog').open) return;

  $('form').dataset.mode = 'vignetteSim';
  $('formtitle').textContent = mfText('Barème Vignette Maroc (DGI)', 'Morocco Vignette Tax Scale', 'جدول ضريبة السيارات بالمغرب');
  $('form').innerHTML = `
    <p class="muted" style="font-size:12px">
      ${mfText('Barème légal de la Taxe Spéciale Annuelle sur les Véhicules Automobiles (TSAVA) selon le Code Général des Impôts.', 'Official annual vehicle tax rates in Morocco according to the tax code.', 'التعريفة الرسمية للضريبة الخصوصية السنوية على السيارات حسب المدونة العامة للضرائب.')}
    </p>

    <div class="sub-box" style="margin-bottom:12px">
      <h4 class="val-green" style="margin:0 0 8px 0">⛽ ${mfText('Véhicules Diesel / Gasoil', 'Diesel vehicles', 'سيارات الديزل / المازوط')}</h4>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>Moins de 8 CV (ex: Dacia Logan 1.5 dCi) :</span> <b>700 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>De 8 à 10 CV :</span> <b>1 500 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>De 11 à 14 CV :</span> <b>6 000 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>15 CV et plus :</span> <b>20 000 DH</b>
      </div>
    </div>

    <div class="sub-box" style="margin-bottom:12px">
      <h4 class="val-amber" style="margin:0 0 8px 0">⚡ ${mfText('Véhicules Essence', 'Petrol vehicles', 'سيارات البنزين / ليصانص')}</h4>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>Moins de 8 CV :</span> <b>350 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>De 8 à 10 CV :</span> <b>650 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>De 11 à 14 CV :</span> <b>3 000 DH</b>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0">
        <span>15 CV et plus :</span> <b>8 000 DH</b>
      </div>
    </div>

    <div class="note" style="font-size:12px;line-height:1.5">
      <b>💡 ${mfText('Règle des Majorations de Retard :', 'Late Penalty Rules:', 'قاعدة ذعيرة التأخير:')}</b><br>
      • ${mfText('Paiement entre le 1er et le 31 Janvier : Tarif normal sans frais.', 'Payment Jan 1-31: Normal fee without penalty.', 'الأداء بين 1 و31 يناير: التعريفة العادية بلا زيادة.')}<br>
      • ${mfText('Après le 31 Janvier : <b>10% de pénalité</b> + <b>5% pour le 1er mois</b> (Février) + <b>0,5% par mois supplémentaire</b> (minimum 100 DH).', 'After Jan 31: 10% penalty + 5% first month + 0.5% per month extra.', 'من بعد 31 يناير: 10% ذعيرة + 5% للشهر الأول + 0.5% لكل شهر إضافي (أدنى ذعيرة 100 درهم).')}<br>
      • ${mfText('Où payer ? Agences bancaires, GAB, applications m-banking (Attijari, CIH, Chaabi...) ou points de proximité (Tasshilat, Barid Cash).', 'Where to pay? Bank apps, ATMs, or cash agencies.', 'فين تخلّص؟ تطبيقات البنوك m-banking، الصراف الآلي GAB، تسهيلات أو بريد كاش.')}
    </div>

    <button type="button" class="primary" style="width:100%;margin-top:10px" onclick="$('dialog').close()">${mfText('Fermer', 'Close', 'إغلاق')}</button>
  `;
  $('form').onsubmit = e => e.preventDefault();
  $('dialog').showModal();
}

// ---------------------------------------------------------------------------
// 4. Simulateur Frais de Carte Grise & Mutation (Barid Cash / NARSA) + Passeport Revente Avito
// ---------------------------------------------------------------------------
function shareResaleWhatsApp() {
  const excluded = ['fuel', 'reading', 'incident', 'checkup', 'insurance', 'vignette', 'parking', 'wash'];
  const entries = L.sorted(data).reverse().filter(e => !excluded.includes(e.type)).slice(0, 12);
  const km = currentKm();
  const cons = L.consumption(data);

  const lines = [
    '🚗 *FICHE D’ENTRETIEN CERTIFIÉE · AUTOCARNET*',
    '🚘 *Véhicule* : ' + (data.vehicle?.name || 'Mon véhicule'),
    '⛽ *Motorisation* : ' + (data.vehicle?.fuel || 'Diesel'),
    '🛣️ *Kilométrage actuel* : ' + (km ? n(km) + ' km' : '—'),
    cons ? ('📊 *Consommation réelle* : ' + n(cons, 2) + ' L/100 km') : '',
    '------------------------',
    '🛠️ *DERNIERS ENTRETIENS SUIVIS* :'
  ].filter(Boolean);

  if (entries.length === 0) {
    lines.push('• Entretien régulier à jour');
  } else {
    for (const e of entries) {
      lines.push('• ' + e.date + ' (' + (e.hasKm === false ? '—' : n(e.km) + ' km') + ') : *' + (labels[e.type] || e.type) + '*' + (e.note ? ' — ' + e.note : ''));
    }
  }

  lines.push('------------------------');
  lines.push('✅ _Historique complet et factures vérifiables sur AutoCarnet_');

  const text = lines.join('\n');
  if (window.Android?.shareText) {
    Android.shareText(text, 'Passeport Revente AutoCarnet');
  } else {
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
  }
}

function renderMutationSimulatorCard() {
  const cv = getVehicleSpecs().cv;
  const droitBase = (50 * cv) + 305;
  const visiteMutation = 250;
  const fraisBarid = 110;
  const totalEstime = droitBase + visiteMutation + fraisBarid;

  return `
    <div class="accent-card" style="margin-top:16px">
      <h2>💰 ${mfText('Simulateur Frais de Carte Grise & Mutation (NARSA / Barid Cash)', 'Registration Transfer Fee Simulator (Morocco)', 'حساب مصاريف تحويل البطاقة الرمادية (بريد كاش / نارسا)')}</h2>
      <p class="muted">${mfText('Calcul des frais officiels de changement de propriétaire au Maroc (Formule NARSA : 50 DH × CV + 305 DH).', 'Official ownership transfer fee calculation in Morocco.', 'حساب واجبات التسجيل وتحويل الملكية للسيارات المستعملة بالمغرب.')}</p>
      
      <label for="mutationCvSelect">${mfText('Puissance fiscale (Chevaux fiscaux - CV)', 'Fiscal horsepower (CV)', 'القوة الجبائية (الخيل CV)')}</label>
      <select id="mutationCvSelect" onchange="saveVehicleSpecs({cv:Number(this.value)});render()">
        ${[4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16].map(n => `<option value="${n}" ${cv === n ? 'selected' : ''}>${n} CV ${n === 6 ? '(ex: Dacia Logan 1.5 dCi)' : ''}</option>`).join('')}
      </select>

      <div class="sub-box" style="margin-top:12px;font-size:13px">
        <div style="display:flex;justify-content:space-between;margin:4px 0">
          <span class="muted">${mfText('Droits de mutation NARSA (50 × ' + cv + ' + 305)', 'NARSA transfer fee', 'واجبات التسجيل نارسا')} :</span>
          <span class="val-green">${droitBase} DH</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin:4px 0">
          <span class="muted">${mfText('Visite technique spéciale mutation (env.)', 'Transfer inspection (approx.)', 'الفحص التقني الخاص بالبيع (تقريبا)')} :</span>
          <b>~${visiteMutation} DH</b>
        </div>
        <div style="display:flex;justify-content:space-between;margin:4px 0">
          <span class="muted">${mfText('Frais de dossier Barid Cash / Al Barid Bank', 'Barid Cash service fee', 'مصاريف ملف بريد كاش')} :</span>
          <b>~${fraisBarid} DH</b>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--line);font-size:15px">
          <b>${mfText('Budget total estimé (Acheteur)', 'Total estimated budget', 'الميزانية الإجمالية التقديرية')} :</b>
          <span class="val-amber">~${totalEstime} DH</span>
        </div>
      </div>

      <details class="precode-box">
        <summary>📋 ${mfText('Les 4 étapes obligatoires de vente/achat au Maroc', '4 mandatory steps in Morocco', 'المراحل الـ 4 الإجبارية للبيع والشراء بالمغرب')}</summary>
        <ol style="font-size:12px;line-height:1.6;margin:8px 0;padding-inline-start:18px" class="muted">
          <li><b>${mfText('Visite technique de mutation', 'Transfer inspection', 'الفحص التقني للبيع')}</b> : ${mfText('Effectuer le contrôle technique spécial vente dans un centre agréé.', 'Perform transfer inspection at an approved center.', 'إجراء الفحص التقني الخاص بنقل الملكية.')}</li>
          <li><b>mutationvehicule.ma</b> : ${mfText('Saisir la déclaration de vente en ligne sur le portail NARSA et imprimer le formulaire.', 'Fill online declaration on mutationvehicule.ma.', 'التصريح بالبيع عبر منصة mutationvehicule.ma وطبع الاستمارة.')}</li>
          <li><b>${mfText('Légalisation (Moqataâ)', 'Signature legalization', 'المصادقة على الإمضاء بالمقاطعة')}</b> : ${mfText('Légaliser l’engagement par le vendeur et l’acheteur (sans dettes ni opposition).', 'Legalize signatures of seller and buyer.', 'تصحيح الإمضاء من طرف البائع والمشتري في المقاطعة.')}</li>
          <li><b>${mfText('Dépôt Barid Cash (sous 30 jours)', 'Barid Cash submission (within 30 days)', 'إيداع الملف فبريد كاش (أقل من 30 يوم)')}</b> : ${mfText('Déposer le dossier complet et récupérer le récépissé provisoire valable 60 jours.', 'Submit complete file at Barid Cash.', 'إيداع الملف في بريد كاش واستلام الوصل المؤقت الصالح لـ 60 يوما.')}</li>
        </ol>
      </details>

      <button type="button" class="primary btn-whatsapp" style="width:100%;margin-top:12px" onclick="shareResaleWhatsApp()">
        💬 ${mfText('Partager le Passeport Revente (Avito / WhatsApp)', 'Share Resale Passport on WhatsApp', 'مشاركة ملخص الصيانة للبيع عبر واتساب / أفيتو')}
      </button>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// 5. Suivi Pass Jawaz (Autoroutes du Maroc · ADM)
// ---------------------------------------------------------------------------
function getJawazData() {
  const j = (typeof data !== 'undefined' && data.jawaz && typeof data.jawaz === 'object') ? data.jawaz : { tagNumber: '', balance: 0, history: [] };
  return { tagNumber: String(j.tagNumber || ''), balance: Number.isFinite(j.balance) ? j.balance : 0, history: Array.isArray(j.history) ? j.history : [] };
}

function commitJawaz(next) {
  const prev = data.jawaz;
  data.jawaz = {
    tagNumber: String(next.tagNumber || '').trim().slice(0, 40),
    balance: Math.round((Number(next.balance) || 0) * 100) / 100,
    history: (next.history || []).slice(0, 500)
  };
  if (!L.valid(data) || !save()) {
    data.jawaz = prev;
    toast(mfText('Enregistrement Jawaz impossible.', 'Could not save Jawaz update.', 'تعذر حفظ معطيات جواز.'));
    return false;
  }
  return true;
}

function addJawazMove(type, presetAmount) {
  const j = getJawazData();
  const amount = presetAmount !== undefined ? Number(presetAmount) : Number($('jawazAmount')?.value || 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    toast(mfText('Saisissez un montant valide en DH.', 'Enter a valid amount in DH.', 'أدخل مبلغا صحيحا بالدرهم.'));
    return;
  }
  const note = ($('jawazNote')?.value || '').trim().slice(0, 120);
  const delta = type === 'recharge' ? amount : -amount;
  const move = {
    id: crypto.randomUUID(),
    date: L.day(),
    type,
    amount,
    note: note || (type === 'recharge' ? mfText('Recharge Jawaz', 'Jawaz top-up', 'تعبئة جواز') : mfText('Péage autoroute', 'Highway toll', 'أداء الطريق السيار'))
  };
  const next = { tagNumber: j.tagNumber, balance: Math.max(0, j.balance + delta), history: [move, ...j.history] };
  if (type === 'recharge' && $('jawazLogExpense')?.checked) {
    const oldEntries = data.entries;
    const entry = {
      id: crypto.randomUUID(),
      type: 'subscription',
      date: L.day(),
      km: 0,
      hasKm: false,
      cost: amount,
      note: 'Recharge Jawaz' + (note ? ' · ' + note : ''),
      photos: []
    };
    data.entries = [...data.entries, entry];
    if (!L.valid(data)) data.entries = oldEntries;
  }
  if (commitJawaz(next)) {
    toast(type === 'recharge'
      ? mfText('+' + amount + ' DH ajoutés à Jawaz.', '+' + amount + ' DH added to Jawaz.', 'تمت إضافة ' + amount + ' درهم لجواز.')
      : mfText('-' + amount + ' DH déduits (péage).', '-' + amount + ' DH deducted (toll).', 'تم خصم ' + amount + ' درهم (طريق سيار).'));
    renderJawaz();
  }
}

function saveJawazTag() {
  const j = getJawazData();
  const tag = ($('jawazTagInput')?.value || '').trim();
  const balRaw = $('jawazBalanceOverride')?.value;
  const bal = balRaw !== '' && balRaw !== undefined ? Number(balRaw) : j.balance;
  if (!Number.isFinite(bal) || bal < 0) return;
  if (commitJawaz({ tagNumber: tag, balance: bal, history: j.history })) {
    toast(mfText('Pass Jawaz mis à jour.', 'Jawaz settings saved.', 'تم تحديث معلومات جواز.'));
    renderJawaz();
  }
}

function deleteJawazMove(id) {
  const j = getJawazData();
  const item = j.history.find(h => h.id === id);
  if (!item) return;
  const delta = item.type === 'recharge' ? -item.amount : item.amount;
  if (commitJawaz({ tagNumber: j.tagNumber, balance: Math.max(0, j.balance + delta), history: j.history.filter(h => h.id !== id) })) {
    renderJawaz();
  }
}

function renderJawaz() {
  if (page !== 'jawaz') return;
  $('add').style.display = 'none';
  const j = getJawazData();
  const low = j.balance < 50;
  const totalRecharged = j.history.filter(h => h.type === 'recharge').reduce((s, h) => s + h.amount, 0);
  const totalTolls = j.history.filter(h => h.type === 'toll').reduce((s, h) => s + h.amount, 0);

  $('main').innerHTML = `
    <div class="jawaz-hero">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <small>${mfText('PASS AUTOROUTE ADM · JAWAZ', 'MOROCCO HIGHWAY PASS · JAWAZ', 'بطاقة الطريق السيار · جواز')}</small>
        <span class="road-check-badge ${low ? 'warn' : 'ok'}">${low ? mfText('Solde bas', 'Low balance', 'رصيد منخفض') : mfText('Prêt', 'Ready', 'جاهز')}</span>
      </div>
      <strong>${n(j.balance, 2)} <span>DH</span></strong>
      <small>${j.tagNumber ? mfText('N° Pass : ', 'Tag #: ', 'رقم البطاقة: ') + esc(j.tagNumber) : mfText('Ajoutez votre numéro de pass ci-dessous', 'Add your tag number below', 'أضف رقم بطاقة جواز أسفله')}</small>
    </div>

    <div class="grid" style="margin-bottom:14px">
      <div class="card metric"><small class="muted">${mfText('Total rechargé', 'Total recharged', 'مجموع التعبئات')}</small><strong>${n(totalRecharged, 0)} <span>DH</span></strong></div>
      <div class="card metric"><small class="muted">${mfText('Péages consommés', 'Tolls spent', 'مصاريف الطريق السيار')}</small><strong>${n(totalTolls, 0)} <span>DH</span></strong></div>
    </div>

    <section class="card" style="margin-bottom:14px">
      <h3>${mfText('Recharge rapide', 'Quick top-up', 'تعبئة سريعة')}</h3>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0">
        <button type="button" class="secondary" style="margin-top:0" onclick="addJawazMove('recharge',100)">+100 DH</button>
        <button type="button" class="secondary" style="margin-top:0" onclick="addJawazMove('recharge',200)">+200 DH</button>
        <button type="button" class="secondary" style="margin-top:0" onclick="addJawazMove('recharge',500)">+500 DH</button>
      </div>
      <div class="fields">
        <div>${field('jawazAmount', mfText('Montant (DH)', 'Amount (DH)', 'المبلغ (درهم)'), 'number', '', 'min="1" step="0.5" placeholder="Ex. 65"')}</div>
        <div>${field('jawazNote', mfText('Trajet / Note', 'Trip / Note', 'المسار / ملاحظة'), 'text', '', 'placeholder="Casa → Rabat" maxlength="100"')}</div>
      </div>
      <label class="check" style="margin-top:10px"><input type="checkbox" id="jawazLogExpense" checked>${mfText('Compter aussi la recharge dans mes dépenses du mois', 'Also log recharge in monthly expenses', 'احتساب التعبئة ضمن مصاريف الشهر')}</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
        <button type="button" class="primary" style="margin-top:0" onclick="addJawazMove('recharge')">＋ ${mfText('Recharger', 'Top up', 'تعبئة')}</button>
        <button type="button" class="secondary" style="margin-top:0" onclick="addJawazMove('toll')">− ${mfText('Passage péage', 'Log toll', 'خصم بيياج')}</button>
      </div>
    </section>

    <details class="card" style="margin-bottom:14px">
      <summary>${mfText('Numéro du pass & ajustement manuel du solde', 'Tag number & manual balance adjustment', 'رقم البطاقة وتعديل الرصيد يدويا')}</summary>
      ${field('jawazTagInput', mfText('Numéro Pass Jawaz (facultatif)', 'Jawaz Tag # (optional)', 'رقم بطاقة جواز'), 'text', j.tagNumber, 'placeholder="Ex. 0012345678" maxlength="40"')}
      ${field('jawazBalanceOverride', mfText('Solde réel actuel (DH)', 'Actual current balance (DH)', 'الرصيد الحقيقي الحالي (درهم)'), 'number', j.balance, 'min="0" step="0.5"')}
      <button type="button" class="primary" onclick="saveJawazTag()">${mfText('Mettre à jour', 'Update', 'تحديث')}</button>
    </details>

    <section class="card">
      <h3>${mfText('Historique Jawaz', 'Jawaz history', 'سجل جواز')} (${j.history.length})</h3>
      ${j.history.length ? j.history.slice(0, 20).map(h => `
        <div class="entry">
          <div class="details">
            <b>${esc(h.note)}</b>
            <small>${date(h.date)}</small>
          </div>
          <div class="amount">
            <b class="${h.type === 'recharge' ? 'val-green' : 'val-amber'}">${h.type === 'recharge' ? '+' : '−'}${n(h.amount, 2)} DH</b>
            <button type="button" class="link danger" onclick="deleteJawazMove('${esc(h.id)}')">${mfText('Annuler', 'Undo', 'إلغاء')}</button>
          </div>
        </div>
      `).join('') : `<p class="muted" style="margin-top:8px">${mfText('Aucun mouvement enregistré.', 'No movements logged yet.', 'لا توجد عمليات مسجلة بعد.')}</p>`}
    </section>
  `;
}

// ---------------------------------------------------------------------------
// 6. Checklist Pré-Visite Technique (Centre agréé Maroc)
// ---------------------------------------------------------------------------
const visiteItems = [
  ['lights', 'Éclairage complet (feux croisement, route, stop, clignotants, plaque)', 'All lights (headlights, brake, turn signals, plate light)', 'جميع الأضواء (التقابل، الطريق، الفرامل، الإشارات، اللوحة)'],
  ['tires', 'Pneus : profondeur > 1,6 mm, même structure par essieu, pas de hernie', 'Tires: tread > 1.6 mm, matching axle pairs, no bulges', 'العجلات: عمق كافي، غير ملساء وبلا انتفاخ'],
  ['wipers', 'Essuie-glaces en bon état + liquide lave-glace fonctionnel', 'Wipers in good shape + working washer fluid', 'السويكلاص مزيانين + ماء مسح الزجاج خدام'],
  ['glass', 'Pare-brise sans fissure dans le champ de vision + rétroviseurs intacts', 'Windshield free of driver-view cracks + intact mirrors', 'الزجاج الأمامي بلا تشققات فمجال الرؤية + المرايا سليمين'],
  ['brakes', 'Freinage équilibré + frein à main efficace (3 à 6 crans)', 'Balanced brakes + strong handbrake', 'الفرامل متوازنة + فران أمان شاد مزيان'],
  ['safety', 'Ceintures de sécurité fonctionnelles + klaxon sonore', 'Working seatbelts + audible horn', 'أحزمة السلامة كاملة خدامة + الكلاكسون خدام'],
  ['plates', 'Plaques d’immatriculation avant/arrière propres, lisibles et bien fixées', 'Clean, readable, firmly attached front & rear plates', 'لوحات الترقيم واضحة ونظيفة ومثبتة مزيان'],
  ['kit', 'Kit obligatoire : triangle, gilet réfléchissant et extincteur valide', 'Mandatory kit: warning triangle, reflective vest, valid extinguisher', 'لوازم السلامة: مثلث العطب، سترة عاكسة، طفاية حريق صالحة'],
  ['reg', 'Carte grise originale (ou récépissé en cours de validité)', 'Original vehicle registration (Carte Grise)', 'البطاقة الرمادية الأصلية'],
  ['ins', 'Attestation d’assurance en cours de validité', 'Valid insurance certificate', 'شهادة التأمين صالحة'],
  ['vig', 'Vignette annuelle à jour (TSAVA)', 'Paid annual Vignette (TSAVA)', 'الضريبة السنوية (فينييت) مخلصة'],
  ['oldpv', 'Ancien procès-verbal de visite technique (si renouvellement)', 'Previous inspection report (if renewal)', 'شهادة الفحص التقني السابقة (عند التجديد)']
];

function getVisiteState() {
  const v = (typeof data !== 'undefined' && data.visiteCheck && typeof data.visiteCheck === 'object') ? data.visiteCheck : { date: L.day(), items: {} };
  return { date: v.date || L.day(), items: Object.assign({}, v.items) };
}

function toggleVisiteItem(key, checked) {
  const st = getVisiteState();
  st.items[key] = !!checked;
  st.date = L.day();
  const prev = data.visiteCheck;
  data.visiteCheck = st;
  if (!L.valid(data) || !save()) data.visiteCheck = prev;
  renderVisiteChecklist();
}

function resetVisiteChecklist() {
  const prev = data.visiteCheck;
  data.visiteCheck = { date: L.day(), items: {} };
  if (!L.valid(data) || !save()) data.visiteCheck = prev;
  toast(mfText('Checklist réinitialisée.', 'Checklist reset.', 'تمت إعادة تعيين القائمة.'));
  renderVisiteChecklist();
}

function renderVisiteChecklist() {
  if (page !== 'visiteCheck') return;
  $('add').style.display = 'none';
  const st = getVisiteState();
  const doneCount = visiteItems.filter(([k]) => st.items[k]).length;
  const pct = Math.round((doneCount / visiteItems.length) * 100);
  const ready = doneCount === visiteItems.length;

  $('main').innerHTML = `
    <div class="visite-hero">
      <h2>${uiIcon('check')} ${mfText('Préparation Visite Technique', 'Technical Inspection Checklist', 'تحضير الفحص التقني للسيارة')}</h2>
      <p>${mfText('Vérifiez ces 12 points essentiels avant de passer au centre pour éviter une contre-visite.', 'Check these 12 essentials before visiting the inspection center to avoid re-inspection.', 'تأكد من هاد 12 نقطة قبل ما تمشي لمركز الفحص التقني باش تفادى الإعادة.')}</p>
      <div class="progress" style="margin-top:12px;background:#ffffff2a"><i style="width:${pct}%;background:${ready ? '#5ce0b8' : '#f3c669'}"></i></div>
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:6px">
        <span><b>${doneCount} / ${visiteItems.length}</b> ${mfText('points validés', 'checked', 'نقطة جاهزة')}</span>
        <span>${ready ? mfText('Prêt pour le centre !', 'Ready for inspection!', 'السيارة جاهزة للفحص!') : pct + ' %'}</span>
      </div>
    </div>

    <div class="card">
      ${visiteItems.map(([k, fr, en, ar]) => `
        <label class="check visite-row ${st.items[k] ? 'done' : ''}">
          <input type="checkbox" ${st.items[k] ? 'checked' : ''} onchange="toggleVisiteItem('${k}', this.checked)">
          <span>${mfText(fr, en, ar)}</span>
        </label>
      `).join('')}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
      <button type="button" class="primary" style="margin-top:0" onclick="openForm('inspection')">${mfText('Enregistrer la visite', 'Log inspection', 'تسجيل الفحص')}</button>
      <button type="button" class="secondary" style="margin-top:0" onclick="resetVisiteChecklist()">${mfText('Tout décocher', 'Reset list', 'إعادة التصفير')}</button>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// 7. Graphiques SVG pour Mon Bilan (Donut Répartition + Sparkline Prix DH/L)
// ---------------------------------------------------------------------------
function appendStatsCharts() {
  if (page !== 'stats') return;
  const entries = (data.entries || []).filter(e => e.date.startsWith(month) && e.cost > 0);
  const buckets = [
    { key: 'fuel', label: mfText('Carburant', 'Fuel', 'الوقود'), color: '#11775d', sum: 0 },
    { key: 'maint', label: mfText('Entretien / Réparation', 'Maintenance', 'الصيانة والإصلاح'), color: '#2b7a9b', sum: 0 },
    { key: 'docs', label: mfText('Assurance / Vignette / Visite', 'Documents', 'الوثائق والضريبة'), color: '#c9821e', sum: 0 },
    { key: 'other', label: mfText('Lavage, Parking & Autres', 'Wash, Parking & Other', 'الغسيل والركن وأخرى'), color: '#7b68b8', sum: 0 }
  ];
  for (const e of entries) {
    if (e.type === 'fuel') buckets[0].sum += e.cost;
    else if (['insurance', 'vignette', 'inspection'].includes(e.type)) buckets[2].sum += e.cost;
    else if (['oil', 'tires', 'repair', 'electrical', 'distribution', 'brakes', 'battery', 'airfilter', 'fuelfilter', 'cabinfilter', 'rotation', 'alignment'].includes(e.type)) buckets[1].sum += e.cost;
    else buckets[3].sum += e.cost;
  }
  const grandTotal = buckets.reduce((a, b) => a + b.sum, 0);

  let donutHtml = '';
  if (grandTotal > 0) {
    const r = 42, circ = 2 * Math.PI * r;
    let offset = 0;
    const slices = buckets.filter(b => b.sum > 0).map(b => {
      const frac = b.sum / grandTotal;
      const len = frac * circ;
      const svg = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${b.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 60 60)"/>`;
      offset += len;
      return svg;
    }).join('');
    donutHtml = `
      <section class="card chart-card" style="margin-top:16px">
        <h3 style="margin-bottom:12px">${mfText('Répartition visuelle du mois', 'Visual monthly breakdown', 'التوزيع البصري لمصاريف الشهر')}</h3>
        <div class="donut-wrap">
          <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="18"/>
            ${slices}
            <text x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${n(grandTotal, 0)}</text>
            <text x="60" y="71" text-anchor="middle" font-size="9" fill="var(--muted)">DH</text>
          </svg>
          <div class="donut-legend">
            ${buckets.filter(b => b.sum > 0).map(b => `
              <div class="donut-legend-row">
                <span class="donut-dot" style="background:${b.color}"></span>
                <span class="donut-label">${b.label}</span>
                <b>${Math.round((b.sum / grandTotal) * 100)}%</b>
              </div>
            `).join('')}
          </div>
        </div>
      </section>`;
  }

  // Fuel unit price sparkline (last 10 fill-ups with known liters)
  const fuelPts = L.sorted(data).filter(e => e.type === 'fuel' && e.liters > 0 && e.cost > 0).slice(-10).map(e => ({ date: e.date, price: e.cost / e.liters }));
  let sparkHtml = '';
  if (fuelPts.length >= 2) {
    const prices = fuelPts.map(p => p.price);
    const minP = Math.min(...prices), maxP = Math.max(...prices), span = Math.max(0.2, maxP - minP);
    const W = 280, H = 76, padX = 10, padY = 12;
    const coords = fuelPts.map((pt, i) => {
      const x = padX + (i / (fuelPts.length - 1)) * (W - padX * 2);
      const y = H - padY - ((pt.price - minP) / span) * (H - padY * 2);
      return [x, y, pt];
    });
    const pathD = coords.map(([x, y], i) => (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
    const areaD = pathD + ` L${coords[coords.length - 1][0].toFixed(1)},${H - 4} L${coords[0][0].toFixed(1)},${H - 4} Z`;
    const lastPrice = prices[prices.length - 1];
    sparkHtml = `
      <section class="card chart-card" style="margin-top:14px">
        <div class="row" style="margin-bottom:8px">
          <h3>${mfText('Évolution prix du carburant (DH / L)', 'Fuel price trend (DH / L)', 'تطور ثمن الوقود (درهم / لتر)')}</h3>
          <span class="badge">${n(lastPrice, 2)} DH/L</span>
        </div>
        <svg class="sparkline-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <path d="${areaD}" fill="var(--green)" fill-opacity="0.12"/>
          <path d="${pathD}" fill="none" stroke="var(--green)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          ${coords.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="var(--green)"/>`).join('')}
        </svg>
        <div class="row muted" style="font-size:11px;margin-top:4px">
          <span>${mfText('Min', 'Min', 'الأدنى')} : ${n(minP, 2)} DH/L</span>
          <span>${mfText('Max', 'Max', 'الأقصى')} : ${n(maxP, 2)} DH/L</span>
        </div>
      </section>`;
  }

  if (donutHtml || sparkHtml) {
    const wrap = document.createElement('div');
    wrap.innerHTML = donutHtml + sparkHtml;
    const h1 = $('main')?.querySelector('h1');
    if (h1 && h1.nextElementSibling) h1.nextElementSibling.insertAdjacentElement('afterend', wrap);
    else $('main')?.appendChild(wrap);
  }
}
