/**
 * Display-only city & state translations (en / te / hi) and Asia/Kolkata localized date helpers.
 * Database values ALWAYS remain in English.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';

const CITY_MAP = {
  'Kadapa': { te: 'కడప', hi: 'कडप्पा' },
  'Cuddapah': { te: 'కడప', hi: 'कडप्पा' },
  'Proddatur': { te: 'ప్రొద్దుటూరు', hi: 'प्रोद्दुटूर' },
  'Vijayawada': { te: 'విజయవాడ', hi: 'विजयवाड़ा' },
  'Visakhapatnam': { te: 'విశాఖపట్నం', hi: 'विशाखापत्तनम' },
  'Vizag': { te: 'విశాఖపట్నం', hi: 'विशाखापत्तनम' },
  'Guntur': { te: 'గుంటూరు', hi: 'गुंटूर' },
  'Tirupati': { te: 'తిరుపతి', hi: 'तिरुपति' },
  'Nellore': { te: 'నెల్లూరు', hi: 'नेल्लोर' },
  'Rajahmundry': { te: 'రాజమండ్రి', hi: 'राजमुंदरी' },
  'Rajamahendravaram': { te: 'రాజమహేంద్రవరం', hi: 'राजमहेंद्रवरम' },
  'Kakinada': { te: 'కాకినాడ', hi: 'काकीनाडा' },
  'Kurnool': { te: 'కర్నూలు', hi: 'कुरनूल' },
  'Anantapur': { te: 'అనంతపురం', hi: 'अनंतपुर' },
  'Anantapuramu': { te: 'అనంతపురం', hi: 'अनंतपुर' },
  'Chittoor': { te: 'చిత్తూరు', hi: 'चित्तूर' },
  'Eluru': { te: 'ఏలూరు', hi: 'एलुरु' },
  'Ongole': { te: 'ఒంగోలు', hi: 'ओंगोल' },
  'Vizianagaram': { te: 'విజయనగరం', hi: 'विजयनगरम' },
  'Srikakulam': { te: 'శ్రీకాకుళం', hi: 'श्रीकाकुलम' },
  'Nandyal': { te: 'నంద్యాల', hi: 'नंद्याल' },
  'Machilipatnam': { te: 'మచిలీపట్నం', hi: 'मछलीपट्टनम' },
  'Tenali': { te: 'తెనాలి', hi: 'तेनाली' },
  'Bhimavaram': { te: 'భీమవరం', hi: 'भीमवरम' },
  'Hyderabad': { te: 'హైదరాబాద్', hi: 'हैदराबाद' },
  'Secunderabad': { te: 'సికింద్రాబాద్', hi: 'सिकंदराबाद' },
  'Warangal': { te: 'వరంగల్', hi: 'वारंगल' },
  'Karimnagar': { te: 'కరీంనగర్', hi: 'करीमनगर' },
  'Nizamabad': { te: 'నిజామాబాద్', hi: 'निज़ामाबाद' },
  'Khammam': { te: 'ఖమ్మం', hi: 'खम्मम' },
  'Chennai': { te: 'చెన్నై', hi: 'चेन्नई' },
  'Coimbatore': { te: 'కోయంబత్తూరు', hi: 'कोयंबटूर' },
  'Madurai': { te: 'మదురై', hi: 'मदुरै' },
  'Tiruchirappalli': { te: 'తిరుచిరాపల్లి', hi: 'तिरुचिरापल्ली' },
  'Trichy': { te: 'తిరుచ్చి', hi: 'त्रिची' },
  'Salem': { te: 'సేలం', hi: 'सेलम' },
  'Bengaluru': { te: 'బెంగళూరు', hi: 'बेंगलुरु' },
  'Bangalore': { te: 'బెంగళూరు', hi: 'बेंगलुरु' },
  'Mysuru': { te: 'మైసూరు', hi: 'मैसूरु' },
  'Mysore': { te: 'మైసూరు', hi: 'मैसूर' },
  'Mangaluru': { te: 'మంగళూరు', hi: 'मंगलुरु' },
  'Hubballi': { te: 'హుబ్లీ', hi: 'हुबली' },
  'Kochi': { te: 'కొచ్చి', hi: 'कोच्चि' },
  'Thiruvananthapuram': { te: 'తిరువనంతపురం', hi: 'तिरुवनंतपुरम' },
  'Kozhikode': { te: 'కోజికోడ్', hi: 'कोझिकोड' },
  'Mumbai': { te: 'ముంబై', hi: 'मुंबई' },
  'Pune': { te: 'పుణె', hi: 'पुणे' },
  'Nagpur': { te: 'నాగ్‌పూర్', hi: 'नागपुर' },
  'Delhi': { te: 'ఢిల్లీ', hi: 'दिल्ली' },
  'New Delhi': { te: 'న్యూఢిల్లీ', hi: 'नई दिल्ली' },
  'Kolkata': { te: 'కోల్‌కతా', hi: 'कोलकाता' },
  'Ahmedabad': { te: 'అహ్మదాబాద్', hi: 'अहमदाबाद' },
  'Jaipur': { te: 'జైపూర్', hi: 'जयपुर' },
  'Other City': { te: 'ఇతర నగరం', hi: 'अन्य शहर' },
};

const STATE_MAP = {
  'Andhra Pradesh': { te: 'ఆంధ్రప్రదేశ్', hi: 'आंध्र प्रदेश' },
  'Telangana': { te: 'తెలంగాణ', hi: 'तेलंगाना' },
  'Tamil Nadu': { te: 'తమిళనాడు', hi: 'तमिलनाडु' },
  'Karnataka': { te: 'కర్ణాటక', hi: 'कर्नाटक' },
  'Kerala': { te: 'కేరళ', hi: 'केरल' },
  'Maharashtra': { te: 'మహారాష్ట్ర', hi: 'महाराष्ट्र' },
  'Other': { te: 'ఇతర', hi: 'अन्य' },
};

const CITY_LOOKUP_LOWER = Object.fromEntries(
  Object.entries(CITY_MAP).map(([k, v]) => [k.toLowerCase(), v])
);
const STATE_LOOKUP_LOWER = Object.fromEntries(
  Object.entries(STATE_MAP).map(([k, v]) => [k.toLowerCase(), v])
);

export function getLocaleTag(lang) {
  if (lang === 'te') return 'te-IN';
  if (lang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export function translateCity(city, lang = 'en') {
  if (!city || typeof city !== 'string') return city || '';
  if (lang === 'en') return city;
  const hit = CITY_LOOKUP_LOWER[city.trim().toLowerCase()];
  return (hit && hit[lang]) || city;
}

export function translateState(state, lang = 'en') {
  if (!state || typeof state !== 'string') return state || '';
  if (lang === 'en') return state;
  const hit = STATE_LOOKUP_LOWER[state.trim().toLowerCase()];
  return (hit && hit[lang]) || state;
}

/**
 * Returns YYYY-MM-DD for today in Asia/Kolkata timezone.
 */
export function getTodayIST(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Returns true if YYYY-MM-DD date string is strictly before today in Asia/Kolkata.
 */
export function isPastDateIST(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const ymd = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  return ymd < getTodayIST();
}

/**
 * Formats a YYYY-MM-DD or Date into localized text using Western digits.
 */
export function formatLocalizedDate(dateValue, lang = 'en', options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!dateValue) return '';
  let d;
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
    const [y, m, day] = dateValue.trim().split('-').map(Number);
    d = new Date(Date.UTC(y, m - 1, day, 12, 0, 0));
  } else {
    d = new Date(dateValue);
  }
  if (Number.isNaN(d.getTime())) return String(dateValue);
  return new Intl.DateTimeFormat(`${getLocaleTag(lang)}-u-nu-latn`, {
    timeZone: IST_TIMEZONE,
    ...options,
  }).format(d);
}

export function getLocalizedMonthName(year, monthIndex, lang = 'en') {
  const d = new Date(Date.UTC(year, monthIndex, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(`${getLocaleTag(lang)}-u-nu-latn`, {
    timeZone: IST_TIMEZONE,
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function getLocalizedWeekdayNames(lang = 'en', width = 'short') {
  const locale = `${getLocaleTag(lang)}-u-nu-latn`;
  // 2026-01-04 is a Sunday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 0, 4 + i, 12, 0, 0));
    return new Intl.DateTimeFormat(locale, { weekday: width, timeZone: IST_TIMEZONE }).format(d);
  });
}

/**
 * Filters YYYY-MM-DD dates to today onwards in Asia/Kolkata and groups by month label.
 * Example output: [{ key: '2027-01', label: 'January 2027', days: [5, 12, 13] }]
 */
export function groupUpcomingBlockedDatesByMonth(dates = [], lang = 'en') {
  const today = getTodayIST();
  const uniqueSorted = Array.from(
    new Set(
      (dates || [])
        .map((d) => (typeof d === 'string' ? d.trim().slice(0, 10) : ''))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today)
    )
  ).sort();

  const groups = new Map();
  for (const ymd of uniqueSorted) {
    const [y, m, day] = ymd.split('-').map(Number);
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        label: getLocalizedMonthName(y, m - 1, lang),
        days: [],
      });
    }
    groups.get(key).days.push(day);
  }
  return Array.from(groups.values());
}

export { CITY_MAP, STATE_MAP };
