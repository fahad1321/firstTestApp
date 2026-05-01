import type { Currency } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// COUNTRIES — 50 major real estate markets worldwide
// ─────────────────────────────────────────────────────────────────────────────
export interface Country {
  code:        string;   // ISO 3166-1 alpha-2
  name:        string;
  flag:        string;   // emoji
  phoneCode:   string;   // e.g. '+92'
  currency:    string;   // ISO 4217 code
  timezone:    string;   // primary IANA timezone
  continent:   string;
  cities:      string[];
}

export const COUNTRIES: Country[] = [
  // ── South Asia ──────────────────────────────────────────────────────────
  {
    code: 'PK', name: 'Pakistan',      flag: '🇵🇰', phoneCode: '+92',
    currency: 'PKR', timezone: 'Asia/Karachi', continent: 'Asia',
    cities: ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'],
  },
  {
    code: 'IN', name: 'India',         flag: '🇮🇳', phoneCode: '+91',
    currency: 'INR', timezone: 'Asia/Kolkata', continent: 'Asia',
    cities: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat'],
  },
  {
    code: 'BD', name: 'Bangladesh',    flag: '🇧🇩', phoneCode: '+880',
    currency: 'BDT', timezone: 'Asia/Dhaka', continent: 'Asia',
    cities: ['Dhaka', 'Chittagong', 'Sylhet', 'Rajshahi', 'Khulna'],
  },

  // ── Middle East ──────────────────────────────────────────────────────────
  {
    code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', phoneCode: '+971',
    currency: 'AED', timezone: 'Asia/Dubai', continent: 'Asia',
    cities: ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah'],
  },
  {
    code: 'SA', name: 'Saudi Arabia',  flag: '🇸🇦', phoneCode: '+966',
    currency: 'SAR', timezone: 'Asia/Riyadh', continent: 'Asia',
    cities: ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam', 'Khobar'],
  },
  {
    code: 'QA', name: 'Qatar',         flag: '🇶🇦', phoneCode: '+974',
    currency: 'QAR', timezone: 'Asia/Qatar', continent: 'Asia',
    cities: ['Doha', 'Al Wakrah', 'Al Khor', 'Lusail'],
  },
  {
    code: 'KW', name: 'Kuwait',        flag: '🇰🇼', phoneCode: '+965',
    currency: 'KWD', timezone: 'Asia/Kuwait', continent: 'Asia',
    cities: ['Kuwait City', 'Hawalli', 'Salmiya', 'Farwaniya'],
  },
  {
    code: 'BH', name: 'Bahrain',       flag: '🇧🇭', phoneCode: '+973',
    currency: 'BHD', timezone: 'Asia/Bahrain', continent: 'Asia',
    cities: ['Manama', 'Riffa', 'Muharraq', 'Hamad Town'],
  },
  {
    code: 'OM', name: 'Oman',          flag: '🇴🇲', phoneCode: '+968',
    currency: 'OMR', timezone: 'Asia/Muscat', continent: 'Asia',
    cities: ['Muscat', 'Salalah', 'Sohar', 'Nizwa'],
  },
  {
    code: 'TR', name: 'Turkey',        flag: '🇹🇷', phoneCode: '+90',
    currency: 'TRY', timezone: 'Europe/Istanbul', continent: 'Europe',
    cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Alanya'],
  },

  // ── Europe ───────────────────────────────────────────────────────────────
  {
    code: 'GB', name: 'United Kingdom', flag: '🇬🇧', phoneCode: '+44',
    currency: 'GBP', timezone: 'Europe/London', continent: 'Europe',
    cities: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Glasgow', 'Edinburgh', 'Bristol'],
  },
  {
    code: 'DE', name: 'Germany',       flag: '🇩🇪', phoneCode: '+49',
    currency: 'EUR', timezone: 'Europe/Berlin', continent: 'Europe',
    cities: ['Berlin', 'Munich', 'Hamburg', 'Frankfurt', 'Cologne', 'Stuttgart'],
  },
  {
    code: 'FR', name: 'France',        flag: '🇫🇷', phoneCode: '+33',
    currency: 'EUR', timezone: 'Europe/Paris', continent: 'Europe',
    cities: ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Bordeaux'],
  },
  {
    code: 'ES', name: 'Spain',         flag: '🇪🇸', phoneCode: '+34',
    currency: 'EUR', timezone: 'Europe/Madrid', continent: 'Europe',
    cities: ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Malaga', 'Marbella'],
  },
  {
    code: 'IT', name: 'Italy',         flag: '🇮🇹', phoneCode: '+39',
    currency: 'EUR', timezone: 'Europe/Rome', continent: 'Europe',
    cities: ['Rome', 'Milan', 'Naples', 'Turin', 'Florence', 'Venice'],
  },
  {
    code: 'NL', name: 'Netherlands',   flag: '🇳🇱', phoneCode: '+31',
    currency: 'EUR', timezone: 'Europe/Amsterdam', continent: 'Europe',
    cities: ['Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht', 'Eindhoven'],
  },
  {
    code: 'PT', name: 'Portugal',      flag: '🇵🇹', phoneCode: '+351',
    currency: 'EUR', timezone: 'Europe/Lisbon', continent: 'Europe',
    cities: ['Lisbon', 'Porto', 'Faro', 'Braga', 'Coimbra'],
  },
  {
    code: 'GR', name: 'Greece',        flag: '🇬🇷', phoneCode: '+30',
    currency: 'EUR', timezone: 'Europe/Athens', continent: 'Europe',
    cities: ['Athens', 'Thessaloniki', 'Patras', 'Heraklion', 'Mykonos', 'Santorini'],
  },

  // ── North America ─────────────────────────────────────────────────────────
  {
    code: 'US', name: 'United States', flag: '🇺🇸', phoneCode: '+1',
    currency: 'USD', timezone: 'America/New_York', continent: 'Americas',
    cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami', 'Dallas', 'San Francisco', 'Seattle', 'Boston', 'Las Vegas'],
  },
  {
    code: 'CA', name: 'Canada',        flag: '🇨🇦', phoneCode: '+1',
    currency: 'CAD', timezone: 'America/Toronto', continent: 'Americas',
    cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa', 'Edmonton'],
  },
  {
    code: 'MX', name: 'Mexico',        flag: '🇲🇽', phoneCode: '+52',
    currency: 'MXN', timezone: 'America/Mexico_City', continent: 'Americas',
    cities: ['Mexico City', 'Guadalajara', 'Monterrey', 'Cancun', 'Playa del Carmen'],
  },

  // ── Asia Pacific ──────────────────────────────────────────────────────────
  {
    code: 'AU', name: 'Australia',     flag: '🇦🇺', phoneCode: '+61',
    currency: 'AUD', timezone: 'Australia/Sydney', continent: 'Oceania',
    cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Gold Coast'],
  },
  {
    code: 'SG', name: 'Singapore',     flag: '🇸🇬', phoneCode: '+65',
    currency: 'SGD', timezone: 'Asia/Singapore', continent: 'Asia',
    cities: ['Singapore', 'Jurong', 'Tampines', 'Woodlands'],
  },
  {
    code: 'MY', name: 'Malaysia',      flag: '🇲🇾', phoneCode: '+60',
    currency: 'MYR', timezone: 'Asia/Kuala_Lumpur', continent: 'Asia',
    cities: ['Kuala Lumpur', 'Penang', 'Johor Bahru', 'Kota Kinabalu', 'Petaling Jaya'],
  },
  {
    code: 'JP', name: 'Japan',         flag: '🇯🇵', phoneCode: '+81',
    currency: 'JPY', timezone: 'Asia/Tokyo', continent: 'Asia',
    cities: ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama', 'Nagoya', 'Fukuoka'],
  },
  {
    code: 'CN', name: 'China',         flag: '🇨🇳', phoneCode: '+86',
    currency: 'CNY', timezone: 'Asia/Shanghai', continent: 'Asia',
    cities: ['Shanghai', 'Beijing', 'Shenzhen', 'Guangzhou', 'Chengdu', 'Hangzhou'],
  },
  {
    code: 'HK', name: 'Hong Kong',     flag: '🇭🇰', phoneCode: '+852',
    currency: 'HKD', timezone: 'Asia/Hong_Kong', continent: 'Asia',
    cities: ['Hong Kong Island', 'Kowloon', 'New Territories', 'Lantau'],
  },
  {
    code: 'TH', name: 'Thailand',      flag: '🇹🇭', phoneCode: '+66',
    currency: 'THB', timezone: 'Asia/Bangkok', continent: 'Asia',
    cities: ['Bangkok', 'Phuket', 'Chiang Mai', 'Pattaya', 'Koh Samui'],
  },
  {
    code: 'ID', name: 'Indonesia',     flag: '🇮🇩', phoneCode: '+62',
    currency: 'IDR', timezone: 'Asia/Jakarta', continent: 'Asia',
    cities: ['Jakarta', 'Bali', 'Surabaya', 'Bandung', 'Medan'],
  },

  // ── Africa ────────────────────────────────────────────────────────────────
  {
    code: 'ZA', name: 'South Africa',  flag: '🇿🇦', phoneCode: '+27',
    currency: 'ZAR', timezone: 'Africa/Johannesburg', continent: 'Africa',
    cities: ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth'],
  },
  {
    code: 'EG', name: 'Egypt',         flag: '🇪🇬', phoneCode: '+20',
    currency: 'EGP', timezone: 'Africa/Cairo', continent: 'Africa',
    cities: ['Cairo', 'Alexandria', 'Giza', 'Sharm El Sheikh', 'Hurghada'],
  },
  {
    code: 'NG', name: 'Nigeria',       flag: '🇳🇬', phoneCode: '+234',
    currency: 'NGN', timezone: 'Africa/Lagos', continent: 'Africa',
    cities: ['Lagos', 'Abuja', 'Kano', 'Ibadan', 'Port Harcourt'],
  },
  {
    code: 'KE', name: 'Kenya',         flag: '🇰🇪', phoneCode: '+254',
    currency: 'KES', timezone: 'Africa/Nairobi', continent: 'Africa',
    cities: ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru'],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// CURRENCIES — fallback USD conversion rates used while live rates are loading
// ─────────────────────────────────────────────────────────────────────────────
export const CURRENCIES: Record<string, Currency> = {
  USD: { code: 'USD', symbol: '$',    name: 'US Dollar',           locale: 'en-US', rateToUSD: 1 },
  PKR: { code: 'PKR', symbol: '₨',   name: 'Pakistani Rupee',     locale: 'ur-PK', rateToUSD: 278 },
  AED: { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham',          locale: 'ar-AE', rateToUSD: 3.67 },
  SAR: { code: 'SAR', symbol: '﷼',   name: 'Saudi Riyal',         locale: 'ar-SA', rateToUSD: 3.75 },
  GBP: { code: 'GBP', symbol: '£',   name: 'British Pound',       locale: 'en-GB', rateToUSD: 0.79 },
  EUR: { code: 'EUR', symbol: '€',   name: 'Euro',                locale: 'en-EU', rateToUSD: 0.92 },
  INR: { code: 'INR', symbol: '₹',   name: 'Indian Rupee',        locale: 'en-IN', rateToUSD: 83 },
  CAD: { code: 'CAD', symbol: 'C$',  name: 'Canadian Dollar',     locale: 'en-CA', rateToUSD: 1.36 },
  AUD: { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar',   locale: 'en-AU', rateToUSD: 1.53 },
  SGD: { code: 'SGD', symbol: 'S$',  name: 'Singapore Dollar',    locale: 'en-SG', rateToUSD: 1.34 },
  MYR: { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit',   locale: 'ms-MY', rateToUSD: 4.72 },
  JPY: { code: 'JPY', symbol: '¥',   name: 'Japanese Yen',        locale: 'ja-JP', rateToUSD: 149 },
  CNY: { code: 'CNY', symbol: '¥',   name: 'Chinese Yuan',        locale: 'zh-CN', rateToUSD: 7.24 },
  HKD: { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar',    locale: 'zh-HK', rateToUSD: 7.82 },
  THB: { code: 'THB', symbol: '฿',   name: 'Thai Baht',           locale: 'th-TH', rateToUSD: 35 },
  TRY: { code: 'TRY', symbol: '₺',   name: 'Turkish Lira',        locale: 'tr-TR', rateToUSD: 32 },
  ZAR: { code: 'ZAR', symbol: 'R',   name: 'South African Rand',  locale: 'en-ZA', rateToUSD: 18.6 },
  EGP: { code: 'EGP', symbol: 'E£',  name: 'Egyptian Pound',      locale: 'ar-EG', rateToUSD: 30.9 },
  QAR: { code: 'QAR', symbol: 'QR',  name: 'Qatari Riyal',        locale: 'ar-QA', rateToUSD: 3.64 },
  KWD: { code: 'KWD', symbol: 'KD',  name: 'Kuwaiti Dinar',       locale: 'ar-KW', rateToUSD: 0.31 },
  BHD: { code: 'BHD', symbol: 'BD',  name: 'Bahraini Dinar',      locale: 'ar-BH', rateToUSD: 0.38 },
  OMR: { code: 'OMR', symbol: 'RO',  name: 'Omani Rial',          locale: 'ar-OM', rateToUSD: 0.38 },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso',        locale: 'es-MX', rateToUSD: 17.2 },
  IDR: { code: 'IDR', symbol: 'Rp',  name: 'Indonesian Rupiah',   locale: 'id-ID', rateToUSD: 15700 },
  NGN: { code: 'NGN', symbol: '₦',   name: 'Nigerian Naira',      locale: 'en-NG', rateToUSD: 1550 },
  KES: { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling',     locale: 'sw-KE', rateToUSD: 130 },
  BDT: { code: 'BDT', symbol: '৳',   name: 'Bangladeshi Taka',    locale: 'bn-BD', rateToUSD: 110 },
};

// ─────────────────────────────────────────────────────────────────────────────
// LANGUAGES
// ─────────────────────────────────────────────────────────────────────────────
export interface Language {
  code:      string;   // BCP 47
  name:      string;   // English name
  nativeName: string;  // name in that language
  rtl:       boolean;  // right-to-left
  flag:      string;
}

export const LANGUAGES: Language[] = [
  { code: 'en', name: 'English',  nativeName: 'English',    rtl: false, flag: '🇬🇧' },
  { code: 'ar', name: 'Arabic',   nativeName: 'العربية',    rtl: true,  flag: '🇸🇦' },
  { code: 'ur', name: 'Urdu',     nativeName: 'اردو',       rtl: true,  flag: '🇵🇰' },
  { code: 'fr', name: 'French',   nativeName: 'Français',   rtl: false, flag: '🇫🇷' },
  { code: 'de', name: 'German',   nativeName: 'Deutsch',    rtl: false, flag: '🇩🇪' },
  { code: 'es', name: 'Spanish',  nativeName: 'Español',    rtl: false, flag: '🇪🇸' },
  { code: 'zh', name: 'Chinese',  nativeName: '中文',        rtl: false, flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語',      rtl: false, flag: '🇯🇵' },
  { code: 'tr', name: 'Turkish',  nativeName: 'Türkçe',     rtl: false, flag: '🇹🇷' },
  { code: 'hi', name: 'Hindi',    nativeName: 'हिन्दी',     rtl: false, flag: '🇮🇳' },
  { code: 'ms', name: 'Malay',    nativeName: 'Bahasa Melayu', rtl: false, flag: '🇲🇾' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', rtl: false, flag: '🇮🇩' },
];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Get country by ISO code */
export function getCountry(code: string): Country | undefined {
  return COUNTRIES.find(c => c.code === code);
}

/** Get currency by code */
export function getCurrency(code: string): Currency {
  return CURRENCIES[code] ?? CURRENCIES['USD'];
}

/** Convert amount from one currency to another */
export function convertCurrency(
  amount: number,
  fromCode: string,
  toCode: string,
): number {
  const from = getCurrency(fromCode);
  const to   = getCurrency(toCode);
  const usd  = amount / from.rateToUSD;
  return Math.round(usd * to.rateToUSD);
}

/** Format price for display */
export function formatPrice(
  amount: number,
  currencyCode: string,
  isMonthly = false,
): string {
  const cur = getCurrency(currencyCode);
  let display: string;

  if (amount >= 1_000_000_000) {
    display = `${cur.symbol}${(amount / 1_000_000_000).toFixed(1)}B`;
  } else if (amount >= 1_000_000) {
    display = `${cur.symbol}${(amount / 1_000_000).toFixed(1)}M`;
  } else if (amount >= 1_000) {
    display = `${cur.symbol}${(amount / 1_000).toFixed(0)}K`;
  } else {
    display = `${cur.symbol}${amount.toLocaleString()}`;
  }

  return isMonthly ? `${display}/mo` : display;
}

/** Get cities for a country */
export function getCitiesForCountry(countryCode: string): string[] {
  return getCountry(countryCode)?.cities ?? [];
}

/** Get countries grouped by continent */
export function getCountriesByContinent(): Record<string, Country[]> {
  return COUNTRIES.reduce((acc, country) => {
    if (!acc[country.continent]) acc[country.continent] = [];
    acc[country.continent].push(country);
    return acc;
  }, {} as Record<string, Country[]>);
}
