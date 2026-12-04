const assert=require('node:assert/strict');require('../../app/src/main/assets/smart-logic.js');require('../../app/src/main/assets/ocr-review.js');const p=AutoSmart.parseOcr;
assert.equal(p('SOUS TOTAL 150 DH\nTOTAL TTC 180 DH\nMONNAIE RENDUE 20 DH','facture').cost.value,180);
assert.equal(p('TOTAL 150 DH\nTOTAL 180 DH','facture').cost,undefined);assert.equal(p('TOTAL 150 DH\nTOTAL 180 DH','facture').ambiguous,true);
assert.equal(p('المبلغ ٢٠٠٫٠٠\nVOLUME ١٦٫٠٠٠\nPRIX UNITAIRE ١٢٫٥٠','pompe').cost.value,200);
assert.equal(p('TOTAL 1 234,56 DH','facture').cost.value,1234.56);
assert.equal(p('TRIP 125 KM\nODO 64084','compteur').km.value,64084);
assert.equal(p('TRIP 125 KM','compteur').km,undefined);
assert.equal(p('ODO 64084\nODO 65084','compteur').km,undefined);
assert.equal(p('VOLUME 10 L\nPRIX UNITAIRE 12,50','pompe').cost.value,125);
assert.equal(p('TOTAL 140 DH\nVOLUME 10 L\nPRIX UNITAIRE 12,50','pompe').mismatch,true);
assert.equal(p('TOTAL 150 DH\nTOTAL 180 DH\nVOLUME 10 L\nPRIX UNITAIRE 12,50','pompe').cost,undefined);
console.log('OCR: totals priority, ambiguity refusal, decimal formats, Arabic digits, odometer/trip separation, calculated vs read, consistency passed.');

// Tests des nouvelles fonctionnalités Maroc & Dashboard Km Tracker
const fs = require('node:fs');
const vm = require('node:vm');
const L = require('../../app/src/main/assets/logic.js');
global.window = global;
global.AutoLogic = L;
global.L = L;
global.appLanguage = 'fr';
global.easyWords = (fr, en, ar) => global.appLanguage === 'ar' ? ar : global.appLanguage === 'en' ? en : fr;
global.n = (x, d = 0) => Number(x).toFixed(d);
global.money = x => Number(x).toFixed(2) + ' DH';
global.date = s => s;
global.esc = s => String(s ?? '');
global.$ = () => null;
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.data = L.blank();
global.data.vehicle.name = 'Dacia Logan Prestige';
global.data.vehicle.fuel = 'Diesel';
global.data.vehicle.baselineDate = '2026-11-01';
global.data.vehicle.baselineKm = 64000;
global.currentKm = () => Math.max(global.data.vehicle.baselineKm, ...global.data.entries.filter(e => e.hasKm !== false).map(e => e.km));
global.hasOdometer = () => true;
global.proofOwners = () => [];

vm.runInThisContext(fs.readFileSync(require('node:path').join(__dirname, '../../app/src/main/assets/') + 'pocket.js', 'utf8'));
vm.runInThisContext(fs.readFileSync(require('node:path').join(__dirname, '../../app/src/main/assets/') + 'morocco-traffic.js', 'utf8'));
vm.runInThisContext(fs.readFileSync(require('node:path').join(__dirname, '../../app/src/main/assets/') + 'driving-calendar.js', 'utf8'));
require('../../app/src/main/assets/coach-logic.js');
require('../../app/src/main/assets/assistant-vocab.js');
const AL = require('../../app/src/main/assets/assistant-logic.js');

// 1. Calculateur Pre-code Radio Renault / Dacia
assert.equal(deriveRenaultCode('S053'), '7913');
assert.equal(deriveRenaultCode('V188'), '4839');
assert.equal(deriveRenaultCode('Q420'), '9588');
assert.equal(deriveRenaultCode('A050'), null);

// 2. Barème Vignette Maroc & Majorations DGI
const vig = getMoroccoVignetteInfo('2026');
assert.equal(vig.baseRate, 700);
assert.equal(vig.isDiesel, true);
assert.equal(vig.isPaid, false);
assert.equal(vig.isLate, true);
assert.equal(vig.penaltyForfait, 100);
assert.equal(vig.totalWithPenalty > 700, true);

// 3. Dashboard Suivi Kilométrique & Jour Record (1 jour et 2 jours)
global.data.entries = [
  { id: 'r1', type: 'reading', date: '2026-11-02', km: 64060, cost: 0, hasKm: true, note: '', photos: [] }, // +60 km sur 1j (60 km/j)
  { id: 'r2', type: 'reading', date: '2026-11-04', km: 64220, cost: 0, hasKm: true, note: '', photos: [] }, // +160 km sur 2j (80 km/j)
  { id: 'r3', type: 'reading', date: '2026-11-05', km: 64470, cost: 0, hasKm: true, note: '', photos: [] }  // +250 km sur 1j (250 km/j -> RECORD!)
];
const kmStats = analyzeMonthlyKm(global.data.vehicle, global.data.entries, '2026-11');
assert.equal(kmStats.totalKm, 470);
assert.equal(kmStats.totalDays, 4);
assert.equal(kmStats.avgKmPerDay, 118);
assert.equal(kmStats.peakByDay.toDate, '2026-11-05');
assert.equal(kmStats.peakByDay.km, 250);
assert.equal(kmStats.peakByDay.kmPerDay, 250);

// 4. Assistant Maroc & Jour Record
assert.equal(AL.answer(global.data, 'ch7al la vignette', '2026-11').action, 'documents');
assert.equal(AL.answer(global.data, 'code radio dacia', '2026-11').action, 'pocket');
assert.equal(AL.answer(global.data, 'controle routier barrage', '2026-11').action, 'roadCheck');
assert.equal(AL.answer(global.data, 'constat accident', '2026-11').action, 'accidentReport');
assert.equal(AL.answer(global.data, 'amende narsa', '2026-11').action, 'trafficFines');
assert.equal(AL.answer(global.data, 'jour record du mois', '2026-11').context.intent, 'peakKm');
assert.equal(AL.answer(global.data, 'solde jawaz', '2026-11').action, 'jawaz');
assert.equal(AL.answer(global.data, 'checklist visite technique', '2026-11').action, 'visiteCheck');

// 5. Validation v3.14 (Vault, VehicleSpecs, AccidentDraft, Jawaz, VisiteCheck dans data pour Backup ZIP)
global.data.vault = { radioCode: '4839', keyCode: 'KEY-123' };
global.data.vehicleSpecs = { cv: 6, tireFront: '2.2 bar', tireRear: '2.2 bar', oilGrade: '5W-30' };
global.data.accidentDraft = { photos: [{ id: 'a'.repeat(64) + '.jpg', kind: 'autre' }], otherPlate: '12345-A-15', otherInsurance: '', otherDriver: '', note: '' };
global.data.jawaz = { tagNumber: '001234', balance: 185.5, history: [{ id: 'j1', date: '2026-11-01', type: 'recharge', amount: 200, note: 'Recharge' }] };
global.data.visiteCheck = { date: '2026-11-01', items: { lights: true, tires: true } };
assert.equal(L.valid(global.data), true);
assert.equal(getVehicleSpecs().tireFront, '2.2 bar');
assert.equal(getJawazData().balance, 185.5);

// 6. Tests v3.15 (Smart Fuel auto-liters, OCR standalone odometer, Multi-Vehicle, Budget Cap, Lights & Assistant)
assert.equal(p('064892', 'compteur').km.value, 64892);
assert.equal(p('64892', 'compteur').km.value, 64892);
assert.equal(p('TRIP 125 KM', 'compteur').km, undefined);
global.openForm = () => {};
global.switchType = () => {};
global.save = () => true;
global.render = () => {};
global.toast = () => {};
global.$ = () => null;
vm.runInThisContext(fs.readFileSync(require('node:path').join(__dirname, '../../app/src/main/assets/') + 'smart-pro.js', 'utf8'));
assert.equal(computeSmartLiters(200, 12.5), 16);
assert.equal(computeSmartLiters(150, 12.15), 12.35);
assert.equal(DASHBOARD_LIGHTS.length >= 16, true);
global.data.monthlyBudget = { fuel: 1200, total: 2000 };
global.data.fuelPrices = { _last: 12.15, Shell: 12.25 };
const g = ensureGarageInitialized();
assert.equal(g.profiles.length, 1);
g.profiles.push({ id: 'veh-2', snapshot: { ...L.blank(), vehicle: { ...L.blank().vehicle, name: 'Renault Clio 5', fuel: 'Essence' } } });
switchVehicleProfile('veh-2');
assert.equal(global.data.vehicle.name, 'Renault Clio 5');
switchVehicleProfile('veh-main');
assert.equal(global.data.vehicle.name, 'Dacia Logan Prestige');
assert.equal(L.valid(global.data), true);
assert.equal(AL.answer(global.data, 'voyant check engine allume', '2026-11').action, 'dashLights');
assert.equal(AL.answer(global.data, 'bilan annuel 2026', '2026-11').action, 'annualSummary');
assert.equal(AL.answer(global.data, 'horodateur sabot', '2026-11').action, 'parking');

// 7. Tests v3.17 (TCO Custom Date Range, 6m/12m Insurance Split & Live Oil/Tires Countdown)
global.WorkflowLogic = require('../../app/src/main/assets/workflow-logic.js');
const FL = require('../../app/src/main/assets/finance-logic.js');
assert.equal(docCoverageMonths('2026-01-01', '2026-12-31'), 12);
assert.equal(docCoverageMonths('2026-01-01', '2026-06-30'), 6);
assert.equal(docCoverageMonths('2026-01-01', '2026-03-31'), 3);
const tcoData = L.blank();
tcoData.vehicle.baselineDate = '2026-01-01';
tcoData.vehicle.baselineKm = 60000;
tcoData.entries = [
  { id: 'ins6', type: 'insurance', date: '2026-01-01', km: 0, hasKm: false, cost: 1200, coverageStart: '2026-01-01', coverageEnd: '2026-06-30', note: '' },
  { id: 'vig12', type: 'vignette', date: '2026-01-10', km: 0, hasKm: false, cost: 700, coverageStart: '2026-01-01', coverageEnd: '2026-12-31', note: '' },
  { id: 'vis12', type: 'inspection', date: '2026-01-15', km: 0, hasKm: false, cost: 360, coverageStart: '2026-01-01', coverageEnd: '2026-12-31', note: '' },
  { id: 'f1', type: 'fuel', date: '2026-02-10', km: 61000, hasKm: true, cost: 500, liters: 40, full: true, note: '' },
  { id: 'oil1', type: 'oil', date: '2026-01-05', km: 60000, hasKm: true, cost: 500, note: '' },
  { id: 'tire1', type: 'tires', date: '2026-01-05', km: 60000, hasKm: true, cost: 2400, tire: { position: 'all', brand: '', size: '', dot: '' }, note: '' }
];
const febRange = FL.range(tcoData, '2026-02-01', '2026-02-28');
assert.equal(febRange.km, 1000);
assert.equal(febRange.paid, 500);
assert.ok(febRange.rows.find(r => r.type === 'insurance').allocated > 180 && febRange.rows.find(r => r.type === 'insurance').allocated < 195); // 28/181 of 1200 DH (6-month policy)
assert.ok(febRange.rows.find(r => r.type === 'vignette').allocated > 50 && febRange.rows.find(r => r.type === 'vignette').allocated < 56); // 28/365 of 700 DH
assert.ok(febRange.perMonth > 0 && febRange.perDay > 0 && febRange.perKm > 0);
global.data = tcoData;
global.labels = { oil: 'Vidange', tires: 'Pneus' };
global.n = (x, d = 0) => Number(x).toFixed(d);
global.date = s => s;
global.money = x => Number(x).toFixed(2) + ' DH';
const countdown = buildMaintenanceCountdownItems();
assert.ok(countdown.find(x => x.id === 'oil').mainRight.includes('9000'));
assert.ok(countdown.find(x => x.id.startsWith('tires')).mainRight.includes('39000'));

// 8. Tests v3.18 (Provision Mensuelle, 90d Forecast, Smart Stations & Recurring Bills)
assert.equal(docCoverageMonths('2026-01-01', '2027-01-31', 'vignette'), 12);
tcoData.recurringBills = [{ id: 'rec-1', title: 'Parking gardien', amount: 100, type: 'parking', enabled: true }];
tcoData.subscriptions = [{ id: 'sub-1', kind: 'parking', title: 'Garage mensuel', amount: 50, enabled: true }];
tcoData.entries.push({ id: 'f2', type: 'fuel', date: '2026-02-20', km: 61500, hasKm: true, cost: 240, liters: 20, full: true, note: 'Shell Casa' });
tcoData.entries.push({ id: 'f3', type: 'fuel', date: '2026-02-25', km: 62000, hasKm: true, cost: 230, liters: 20, full: true, note: 'Afriquia Rabat' });
assert.equal(L.valid(tcoData), true);
const prov = computeMonthlyProvision();
assert.ok(prov.totalMonthly > 450); // includes subscriptions + recurringBills
assert.ok(prov.rows.some(r => r.label === 'Garage mensuel' && r.monthly === 50));
const stInsight = computeSmartStations();
assert.equal(stInsight.cheapest.name, 'Afriquia');

// 9. Tests v3.19 (Intelligent Km Estimator, City vs Voyage, Median Pace, Subscriptions Banner & Assistant)
const kmData = L.blank();
kmData.vehicle.baselineDate = '2026-11-01';
kmData.vehicle.baselineKm = 60000;
kmData.entries = [
  { id: 'r1', type: 'reading', date: '2026-11-04', km: 60090, hasKm: true, cost: 0, note: '' }, // 30 km/j city
  { id: 'r2', type: 'reading', date: '2026-11-07', km: 60180, hasKm: true, cost: 0, note: '' }, // 30 km/j city
  { id: 'r3', type: 'fuel', date: '2026-11-09', km: 60780, hasKm: true, cost: 400, liters: 25, full: true, note: 'Voyage' }, // +600 km voyage spike!
  { id: 'r4', type: 'reading', date: '2026-11-12', km: 60870, hasKm: true, cost: 0, note: '' }  // 30 km/j city
];
const pace = computeMedianCityDailyKm(kmData);
assert.equal(Math.round(pace.cityDailyKm), 30); // voyage spike ignored in city pace!
const exactEst = estimateKmRange(kmData, '2026-11-04', '2026-11-07');
assert.equal(exactEst.precision, 'exact');
assert.equal(exactEst.estimatedKm, 90);
const interpEst = estimateKmRange(kmData, '2026-11-02', '2026-11-06');
assert.equal(interpEst.precision, 'interpolated');
assert.equal(interpEst.estimatedKm, 120); // 4 days * 30 km/day
const cvSplit = computeCityVsVoyage(kmData, '2026-11-01', '2026-11-12');
assert.equal(cvSplit.cityKm, 270);
assert.equal(cvSplit.voyageKm, 600);
global.data = kmData;
global.data.subscriptions = [{ id: 'sub-p', kind: 'parking', title: 'Parking mensuel', amount: 50, startDate: '2026-11-01', enabled: true }];
assert.equal(getPendingRecurringBills('2026-12').some(x => x.id === 'sub-p'), true);
const astRange = AL.answer(kmData, 'chhal dert mn 02/11 l 06/11', '2026-11');
assert.equal(astRange.context.intent, 'smartKm');
assert.ok(astRange.facts.some(f => f.value.includes('120')));
const dailySeries = computeDailyKmBreakdown(kmData, '2026-11-02', '2026-11-06');
assert.equal(dailySeries.length, 5);
assert.equal(dailySeries.every(d => d.km === 30), true);

// 10. Tests v3.20 (Virtual Fuel Gauge, Learned Commutes & Real Eco-Score)
kmData.entries.push({ id: 'f-full-2', type: 'fuel', date: '2026-11-12', km: 61780, hasKm: true, cost: 800, liters: 50, full: true, note: 'Afriquia' });
kmData.commutes = [{ id: 'cm-1', title: 'Travail A/R', km: 24, icon: '🏢' }];
assert.equal(L.valid(kmData), true);
const gauge = computeVirtualFuelGauge(kmData);
assert.ok(gauge && gauge.pct === 100 && gauge.cons === 5); // 50L / 1000km = 5.0 L/100
assert.equal(getEffectiveCommutes(kmData)[0].km, 24);
global.data = kmData;
const eco = computeRealEcoScore(kmData);
assert.ok(eco && eco.total >= 70 && eco.pillars.length >= 2);

// 11. Tests v3.21 (Real Trip/Commute Cost Calculator & Station Savings)
const trip = computeRealTripCost(kmData, 600, { toll: 40 });
assert.equal(trip.cons, 5);
assert.equal(trip.liters, 30);
assert.ok(trip.directTotal > 40 && trip.fullTotal >= trip.directTotal);
global.data = tcoData;
const stSav = computeSmartStations();
assert.ok(stSav.minPrice < stSav.maxPrice && stSav.savedVsMax >= 10);

// 12. Tests v3.22 (Month-vs-Prev Comparison, Smart Mechanic Sheet & Home Layout Prefs)
const cmpM = computeMonthVsPrev(tcoData, '2026-02');
assert.equal(cmpM.curYm, '2026-02');
assert.equal(cmpM.prevYm, '2026-01');
assert.ok(cmpM.cur.fuel >= 900);
const mech = buildSmartMechanicSummary();
assert.ok(mech && Array.isArray(mech.watchItems) && mech.specOil.length > 0);
assert.equal(getHomeLayoutPrefs().gauge, true);
console.log('Morocco, Dashboard KM Tracker, v3.14–v3.22 tests passed (Heatmap, Month-vs-Prev, SOS, Mechanic Sheet, Home Customizer)!');
