'use strict';
let financeAnnual = false;
let financeMode = 'month'; // 'month' | '3m' | 'year' | 'all' | 'custom'
let financeCustomStart = '';
let financeCustomEnd = '';

function ft(fr, en, ar) {
  return window.appLanguage === 'ar' ? ar : window.appLanguage === 'en' ? en : fr;
}

function financePdf(period) {
  if (window.Android?.exportReport) Android.exportReport(period);
  else toast(ft('Le rapport PDF est disponible dans l’APK Android.', 'PDF report is available in the Android APK.', 'تقرير PDF متوفر في نسخة أندرويد.'));
}

function computeFinanceView() {
  const today = L.day();
  if (financeMode === 'year') {
    financeAnnual = true;
    const s = FinanceLogic.summary(data, month.slice(0, 4));
    const days = Math.max(1, L.days(s.start, s.end < today ? s.end : today));
    const months = Math.max(1, days / 30.4375);
    return { ...s, days, months, perDay: s.allocated / days, perMonth: s.allocated / months, perKm: s.km > 0 ? s.allocated / s.km : null, pdfPeriod: s.period };
  }
  if (financeMode === 'month') {
    financeAnnual = false;
    const s = FinanceLogic.summary(data, month);
    const days = Math.max(1, L.days(s.start, s.end));
    return { ...s, days, months: 1, perDay: s.allocated / days, perMonth: s.allocated, perKm: s.km > 0 ? s.allocated / s.km : null, pdfPeriod: s.period };
  }
  if (financeMode === '3m') {
    const start = L.addMonths(today, -3);
    const r = FinanceLogic.range(data, start, today);
    return { ...r, segments: [], pdfPeriod: null };
  }
  if (financeMode === 'all') {
    const dates = [
      ...(data.vehicle?.baselineDate ? [data.vehicle.baselineDate] : []),
      ...(data.entries || []).map(e => e.date)
    ].filter(x => L.isDate(x)).sort();
    const start = dates[0] || today;
    const r = FinanceLogic.range(data, start, today >= start ? today : start);
    return { ...r, segments: [], pdfPeriod: null };
  }
  // Custom date range (Du ... au ...)
  if (!L.isDate(financeCustomEnd)) financeCustomEnd = today;
  if (!L.isDate(financeCustomStart) || financeCustomStart > financeCustomEnd) {
    financeCustomStart = L.addMonths(financeCustomEnd, -1);
  }
  const r = FinanceLogic.range(data, financeCustomStart, financeCustomEnd);
  return { ...r, segments: [], pdfPeriod: null };
}

function buildFinanceDonut(rows) {
  const buckets = [
    { key: 'usage', label: ft('Carburant & Usage', 'Fuel & Usage', 'المازوط والاستعمال'), color: '#11775d', sum: 0 },
    { key: 'maint', label: ft('Entretien & Pneus', 'Maintenance & Tires', 'الفيدانج، الرويض والإصلاح'), color: '#2b7a9b', sum: 0 },
    { key: 'fixed', label: ft('Fixes & Légaux (÷6/12m)', 'Fixed & Legal (÷6/12m)', 'الثابتة والقانونية (مقسّمة)'), color: '#c9821e', sum: 0 },
    { key: 'other', label: ft('Autres dépenses', 'Other expenses', 'مصاريف أخرى'), color: '#7b68b8', sum: 0 }
  ];
  for (const r of rows) {
    const val = r.allocated > 0 ? r.allocated : r.paid;
    if (!val) continue;
    if (['fuel', 'wash', 'parking'].includes(r.type)) buckets[0].sum += val;
    else if (['insurance', 'vignette', 'inspection', 'subscription'].includes(r.type)) buckets[2].sum += val;
    else if (['oil', 'tires', 'repair', 'electrical', 'distribution', 'brakes', 'battery', 'airfilter', 'fuelfilter', 'cabinfilter', 'rotation', 'alignment'].includes(r.type)) buckets[1].sum += val;
    else buckets[3].sum += val;
  }
  const total = buckets.reduce((a, b) => a + b.sum, 0);
  if (total <= 0) return '';
  const r = 42, circ = 2 * Math.PI * r;
  let offset = 0;
  const slices = buckets.filter(b => b.sum > 0).map(b => {
    const len = (b.sum / total) * circ;
    const svg = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${b.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 60 60)"/>`;
    offset += len;
    return svg;
  }).join('');
  return `
    <section class="card chart-card" style="margin-top:14px">
      <h3 style="margin-bottom:12px">📊 ${ft('Fixes vs Variables (Répartition réelle)', 'Fixed vs Variable Breakdown', 'توزيع المصاريف (الثابتة مقابل المتغيرة)')}</h3>
      <div class="donut-wrap">
        <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
          <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="18"/>
          ${slices}
          <text x="60" y="57" text-anchor="middle" font-size="12.5" font-weight="700" fill="currentColor">${n(total, 0)}</text>
          <text x="60" y="71" text-anchor="middle" font-size="9" fill="var(--muted)">DH</text>
        </svg>
        <div class="donut-legend">
          ${buckets.filter(b => b.sum > 0).map(b => `
            <div class="donut-legend-row">
              <span class="donut-dot" style="background:${b.color}"></span>
              <span class="donut-label">${b.label}</span>
              <b>${money(b.sum)} <small class="muted">(${Math.round((b.sum / total) * 100)}%)</small></b>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderFinance() {
  if (page !== 'stats' || needsSetup()) return;
  const receipt = $('main').querySelector('.saved-receipt');
  if (receipt) receipt.remove();
  const s = computeFinanceView();
  const main = $('main');
  const old = document.createElement('details');
  main.querySelectorAll('.month').forEach(e => e.remove());
  old.className = 'card form-disclosure';
  old.style.marginTop = '14px';
  old.innerHTML = `<summary>${ft('Consommation & analyses complémentaires', 'Consumption & detailed analytics', 'الاستهلاك وتحليلات إضافية')}</summary>`;
  while (main.firstChild) old.appendChild(main.firstChild);

  const periodTabs = [
    ['month', ft('Ce mois', 'Month', 'هاد الشهر')],
    ['3m', ft('3 mois', '3 months', '3 شهور')],
    ['year', ft('Année', 'Year', 'هاد العام')],
    ['all', ft('Depuis le début', 'All time', 'من البداية')],
    ['custom', ft('Période libre', 'Custom', 'فترة محددة')]
  ];

  main.innerHTML = `
    <div class="eyebrow">${ft('GESTION TOTALE · COÛT RÉEL', 'TOTAL CAR COST · TCO', 'التدبير الشامل · التكلفة الحقيقية')}</div>
    <h1>${ft('Combien me coûte ma voiture ?', 'How much does my car cost?', 'شحال كتقام عليا طوموبيلي؟')}</h1>

    <div class="filter" style="margin-bottom:12px">
      ${periodTabs.map(([k, lbl]) => `<button class="${financeMode === k ? 'selected' : ''}" onclick="financeMode='${k}';render()">${lbl}</button>`).join('')}
    </div>

    ${(financeMode === 'month' || financeMode === 'year') ? monthPicker() : ''}
    ${financeMode === 'custom' ? `
      <div class="card" style="margin-bottom:14px">
        <div class="fields">
          <div>${field('finCustomStart', ft('Du', 'From', 'من تاريخ'), 'date', s.start, `max="${L.day()}"`)}</div>
          <div>${field('finCustomEnd', ft('Au', 'To', 'إلى تاريخ'), 'date', s.end, `max="${L.day()}"`)}</div>
        </div>
        <button type="button" class="primary" style="margin-top:12px" onclick="financeCustomStart=$('finCustomStart').value;financeCustomEnd=$('finCustomEnd').value;if(financeCustomStart>financeCustomEnd){toast('${ft('La date de début doit précéder la fin.', 'Start date must be before end date.', 'تاريخ البداية خاصو يكون قبل النهاية.')}');return;}render()">${ft('Calculer cette période', 'Calculate period', 'حساب هاد الفترة')}</button>
      </div>
    ` : ''}

    <div class="tco-hero">
      <small>${date(s.start)} → ${date(s.end)} (${s.days} ${ft('jours', 'days', 'يوم')})</small>
      <div class="tco-main-split">
        <div>
          <span class="tco-label">${ft('Coût réel (avec Assurance/Visite ÷ 6 ou 12 mois)', 'True cost (Insurance/Tax split monthly)', 'التكلفة الحقيقية (التأمين والوثائق مقسّمين)')}</span>
          <strong>${money(s.allocated)}</strong>
        </div>
        <div class="tco-sub-paid">
          <span>${ft('Payé cash sur la période', 'Cash paid in period', 'اللي تخلّص كاش فالفترة')}</span>
          <b>${money(s.paid)}</b>
        </div>
      </div>
    </div>

    <div class="grid" style="margin-top:12px;margin-bottom:12px">
      <div class="card metric">
        <small class="muted">${ft('Coût réel / mois', 'Real cost / month', 'المعدل بالشهر')}</small>
        <strong>${money(s.perMonth)}</strong>
      </div>
      <div class="card metric">
        <small class="muted">${ft('Coût réel / jour', 'Real cost / day', 'المعدل بالنهار')}</small>
        <strong>${money(s.perDay)}</strong>
      </div>
      <div class="card metric">
        <small class="muted">${ft('Coût / kilomètre', 'Cost / km', 'التكلفة للكيلومتر')}</small>
        <strong>${s.perKm !== null ? n(s.perKm, 2) + ' <span>DH/km</span>' : '—'}</strong>
      </div>
      <div class="card metric">
        <small class="muted">${ft('Distance parcourue', 'Distance driven', 'المسافة المقطوعة')}</small>
        <strong>${s.km > 0 ? n(s.km) + ' <span>km</span>' : '—'}</strong>
      </div>
    </div>

    ${buildFinanceDonut(s.rows)}

    ${typeof renderSmartKmCard === 'function' ? renderSmartKmCard() : ''}
    ${typeof renderMonthlyHeatmapCard === 'function' ? renderMonthlyHeatmapCard(s.start.slice(0, 7)) : ''}
    ${typeof renderMonthVsPrevCard === 'function' ? renderMonthVsPrevCard(s.end.slice(0, 7)) : ''}
    ${typeof renderCityVsVoyageCard === 'function' ? renderCityVsVoyageCard(s.start, s.end) : ''}
    ${typeof renderMonthlyProvisionCard === 'function' ? renderMonthlyProvisionCard() : ''}
    ${typeof renderUpcoming90DaysCard === 'function' ? renderUpcoming90DaysCard() : ''}
    ${typeof renderSmartStationInsight === 'function' ? renderSmartStationInsight() : ''}

    <div class="quick" style="grid-template-columns:repeat(${s.pdfPeriod ? 3 : 2},minmax(0,1fr));gap:8px;margin-top:14px">
      ${s.pdfPeriod ? `<button type="button" class="secondary" style="margin-top:0;text-align:center;min-width:0;padding:10px 6px" onclick="financePdf('${s.pdfPeriod}')">📄 PDF</button>` : ''}
      <button type="button" class="secondary" style="margin-top:0;text-align:center;min-width:0;padding:10px 6px" onclick="exportRangeCsv('${s.start}','${s.end}')">📊 Excel</button>
      <button type="button" class="primary btn-whatsapp" style="margin-top:0;text-align:center;min-width:0;padding:10px 6px" onclick="shareTcoWhatsApp({start:'${s.start}',end:'${s.end}',allocated:${s.allocated},paid:${s.paid},perMonth:${s.perMonth},perDay:${s.perDay},km:${s.km},perKm:${s.perKm === null ? 'null' : s.perKm}})">💬 WhatsApp</button>
    </div>

    <h2 style="margin-top:22px">${ft('Détail par catégorie', 'Breakdown by category', 'التفاصيل حسب الفئة')}</h2>
    ${s.rows.map(r => `
      <details class="card" style="margin-top:10px">
        <summary>
          <b>${esc(labels[r.type] || r.type)}</b>
          <p class="muted">${ft('Payé', 'Paid', 'مؤدّى')} : ${money(r.paid)} · ${ft('Coût réparti', 'Prorated', 'التكلفة المقسّمة')} : <b>${money(r.allocated)}</b></p>
        </summary>
        <div class="row"><span>${ft('Total réellement payé', 'Total paid', 'المجموع المؤدى')}</span><b>${money(r.paid)}</b></div>
        <div class="row"><span>${ft('Part imputée à la période', 'Period share', 'النصيب ديال هاد الفترة')}</span><b>${money(r.allocated)}</b></div>
        ${[...new Set([...r.entries, ...r.sources])].map(id => {
          const e = data.entries.find(x => x.id === id);
          if (!e) return '';
          const mSpan = e.coverageStart && e.coverageEnd && typeof docCoverageMonths === 'function' ? docCoverageMonths(e.coverageStart, e.coverageEnd, e.type) : null;
          return `
            <div class="plan">
              <div class="row"><span>${date(e.date)}</span><b>${money(e.cost)}</b></div>
              ${mSpan ? `<small class="val-green">÷ ${mSpan} ${ft('mois', 'mo', 'شهر')} = ${money(e.cost / mSpan)} / ${ft('mois', 'mo', 'شهر')}</small>` : ''}
              ${e.note ? `<p data-user-text>${esc(e.note)}</p>` : ''}
              ${e.serviceLines?.length ? e.serviceLines.map(x => `<p><span data-user-text>${esc(x.name)}</span> · ${n(x.quantity, 2)} × ${money(x.unitPrice)}</p>`).join('') : ''}
              ${e.trace?.breakdown ? `<p>${ft('Main-d’œuvre', 'Labour', 'اليد العاملة')} : ${money(e.trace.labor)} · ${ft('Autres frais', 'Other fees', 'مصاريف أخرى')} : ${money(e.trace.fees)}</p>` : ''}
              ${e.coverageStart ? `<p class="muted">${date(e.coverageStart)} → ${date(e.coverageEnd)}</p>` : ''}
              <button class="link" onclick="openForm('${e.type}','${e.id}')">${ft('Voir / modifier', 'View / edit', 'تعديل')}</button>
              ${e.photos?.length ? `<button class="link" onclick="openProof('entry','${e.id}',0)">${ft('Voir les photos', 'View photos', 'الصور')}</button>` : ''}
            </div>`;
        }).join('')}
      </details>
    `).join('') || `<div class="card empty" style="margin-top:10px">${ft('Aucune dépense enregistrée pour cette période.', 'No expenses logged in this period.', 'ما كاين حتى مصروف فهاد الفترة.')}</div>`}

    ${typeof renderMaintenanceCountdownBoard === 'function' ? renderMaintenanceCountdownBoard(false) : ''}
  `;

  main.appendChild(old);
  if (receipt) main.prepend(receipt);
}
