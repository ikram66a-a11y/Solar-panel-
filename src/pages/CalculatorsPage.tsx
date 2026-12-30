import { useState } from 'react';
import { formatInr } from '../lib/i18n.ts';
import type { Language } from '../shared/types.ts';

interface CalculatorsPageProps {
  lang: Language;
  onOpenQuote: (reqName: string) => void;
}

type CalcTab = 'size' | 'bill' | 'panels' | 'generation' | 'battery' | 'cost';

export function CalculatorsPage({ lang, onOpenQuote }: CalculatorsPageProps) {
  const [tab, setTab] = useState<CalcTab>('size');

  // Shared & per-calculator states
  const [monthlyBill, setMonthlyBill] = useState(4000);
  const [tariff, setTariff] = useState(7.5);
  const [sunHours, setSunHours] = useState(4.5);
  const [systemEfficiency, setSystemEfficiency] = useState(0.8);

  const [targetKw, setTargetKw] = useState(3);
  const [panelWatt, setPanelWatt] = useState(550);

  const [loadWatts, setLoadWatts] = useState(500);
  const [backupHours, setBackupHours] = useState(4);
  const [batteryType, setBatteryType] = useState<'tubular' | 'lifepo4'>('tubular');
  const [inverterEff, setInverterEff] = useState(0.88);
  const [batteryVoltage, setBatteryVoltage] = useState(24);

  const [costSystemType, setCostSystemType] = useState<'on_grid' | 'hybrid' | 'off_grid'>('on_grid');

  // 1. System Size Calculator
  const monthlyUnits = monthlyBill / Math.max(1, tariff);
  const dailyUnits = monthlyUnits / 30;
  const requiredKw = dailyUnits / Math.max(1, sunHours * systemEfficiency);
  const roundedKw = Math.max(1, Math.ceil(requiredKw * 2) / 2);

  // 2. Monthly Electricity Bill Calculator (Offset)
  const estGenPerMonthFromTarget = targetKw * sunHours * systemEfficiency * 30;
  const estMonthlySavings = Math.min(monthlyBill, estGenPerMonthFromTarget * tariff);
  const estRemainingBill = Math.max(0, monthlyBill - estMonthlySavings);

  // 3. Solar Panel Quantity Calculator
  const panelCount = Math.ceil((targetKw * 1000) / Math.max(100, panelWatt));
  const totalDcWp = panelCount * panelWatt;
  const estRoofSqft = Math.round(panelCount * 28); // ~28 sq.ft incl. tilt spacing per large module

  // 4. Solar Generation Calculator
  const genDaily = targetKw * sunHours * systemEfficiency;
  const genMonthly = genDaily * 30;
  const genAnnual = genDaily * 330; // conservative 330 effective sunny days/year factor

  // 5. Battery Backup Calculator
  const dod = batteryType === 'lifepo4' ? 0.85 : 0.5;
  const neededWhLoad = loadWatts * backupHours;
  const neededBatteryWh = neededWhLoad / (inverterEff * dod);
  const neededAh = Math.ceil(neededBatteryWh / batteryVoltage);

  // 6. Solar System Cost Calculator
  const perKwRate =
    costSystemType === 'on_grid'
      ? targetKw <= 3
        ? 62000
        : 55000
      : costSystemType === 'hybrid'
        ? 78000
        : 70000;
  const grossCost = targetKw * perKwRate;
  const centralSubsidy =
    costSystemType === 'on_grid'
      ? targetKw >= 3
        ? 78000
        : targetKw >= 2
          ? 60000
          : 30000
      : 0;
  const netCost = Math.max(0, grossCost - centralSubsidy);
  const estPaybackYears =
    estMonthlySavings > 0 ? netCost / (estMonthlySavings * 12) : 0;

  const tabs: Array<{ id: CalcTab; hi: string; en: string }> = [
    { id: 'size', hi: 'सिस्टम आकार', en: 'System Size' },
    { id: 'bill', hi: 'बिजली बिल बचत', en: 'Monthly Bill' },
    { id: 'panels', hi: 'पैनल संख्या', en: 'Panel Quantity' },
    { id: 'generation', hi: 'बिजली उत्पादन', en: 'Generation' },
    { id: 'battery', hi: 'बैटरी बैकअप', en: 'Battery Backup' },
    { id: 'cost', hi: 'सिस्टम लागत', en: 'System Cost' },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
          {lang === 'hi'
            ? 'इंटरएक्टिव सोलर कैलकुलेटर (6 टूल्स)'
            : 'Interactive Solar Calculators'}
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          {lang === 'hi'
            ? 'सिस्टम आकार, पैनल गिनती, उत्पादन, बैटरी बैकअप और अनुमानित लागत की पारदर्शी गणना करें।'
            : 'Estimate rooftop capacity, savings, panel counts, generation, battery storage, and benchmark costs with transparent formulas.'}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto no-scrollbar">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-white text-[#0B2545] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'hi' ? item.hi : item.en}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B2545]">
            {lang === 'hi' ? 'अपना विवरण दर्ज करें' : 'Input Parameters'}
          </h2>

          {(tab === 'size' || tab === 'bill') && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'hi' ? 'औसत मासिक बिजली बिल (₹)' : 'Average Monthly Electricity Bill (₹)'}
                </label>
                <input
                  type="number"
                  min="200"
                  max="500000"
                  value={monthlyBill}
                  onChange={(e) => setMonthlyBill(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'hi' ? 'औसत बिजली दर (₹ प्रति यूनिट / kWh)' : 'Electricity Tariff (₹ / kWh unit)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="25"
                  step="0.5"
                  value={tariff}
                  onChange={(e) => setTariff(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                />
              </div>
            </>
          )}

          {(tab === 'bill' || tab === 'panels' || tab === 'generation' || tab === 'cost') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'hi' ? 'सोलर सिस्टम क्षमता (kW)' : 'System Size (kW)'}
              </label>
              <input
                type="number"
                min="1"
                max="100"
                step="0.5"
                value={targetKw}
                onChange={(e) => setTargetKw(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
              />
            </div>
          )}

          {tab === 'panels' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'hi' ? 'पैनल वाट क्षमता (Wp)' : 'Single Panel Wattage (Wp)'}
              </label>
              <select
                value={panelWatt}
                onChange={(e) => setPanelWatt(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white tabular-nums"
              >
                <option value={440}>440W</option>
                <option value={540}>540W Mono PERC</option>
                <option value={550}>550W Bifacial / Mono PERC</option>
                <option value={580}>580W N-Type TOPCon</option>
                <option value={600}>600W N-Type TOPCon</option>
              </select>
            </div>
          )}

          {(tab === 'size' || tab === 'bill' || tab === 'generation') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'hi' ? 'औसत धूप (घंटे/दिन)' : 'Peak Sun Hours / day'}
                </label>
                <input
                  type="number"
                  min="2"
                  max="7"
                  step="0.1"
                  value={sunHours}
                  onChange={(e) => setSunHours(Number(e.target.value) || 4)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'hi' ? 'प्रदर्शन अनुपात (PR)' : 'Performance Ratio (PR)'}
                </label>
                <input
                  type="number"
                  min="0.6"
                  max="0.92"
                  step="0.02"
                  value={systemEfficiency}
                  onChange={(e) => setSystemEfficiency(Number(e.target.value) || 0.8)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                />
              </div>
            </div>
          )}

          {tab === 'battery' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'hi' ? 'औसत लोड (Watts)' : 'Connected Load (Watts)'}
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="15000"
                    value={loadWatts}
                    onChange={(e) => setLoadWatts(Number(e.target.value) || 100)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'hi' ? 'बैकअप समय (घंटे)' : 'Backup Hours'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    step="0.5"
                    value={backupHours}
                    onChange={(e) => setBackupHours(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'hi' ? 'बैटरी प्रकार' : 'Chemistry'}
                  </label>
                  <select
                    value={batteryType}
                    onChange={(e) => setBatteryType(e.target.value as 'tubular' | 'lifepo4')}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="tubular">Tubular (50% DoD)</option>
                    <option value="lifepo4">LiFePO4 (85% DoD)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'hi' ? 'वोल्टेज' : 'Bank Voltage'}
                  </label>
                  <select
                    value={batteryVoltage}
                    onChange={(e) => setBatteryVoltage(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value={12}>12V</option>
                    <option value={24}>24V</option>
                    <option value={48}>48V</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'hi' ? 'इन्वर्टर दक्षता' : 'Inverter Eff.'}
                  </label>
                  <input
                    type="number"
                    min="0.7"
                    max="0.96"
                    step="0.02"
                    value={inverterEff}
                    onChange={(e) => setInverterEff(Number(e.target.value) || 0.88)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'cost' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'hi' ? 'सिस्टम प्रकार' : 'System Type'}
              </label>
              <select
                value={costSystemType}
                onChange={(e) => setCostSystemType(e.target.value as 'on_grid' | 'hybrid' | 'off_grid')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="on_grid">On-Grid (Net Metering)</option>
                <option value="hybrid">Hybrid (Grid + Lithium/Tubular)</option>
                <option value="off_grid">Off-Grid (Battery Backup)</option>
              </select>
            </div>
          )}
        </div>

        {/* Outputs */}
        <div className="lg:col-span-6 bg-[#0B2545] text-white rounded-lg p-6 space-y-5 tabular-nums">
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'hi' ? 'अनुमानित परिणाम' : 'Estimated Result'}
          </h2>

          {tab === 'size' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'मासिक खपत' : 'Monthly Usage'}</p>
                <p className="text-2xl font-bold mt-1">{monthlyUnits.toFixed(0)} kWh</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'दैनिक खपत' : 'Daily Usage'}</p>
                <p className="text-2xl font-bold mt-1">{dailyUnits.toFixed(1)} kWh</p>
              </div>
              <div className="col-span-2 bg-white/15 rounded-md p-5">
                <p className="text-xs text-slate-200">{lang === 'hi' ? 'सुझाया गया सोलर सिस्टम आकार' : 'Estimated Recommended Size'}</p>
                <p className="text-4xl font-bold text-[#4ADE80] mt-1">{roundedKw} kW</p>
              </div>
            </div>
          )}

          {tab === 'bill' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'मासिक उत्पादन' : 'Est. Monthly Output'}</p>
                <p className="text-2xl font-bold mt-1">{estGenPerMonthFromTarget.toFixed(0)} Units</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'अनुमानित मासिक बचत' : 'Est. Monthly Savings'}</p>
                <p className="text-2xl font-bold text-[#4ADE80] mt-1">{formatInr(Math.round(estMonthlySavings), lang)}</p>
              </div>
              <div className="col-span-2 bg-white/15 rounded-md p-4">
                <p className="text-xs text-slate-200">{lang === 'hi' ? 'शेष अनुमानित मासिक बिल' : 'Est. Remaining Bill (excl. fixed charges)'}</p>
                <p className="text-3xl font-bold mt-1">{formatInr(Math.round(estRemainingBill), lang)}</p>
              </div>
            </div>
          )}

          {tab === 'panels' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/15 rounded-md p-4">
                <p className="text-xs text-slate-200">{lang === 'hi' ? 'कुल पैनल संख्या' : 'Panels Needed'}</p>
                <p className="text-3xl font-bold text-[#4ADE80] mt-1">{panelCount}</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'कुल DC क्षमता' : 'Total DC Array'}</p>
                <p className="text-2xl font-bold mt-1">{(totalDcWp / 1000).toFixed(2)} kWp</p>
              </div>
              <div className="col-span-2 bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'अनुमानित छाया-मुक्त छत जगह' : 'Est. Shade-Free Roof Area'}</p>
                <p className="text-2xl font-bold mt-1">~{estRoofSqft} sq.ft</p>
              </div>
            </div>
          )}

          {tab === 'generation' && (
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'दैनिक' : 'Daily'}</p>
                <p className="text-xl font-bold mt-1">{genDaily.toFixed(1)}</p>
                <p className="text-[11px] text-slate-300">kWh</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'मासिक' : 'Monthly'}</p>
                <p className="text-xl font-bold text-[#4ADE80] mt-1">{genMonthly.toFixed(0)}</p>
                <p className="text-[11px] text-slate-300">kWh</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'वार्षिक*' : 'Annual*'}</p>
                <p className="text-xl font-bold mt-1">{genAnnual.toFixed(0)}</p>
                <p className="text-[11px] text-slate-300">kWh</p>
              </div>
            </div>
          )}

          {tab === 'battery' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/15 rounded-md p-4">
                <p className="text-xs text-slate-200">{lang === 'hi' ? 'आवश्यक बैटरी क्षमता' : 'Recommended Bank'}</p>
                <p className="text-3xl font-bold text-[#4ADE80] mt-1">
                  {neededAh} Ah @ {batteryVoltage}V
                </p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'आवश्यक ऊर्जा भंडारण' : 'Total Stored Energy'}</p>
                <p className="text-2xl font-bold mt-1">{(neededBatteryWh / 1000).toFixed(2)} kWh</p>
              </div>
            </div>
          )}

          {tab === 'cost' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'कुल अनुमानित लागत' : 'Gross Est. Cost'}</p>
                <p className="text-2xl font-bold mt-1">{formatInr(Math.round(grossCost), lang)}</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'केंद्रीय सब्सिडी मानक' : 'Benchmark Subsidy'}</p>
                <p className="text-2xl font-bold text-[#4ADE80] mt-1">{formatInr(centralSubsidy, lang)}</p>
              </div>
              <div className="bg-white/15 rounded-md p-4">
                <p className="text-xs text-slate-200">{lang === 'hi' ? 'अनुमानित शुद्ध खर्च' : 'Est. Net Cost'}</p>
                <p className="text-2xl font-bold mt-1">{formatInr(Math.round(netCost), lang)}</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">{lang === 'hi' ? 'अनुमानित वापसी अवधि' : 'Est. Payback'}</p>
                <p className="text-2xl font-bold mt-1">
                  {estPaybackYears > 0 ? `~${estPaybackYears.toFixed(1)} yrs` : '—'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenQuote(`${roundedKw}kW Calculator Enquiry`)}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors"
          >
            {lang === 'hi' ? 'इस अनुमान के लिए इंस्टॉलेशन कोटेशन लें' : 'Request Real Installation Quote'}
          </button>
        </div>
      </div>

      {/* Assumptions & Methodology */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
        <h3 className="text-sm font-bold text-[#0B2545]">
          {lang === 'hi' ? 'गणना पद्धति एवं मान्यताएं (Methodology & Assumptions)' : 'Calculation Methodology & Assumptions'}
        </h3>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>System Size:</strong> (Monthly Bill ÷ Tariff) ÷ 30 ÷ (Peak Sun Hours × Performance Ratio).
          </li>
          <li>
            <strong>Annual Generation*:</strong> Uses a conservative 330 effective sunny days/year factor to account for monsoon and haze in India.
          </li>
          <li>
            <strong>Battery Sizing:</strong> (Load Watts × Hours) ÷ (Inverter Efficiency × Depth of Discharge). Tubular assumes 50% DoD; LiFePO4 assumes 85% DoD.
          </li>
          <li>
            <strong>Subsidy Benchmark:</strong> Indicative PM Surya Ghar central benchmark (₹30,000 for 1kW, ₹60,000 for 2kW, ₹78,000 for 3kW+ on-grid residential DCR). Always verify current eligibility on pmsuryaghar.gov.in.
          </li>
        </ul>
        <p className="pt-2 font-medium text-slate-700">
          {lang === 'hi'
            ? 'अस्वीकरण: ये सभी परिणाम केवल शैक्षणिक और बजट अनुमान के लिए हैं। इन्हें गारंटीकृत उत्पादन या अंतिम कोटेशन न मानें।'
            : 'Disclaimer: Estimated outputs are indicative planning figures only and are not guaranteed performance or final binding quotes.'}
        </p>
      </section>
    </div>
  );
}
