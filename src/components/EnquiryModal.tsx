import { useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { Language } from '../shared/types.ts';

interface EnquiryModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  leadType: 'dealer_price' | 'installation_quote';
  productId?: number | null;
  productName?: string | null;
}

const INDIAN_STATES = [
  'Uttar Pradesh',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Madhya Pradesh',
  'Delhi NCR',
  'Haryana',
  'Punjab',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'Kerala',
  'West Bengal',
  'Bihar',
  'Jharkhand',
  'Odisha',
  'Chhattisgarh',
  'Uttarakhand',
  'Assam',
  'Other',
];

export function EnquiryModal({
  open,
  onClose,
  lang,
  leadType,
  productId = null,
  productName = null,
}: EnquiryModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Uttar Pradesh');
  const [monthlyBillInr, setMonthlyBillInr] = useState('');
  const [roofAreaSqft, setRoofAreaSqft] = useState('');
  const [systemRequirement, setSystemRequirement] = useState('3kW On-Grid');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const isDealer = leadType === 'dealer_price';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          productName,
          fullName,
          phone,
          email: email.trim() || undefined,
          city,
          state,
          monthlyBillInr: monthlyBillInr ? Number(monthlyBillInr) : null,
          roofAreaSqft: roofAreaSqft ? Number(roofAreaSqft) : null,
          systemRequirement,
          leadType,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || (lang === 'hi' ? 'कृपया सही जानकारी भरें।' : 'Please check the form details.'));
      } else {
        setSubmitted(true);
      }
    } catch {
      setError(lang === 'hi' ? 'नेटवर्क त्रुटि। पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetAndClose() {
    setSubmitted(false);
    setError('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg bg-white rounded-lg border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 bg-[#0B2545] text-white">
          <div>
            <h2 className="text-base font-semibold">
              {isDealer
                ? lang === 'hi'
                  ? 'डीलर कीमत पूछताछ'
                  : 'Check Dealer Price'
                : lang === 'hi'
                  ? 'सोलर इंस्टॉलेशन कोटेशन'
                  : 'Get Installation Quote'}
            </h2>
            {productName && (
              <p className="text-xs text-slate-200 mt-0.5 truncate max-w-[360px]">{productName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          {submitted ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#15803D] mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-900">
                {lang === 'hi' ? 'आपकी पूछताछ दर्ज हो गई है' : 'Enquiry Submitted Successfully'}
              </h3>
              <p className="text-sm text-slate-600 mt-2 max-w-sm mx-auto">
                {lang === 'hi'
                  ? 'आपका अनुरोध सुरक्षित कर लिया गया है। सत्यापित सोलर इंस्टॉलेशन पार्टनर या डीलर जल्द ही आपसे संपर्क करेंगे।'
                  : 'Your request has been saved. An authorized solar installer or dealer will reach out with a tailored quote.'}
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
              >
                {lang === 'hi' ? 'बंद करें' : 'Done'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'hi' ? 'आपका नाम' : 'Rajesh Kumar'}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'मोबाइल नंबर *' : 'Phone Number *'}
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'शहर *' : 'City *'}
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={lang === 'hi' ? 'जयपुर / लखनऊ' : 'Jaipur / Pune'}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'राज्य *' : 'State *'}
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'मासिक बिजली बिल (₹)' : 'Monthly Bill (₹)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={monthlyBillInr}
                    onChange={(e) => setMonthlyBillInr(e.target.value)}
                    placeholder="3500"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'अनुमानित छत जगह (sq.ft)' : 'Roof Area (sq.ft)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={roofAreaSqft}
                    onChange={(e) => setRoofAreaSqft(e.target.value)}
                    placeholder="400"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'आवश्यकता' : 'Requirement'}
                  </label>
                  <select
                    value={systemRequirement}
                    onChange={(e) => setSystemRequirement(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                  >
                    <option value="1kW - 2kW Home">1kW – 2kW Home</option>
                    <option value="3kW On-Grid">3kW On-Grid</option>
                    <option value="5kW Hybrid/On-Grid">5kW Hybrid / On-Grid</option>
                    <option value="10kW+ Commercial">10kW+ Commercial</option>
                    <option value="Panels / Inverter Only">Panels / Inverter Only</option>
                    <option value="Solar Water Pump">Solar Water Pump</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'अतिरिक्त विवरण' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                >
                  {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md disabled:opacity-60"
                >
                  {submitting
                    ? lang === 'hi'
                      ? 'भेजा जा रहा है...'
                      : 'Submitting...'
                    : lang === 'hi'
                      ? 'अनुरोध भेजें'
                      : 'Submit Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
