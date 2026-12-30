export interface SpecFieldDef {
  key: string;
  labelHi: string;
  labelEn: string;
  unit?: string;
  placeholder?: string;
  type?: 'text' | 'number';
  higherIsBetter?: boolean;
  lowerIsBetter?: boolean;
}

export const CATEGORY_SPEC_FIELDS: Record<string, SpecFieldDef[]> = {
  'solar-panels': [
    { key: 'wattage', labelHi: 'क्षमता (Wattage)', labelEn: 'Wattage', unit: 'Wp', type: 'number', higherIsBetter: true },
    { key: 'panel_technology', labelHi: 'पैनल टेक्नोलॉजी', labelEn: 'Panel Technology', placeholder: 'e.g. N-Type TOPCon / Mono PERC' },
    { key: 'cell_type', labelHi: 'सेल प्रकार', labelEn: 'Cell Type', placeholder: 'e.g. 144 Half-Cut Cells' },
    { key: 'efficiency', labelHi: 'दक्षता (Efficiency)', labelEn: 'Efficiency', unit: '%', type: 'number', higherIsBetter: true },
    { key: 'vmp', labelHi: 'अधिकतम पावर वोल्टेज (Vmp)', labelEn: 'Max Power Voltage (Vmp)', unit: 'V', type: 'number' },
    { key: 'imp', labelHi: 'अधिकतम पावर करंट (Imp)', labelEn: 'Max Power Current (Imp)', unit: 'A', type: 'number' },
    { key: 'voc', labelHi: 'ओपन सर्किट वोल्टेज (Voc)', labelEn: 'Open Circuit Voltage (Voc)', unit: 'V', type: 'number' },
    { key: 'isc', labelHi: 'शॉर्ट सर्किट करंट (Isc)', labelEn: 'Short Circuit Current (Isc)', unit: 'A', type: 'number' },
    { key: 'temp_coefficient', labelHi: 'तापमान गुणांक (Temp. Coefficient)', labelEn: 'Temperature Coefficient (Pmax)', unit: '%/°C' },
    { key: 'dimensions', labelHi: 'आकार (Dimensions)', labelEn: 'Dimensions', unit: 'mm' },
    { key: 'weight', labelHi: 'वज़न (Weight)', labelEn: 'Weight', unit: 'kg', type: 'number', lowerIsBetter: true },
    { key: 'product_warranty', labelHi: 'प्रोडक्ट वारंटी', labelEn: 'Product Warranty', unit: 'Years' },
    { key: 'performance_warranty', labelHi: 'परफॉर्मेंस वारंटी', labelEn: 'Performance Warranty' },
    { key: 'face_type', labelHi: 'बाइफेशियल / मोनोफेशियल', labelEn: 'Bifacial / Monofacial' },
  ],
  'solar-inverters': [
    { key: 'rated_capacity', labelHi: 'रेटेड क्षमता (Rated Capacity)', labelEn: 'Rated Capacity', unit: 'kW' },
    { key: 'inverter_type', labelHi: 'इन्वर्टर प्रकार', labelEn: 'Inverter Type', placeholder: 'e.g. On-Grid String / Hybrid / Off-Grid' },
    { key: 'mppt_count', labelHi: 'MPPT की संख्या', labelEn: 'MPPT Count', type: 'number', higherIsBetter: true },
    { key: 'max_pv_input', labelHi: 'अधिकतम PV इनपुट', labelEn: 'Maximum PV Input', unit: 'W' },
    { key: 'input_voltage', labelHi: 'इनपुट वोल्टेज रेंज', labelEn: 'Input Voltage Range', unit: 'V' },
    { key: 'output_voltage', labelHi: 'आउटपुट वोल्टेज', labelEn: 'Output Voltage', unit: 'V' },
    { key: 'efficiency', labelHi: 'दक्षता (Max Efficiency)', labelEn: 'Efficiency', unit: '%', type: 'number', higherIsBetter: true },
    { key: 'battery_compatibility', labelHi: 'बैटरी संगतता', labelEn: 'Battery Compatibility' },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
    { key: 'ip_rating', labelHi: 'सुरक्षा रेटिंग (IP Rating)', labelEn: 'IP Rating' },
  ],
  'solar-batteries': [
    { key: 'capacity_ah', labelHi: 'क्षमता (Capacity)', labelEn: 'Capacity (Ah)', unit: 'Ah', type: 'number', higherIsBetter: true },
    { key: 'voltage', labelHi: 'वोल्टेज (Voltage)', labelEn: 'Voltage', unit: 'V' },
    { key: 'energy_kwh', labelHi: 'कुल ऊर्जा (Energy)', labelEn: 'Nominal Energy', unit: 'kWh' },
    { key: 'battery_type', labelHi: 'बैटरी प्रकार', labelEn: 'Battery Type', placeholder: 'e.g. LiFePO4 / C10 Tubular' },
    { key: 'cycle_life', labelHi: 'साइकिल लाइफ', labelEn: 'Cycle Life' },
    { key: 'charging_time', labelHi: 'चार्जिंग समय', labelEn: 'Charging Time' },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
    { key: 'weight', labelHi: 'वज़न (Weight)', labelEn: 'Weight', unit: 'kg', type: 'number', lowerIsBetter: true },
  ],
  'solar-systems': [
    { key: 'system_capacity', labelHi: 'सिस्टम क्षमता', labelEn: 'System Capacity', unit: 'kW' },
    { key: 'system_type', labelHi: 'सिस्टम प्रकार', labelEn: 'System Type', placeholder: 'On-Grid / Off-Grid / Hybrid' },
    { key: 'panel_config', labelHi: 'पैनल विन्यास', labelEn: 'Panel Configuration' },
    { key: 'inverter_included', labelHi: 'शामिल इन्वर्टर', labelEn: 'Inverter Included' },
    { key: 'battery_backup', labelHi: 'बैटरी बैकअप', labelEn: 'Battery Backup' },
    { key: 'roof_area', labelHi: 'आवश्यक छत क्षेत्रफल', labelEn: 'Required Roof Area', unit: 'sq.ft' },
    { key: 'avg_daily_gen', labelHi: 'औसत दैनिक उत्पादन (अनुमानित)', labelEn: 'Est. Daily Generation', unit: 'Units' },
    { key: 'subsidy_eligible', labelHi: 'PM सूर्य घर सब्सिडी पात्रता', labelEn: 'PM Surya Ghar Subsidy Eligible' },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
  ],
  'solar-water-pumps': [
    { key: 'pump_hp', labelHi: 'पंप क्षमता (HP)', labelEn: 'Pump Rating', unit: 'HP' },
    { key: 'pump_type', labelHi: 'पंप प्रकार', labelEn: 'Pump Type', placeholder: 'DC Submersible / AC Surface' },
    { key: 'motor_type', labelHi: 'मोटर प्रकार', labelEn: 'Motor Type' },
    { key: 'max_head', labelHi: 'अधिकतम हेड (Max Head)', labelEn: 'Maximum Head', unit: 'm' },
    { key: 'solar_array', labelHi: 'आवश्यक सोलर ऐरे', labelEn: 'Solar Array Capacity', unit: 'Wp' },
    { key: 'controller_type', labelHi: 'कंट्रोलर प्रकार', labelEn: 'Controller Type' },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
  ],
  'solar-lights': [
    { key: 'led_wattage', labelHi: 'LED क्षमता', labelEn: 'LED Wattage', unit: 'W' },
    { key: 'light_type', labelHi: 'लाइट प्रकार', labelEn: 'Light Type' },
    { key: 'battery_type', labelHi: 'बैटरी प्रकार', labelEn: 'Battery Type' },
    { key: 'panel_wattage', labelHi: 'सोलर पैनल क्षमता', labelEn: 'Solar Panel Wattage', unit: 'W' },
    { key: 'backup_hours', labelHi: 'बैकअप समय', labelEn: 'Backup Runtime' },
    { key: 'ip_rating', labelHi: 'IP रेटिंग', labelEn: 'IP Rating' },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
  ],
  'solar-generators': [
    { key: 'output_power', labelHi: 'आउटपुट पावर', labelEn: 'Output Power', unit: 'W' },
    { key: 'battery_capacity', labelHi: 'बैटरी क्षमता', labelEn: 'Battery Capacity', unit: 'Wh' },
    { key: 'battery_chemistry', labelHi: 'बैटरी केमिस्ट्री', labelEn: 'Battery Chemistry' },
    { key: 'solar_input_max', labelHi: 'अधिकतम सोलर इनपुट', labelEn: 'Max Solar Input', unit: 'W' },
    { key: 'ac_outlets', labelHi: 'AC आउटलेट्स', labelEn: 'AC Outlets' },
    { key: 'weight', labelHi: 'वज़न (Weight)', labelEn: 'Weight', unit: 'kg', type: 'number', lowerIsBetter: true },
    { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
  ],
};

export const GENERIC_SPEC_FIELDS: SpecFieldDef[] = [
  { key: 'wattage', labelHi: 'क्षमता (Wattage)', labelEn: 'Wattage', unit: 'W' },
  { key: 'efficiency', labelHi: 'दक्षता (Efficiency)', labelEn: 'Efficiency', unit: '%' },
  { key: 'warranty', labelHi: 'वारंटी', labelEn: 'Warranty' },
  { key: 'weight', labelHi: 'वज़न (Weight)', labelEn: 'Weight', unit: 'kg' },
];

export function getSpecFieldsForCategory(categorySlug: string | undefined): SpecFieldDef[] {
  if (!categorySlug) return GENERIC_SPEC_FIELDS;
  return CATEGORY_SPEC_FIELDS[categorySlug] ?? GENERIC_SPEC_FIELDS;
}
