/**
 * International E.164 country calling codes, national phone formatting,
 * smart paste/autofill parsing, and contact validation for the Church Directory.
 *
 * Pure TypeScript with zero native or third-party dependencies — works 100% offline
 * across iOS, Android, and Web, and produces clean international strings
 * (`+57 300 555 0140`, `+1 (209) 555-0140`, `+52 55 1234 5678`) compatible with
 * `tel:`, `https://wa.me/`, and Cloudflare Worker `cleanPhone` validation.
 */

export interface CountryCallingCode {
  /** ISO 3166-1 alpha-2 code (uppercase, e.g. 'US', 'CO', 'MX'). */
  iso: string;
  /** Calling code digits without '+' (e.g. '1', '57', '52', '502'). */
  dial: string;
  /** Regional indicator emoji flag. */
  flag: string;
  /** Spanish display name. */
  es: string;
  /** English display name. */
  en: string;
  /** Realistic national-format placeholder example (without country code). */
  example: string;
  /** Optional area-code prefixes used to disambiguate shared +1 NANP regions (PR, DO, CA). */
  nanpAreaCodes?: readonly string[];
  /** Common search aliases and frequent misspellings (e.g. 'columbia' -> Colombia). */
  aliases?: readonly string[];
}

type CompactCountryRow = [
  iso: string,
  dial: string,
  es: string,
  en: string,
  example?: string,
  aliases?: readonly string[],
  nanpAreaCodes?: readonly string[],
];

function isoToFlag(iso: string): string {
  const upper = iso.toUpperCase();
  if (upper.length !== 2) return '';
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65,
  );
}

/**
 * Core congregation & diaspora countries shown at the top of the Country Picker
 * (the church's detected country automatically floats ahead of these when matched).
 */
export const SUGGESTED_COUNTRY_ISOS: readonly string[] = [
  'US',
  'MX',
  'CO',
  'GT',
  'SV',
  'HN',
  'NI',
  'CR',
  'PA',
  'DO',
  'PR',
  'EC',
  'PE',
  'VE',
  'BO',
  'CL',
  'AR',
  'ES',
  'CA',
  'BR',
];

const RAW_COUNTRIES: readonly CompactCountryRow[] = [
  // ── Americas & Priority Regions ─────────────────────────────────────────────
  ['US', '1', 'Estados Unidos', 'United States', '(209) 555-0140', ['usa', 'eeuu', 'ee.uu.', 'us', 'america', 'united states of america']],
  ['MX', '52', 'México', 'Mexico', '55 1234 5678', ['mex', 'mexico']],
  ['CO', '57', 'Colombia', 'Colombia', '300 555 0140', ['columbia', 'col']],
  ['GT', '502', 'Guatemala', 'Guatemala', '5512 3456', ['guate', 'gt']],
  ['SV', '503', 'El Salvador', 'El Salvador', '7012 3456', ['salvador', 'sv']],
  ['HN', '504', 'Honduras', 'Honduras', '9123 4567', ['hn']],
  ['NI', '505', 'Nicaragua', 'Nicaragua', '8123 4567', ['ni']],
  ['CR', '506', 'Costa Rica', 'Costa Rica', '8312 3456', ['cr']],
  ['PA', '507', 'Panamá', 'Panama', '6123 4567', ['panama', 'pa']],
  ['DO', '1', 'República Dominicana', 'Dominican Republic', '(809) 555-0140', ['rd', 'dominicana', 'republica dominicana'], ['809', '829', '849']],
  ['PR', '1', 'Puerto Rico', 'Puerto Rico', '(787) 555-0140', ['pr', 'borinquen'], ['787', '939']],
  ['EC', '593', 'Ecuador', 'Ecuador', '99 123 4567', ['ec']],
  ['PE', '51', 'Perú', 'Peru', '912 345 678', ['peru', 'pe']],
  ['VE', '58', 'Venezuela', 'Venezuela', '412 555 0140', ['ve']],
  ['BO', '591', 'Bolivia', 'Bolivia', '712 34567', ['bo']],
  ['CL', '56', 'Chile', 'Chile', '9 6123 4567', ['cl']],
  ['AR', '54', 'Argentina', 'Argentina', '11 5555-1234', ['ar']],
  ['PY', '595', 'Paraguay', 'Paraguay', '981 123 456', ['py']],
  ['UY', '598', 'Uruguay', 'Uruguay', '94 123 456', ['uy']],
  ['CU', '53', 'Cuba', 'Cuba', '5 123 4567', ['cu']],
  ['BZ', '501', 'Belice', 'Belize', '612 3456', ['belize', 'belice']],
  ['BR', '55', 'Brasil', 'Brazil', '11 98765-4321', ['brazil', 'brasil']],
  ['CA', '1', 'Canadá', 'Canada', '(416) 555-0140', ['canada', 'ca'], ['204', '226', '236', '249', '250', '289', '306', '343', '365', '367', '403', '416', '418', '431', '437', '438', '450', '506', '514', '519', '548', '579', '581', '587', '604', '613', '639', '647', '672', '705', '709', '778', '780', '782', '807', '819', '825', '867', '873', '902', '905']],
  ['ES', '34', 'España', 'Spain', '612 345 678', ['espana', 'spain', 'es']],

  // ── Rest of World (A–Z by ISO) ──────────────────────────────────────────────
  ['AF', '93', 'Afganistán', 'Afghanistan'],
  ['AL', '355', 'Albania', 'Albania'],
  ['DE', '49', 'Alemania', 'Germany', '151 2345 6789', ['deutschland', 'germany']],
  ['AD', '376', 'Andorra', 'Andorra'],
  ['AO', '244', 'Angola', 'Angola'],
  ['AG', '1', 'Antigua y Barbuda', 'Antigua and Barbuda', '(268) 555-0140', undefined, ['268']],
  ['SA', '966', 'Arabia Saudita', 'Saudi Arabia'],
  ['DZ', '213', 'Argelia', 'Algeria'],
  ['AM', '374', 'Armenia', 'Armenia'],
  ['AW', '297', 'Aruba', 'Aruba'],
  ['AU', '61', 'Australia', 'Australia', '412 345 678'],
  ['AT', '43', 'Austria', 'Austria'],
  ['AZ', '994', 'Azerbaiyán', 'Azerbaijan'],
  ['BS', '1', 'Bahamas', 'Bahamas', '(242) 555-0140', undefined, ['242']],
  ['BD', '880', 'Bangladés', 'Bangladesh'],
  ['BB', '1', 'Barbados', 'Barbados', '(246) 555-0140', undefined, ['246']],
  ['BH', '973', 'Baréin', 'Bahrain'],
  ['BE', '32', 'Bélgica', 'Belgium', '470 12 34 56'],
  ['BJ', '229', 'Benín', 'Benin'],
  ['BM', '1', 'Bermudas', 'Bermuda', '(441) 555-0140', undefined, ['441']],
  ['BY', '375', 'Bielorrusia', 'Belarus'],
  ['BA', '387', 'Bosnia y Herzegovina', 'Bosnia and Herzegovina'],
  ['BW', '267', 'Botsuana', 'Botswana'],
  ['BN', '673', 'Brunéi', 'Brunei'],
  ['BG', '359', 'Bulgaria', 'Bulgaria'],
  ['BF', '226', 'Burkina Faso', 'Burkina Faso'],
  ['BI', '257', 'Burundi', 'Burundi'],
  ['BT', '975', 'Bután', 'Bhutan'],
  ['CV', '238', 'Cabo Verde', 'Cape Verde'],
  ['KH', '855', 'Camboya', 'Cambodia'],
  ['CM', '237', 'Camerún', 'Cameroon'],
  ['QA', '974', 'Catar', 'Qatar'],
  ['TD', '235', 'Chad', 'Chad'],
  ['CN', '86', 'China', 'China', '138 0013 8000'],
  ['CY', '357', 'Chipre', 'Cyprus'],
  ['KM', '269', 'Comoras', 'Comoros'],
  ['CG', '242', 'Congo', 'Congo'],
  ['CD', '243', 'República Democrática del Congo', 'DR Congo'],
  ['KR', '82', 'Corea del Sur', 'South Korea', '10 1234 5678'],
  ['CI', '225', 'Costa de Marfil', "Côte d'Ivoire"],
  ['HR', '385', 'Croacia', 'Croatia'],
  ['CW', '599', 'Curazao', 'Curaçao'],
  ['DK', '45', 'Dinamarca', 'Denmark'],
  ['DM', '1', 'Dominica', 'Dominica', '(767) 555-0140', undefined, ['767']],
  ['EG', '20', 'Egipto', 'Egypt'],
  ['AE', '971', 'Emiratos Árabes Unidos', 'United Arab Emirates', '50 123 4567', ['uae', 'dubai']],
  ['ER', '291', 'Eritrea', 'Eritrea'],
  ['SK', '421', 'Eslovaquia', 'Slovakia'],
  ['SI', '386', 'Eslovenia', 'Slovenia'],
  ['EE', '372', 'Estonia', 'Estonia'],
  ['SZ', '268', 'Esuatini', 'Eswatini'],
  ['ET', '251', 'Etiopía', 'Ethiopia'],
  ['PH', '63', 'Filipinas', 'Philippines', '917 123 4567'],
  ['FI', '358', 'Finlandia', 'Finland'],
  ['FJ', '679', 'Fiyi', 'Fiji'],
  ['FR', '33', 'Francia', 'France', '6 12 34 56 78', ['france']],
  ['GA', '241', 'Gabón', 'Gabon'],
  ['GM', '220', 'Gambia', 'Gambia'],
  ['GE', '995', 'Georgia', 'Georgia'],
  ['GH', '233', 'Ghana', 'Ghana'],
  ['GI', '350', 'Gibraltar', 'Gibraltar'],
  ['GD', '1', 'Granada', 'Grenada', '(473) 555-0140', undefined, ['473']],
  ['GR', '30', 'Grecia', 'Greece'],
  ['GL', '299', 'Groenlandia', 'Greenland'],
  ['GP', '590', 'Guadalupe', 'Guadeloupe'],
  ['GU', '1', 'Guam', 'Guam', '(671) 555-0140', undefined, ['671']],
  ['GF', '594', 'Guayana Francesa', 'French Guiana'],
  ['GN', '224', 'Guinea', 'Guinea'],
  ['GQ', '240', 'Guinea Ecuatorial', 'Equatorial Guinea'],
  ['GW', '245', 'Guinea-Bisáu', 'Guinea-Bissau'],
  ['GY', '592', 'Guyana', 'Guyana'],
  ['HT', '509', 'Haití', 'Haiti', '3412 3456'],
  ['HK', '852', 'Hong Kong', 'Hong Kong'],
  ['HU', '36', 'Hungría', 'Hungary'],
  ['IN', '91', 'India', 'India', '98765 43210'],
  ['ID', '62', 'Indonesia', 'Indonesia'],
  ['IQ', '964', 'Irak', 'Iraq'],
  ['IR', '98', 'Irán', 'Iran'],
  ['IE', '353', 'Irlanda', 'Ireland'],
  ['IS', '354', 'Islandia', 'Iceland'],
  ['KY', '1', 'Islas Caimán', 'Cayman Islands', '(345) 555-0140', undefined, ['345']],
  ['TC', '1', 'Islas Turcas y Caicos', 'Turks and Caicos', '(649) 555-0140', undefined, ['649']],
  ['VG', '1', 'Islas Vírgenes Británicas', 'British Virgin Islands', '(284) 555-0140', undefined, ['284']],
  ['VI', '1', 'Islas Vírgenes de EE. UU.', 'U.S. Virgin Islands', '(340) 555-0140', undefined, ['340']],
  ['IL', '972', 'Israel', 'Israel', '50 123 4567'],
  ['IT', '39', 'Italia', 'Italy', '312 345 6789', ['italy']],
  ['JM', '1', 'Jamaica', 'Jamaica', '(876) 555-0140', undefined, ['876', '658']],
  ['JP', '81', 'Japón', 'Japan', '90 1234 5678', ['japan']],
  ['JO', '962', 'Jordania', 'Jordan'],
  ['KZ', '7', 'Kazajistán', 'Kazakhstan'],
  ['KE', '254', 'Kenia', 'Kenya'],
  ['KG', '996', 'Kirguistán', 'Kyrgyzstan'],
  ['KW', '965', 'Kuwait', 'Kuwait'],
  ['LA', '856', 'Laos', 'Laos'],
  ['LS', '266', 'Lesoto', 'Lesotho'],
  ['LV', '371', 'Letonia', 'Latvia'],
  ['LB', '961', 'Líbano', 'Lebanon'],
  ['LR', '231', 'Liberia', 'Liberia'],
  ['LY', '218', 'Libia', 'Libya'],
  ['LI', '423', 'Liechtenstein', 'Liechtenstein'],
  ['LT', '370', 'Lituania', 'Lithuania'],
  ['LU', '352', 'Luxemburgo', 'Luxembourg'],
  ['MO', '853', 'Macao', 'Macao'],
  ['MK', '389', 'Macedonia del Norte', 'North Macedonia'],
  ['MG', '261', 'Madagascar', 'Madagascar'],
  ['MY', '60', 'Malasia', 'Malaysia'],
  ['MW', '265', 'Malaui', 'Malawi'],
  ['MV', '960', 'Maldivas', 'Maldives'],
  ['ML', '223', 'Malí', 'Mali'],
  ['MT', '356', 'Malta', 'Malta'],
  ['MA', '212', 'Marruecos', 'Morocco'],
  ['MQ', '596', 'Martinica', 'Martinique'],
  ['MU', '230', 'Mauricio', 'Mauritius'],
  ['MR', '222', 'Mauritania', 'Mauritania'],
  ['MD', '373', 'Moldavia', 'Moldova'],
  ['MC', '377', 'Mónaco', 'Monaco'],
  ['MN', '976', 'Mongolia', 'Mongolia'],
  ['ME', '382', 'Montenegro', 'Montenegro'],
  ['MZ', '258', 'Mozambique', 'Mozambique'],
  ['MM', '95', 'Myanmar', 'Myanmar'],
  ['NA', '264', 'Namibia', 'Namibia'],
  ['NP', '977', 'Nepal', 'Nepal'],
  ['NE', '227', 'Níger', 'Niger'],
  ['NG', '234', 'Nigeria', 'Nigeria'],
  ['NO', '47', 'Noruega', 'Norway'],
  ['NZ', '64', 'Nueva Zelanda', 'New Zealand', '21 123 4567'],
  ['OM', '968', 'Omán', 'Oman'],
  ['NL', '31', 'Países Bajos', 'Netherlands', '6 1234 5678', ['holanda', 'holland']],
  ['PK', '92', 'Pakistán', 'Pakistan'],
  ['PS', '970', 'Palestina', 'Palestine'],
  ['PG', '675', 'Papúa Nueva Guinea', 'Papua New Guinea'],
  ['PL', '48', 'Polonia', 'Poland'],
  ['PT', '351', 'Portugal', 'Portugal', '912 345 678'],
  ['GB', '44', 'Reino Unido', 'United Kingdom', '7700 900123', ['uk', 'inglaterra', 'england', 'britain', 'gran bretana']],
  ['CF', '236', 'República Centroafricana', 'Central African Republic'],
  ['CZ', '420', 'República Checa', 'Czechia', undefined, ['czech republic', 'chequia']],
  ['RO', '40', 'Rumanía', 'Romania'],
  ['RU', '7', 'Rusia', 'Russia'],
  ['RW', '250', 'Ruanda', 'Rwanda'],
  ['KN', '1', 'San Cristóbal y Nieves', 'Saint Kitts and Nevis', '(869) 555-0140', undefined, ['869']],
  ['SM', '378', 'San Marino', 'San Marino'],
  ['VC', '1', 'San Vicente y las Granadinas', 'Saint Vincent and the Grenadines', '(784) 555-0140', undefined, ['784']],
  ['LC', '1', 'Santa Lucía', 'Saint Lucia', '(758) 555-0140', undefined, ['758']],
  ['ST', '239', 'Santo Tomé y Príncipe', 'São Tomé and Príncipe'],
  ['SN', '221', 'Senegal', 'Senegal'],
  ['RS', '381', 'Serbia', 'Serbia'],
  ['SC', '248', 'Seychelles', 'Seychelles'],
  ['SL', '232', 'Sierra Leona', 'Sierra Leone'],
  ['SG', '65', 'Singapur', 'Singapore'],
  ['SX', '1', 'Sint Maarten', 'Sint Maarten', '(721) 555-0140', undefined, ['721']],
  ['SY', '963', 'Siria', 'Syria'],
  ['SO', '252', 'Somalia', 'Somalia'],
  ['LK', '94', 'Sri Lanka', 'Sri Lanka'],
  ['ZA', '27', 'Sudáfrica', 'South Africa', '82 123 4567'],
  ['SD', '249', 'Sudán', 'Sudan'],
  ['SS', '211', 'Sudán del Sur', 'South Sudan'],
  ['SE', '46', 'Suecia', 'Sweden'],
  ['CH', '41', 'Suiza', 'Switzerland', '78 123 45 67'],
  ['SR', '597', 'Surinam', 'Suriname'],
  ['TH', '66', 'Tailandia', 'Thailand'],
  ['TW', '886', 'Taiwán', 'Taiwan'],
  ['TZ', '255', 'Tanzania', 'Tanzania'],
  ['TJ', '992', 'Tayikistán', 'Tajikistan'],
  ['TL', '670', 'Timor Oriental', 'Timor-Leste'],
  ['TG', '228', 'Togo', 'Togo'],
  ['TT', '1', 'Trinidad y Tobago', 'Trinidad and Tobago', '(868) 555-0140', undefined, ['868']],
  ['TN', '216', 'Túnez', 'Tunisia'],
  ['TM', '993', 'Turkmenistán', 'Turkmenistan'],
  ['TR', '90', 'Turquía', 'Turkey'],
  ['UA', '380', 'Ucrania', 'Ukraine'],
  ['UG', '256', 'Uganda', 'Uganda'],
  ['UZ', '998', 'Uzbekistán', 'Uzbekistan'],
  ['VN', '84', 'Vietnam', 'Vietnam'],
  ['YE', '967', 'Yemen', 'Yemen'],
  ['DJ', '253', 'Yibuti', 'Djibouti'],
  ['ZM', '260', 'Zambia', 'Zambia'],
  ['ZW', '263', 'Zimbabue', 'Zimbabwe'],
];

export const COUNTRY_CALLING_CODES: readonly CountryCallingCode[] = RAW_COUNTRIES.map(
  ([iso, dial, es, en, example, aliases, nanpAreaCodes]) => ({
    iso,
    dial,
    flag: isoToFlag(iso),
    es,
    en,
    example: example ?? '300 555 0140',
    aliases,
    nanpAreaCodes,
  }),
);

const BY_ISO = new Map<string, CountryCallingCode>(
  COUNTRY_CALLING_CODES.map((c) => [c.iso, c]),
);

export const DEFAULT_COUNTRY: CountryCallingCode = BY_ISO.get('US')!;

/** Strips accents, punctuation, and extra spaces for resilient matching. */
export function normalizeCountryQuery(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.'’-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findCountryByIso(iso?: string | null): CountryCallingCode | null {
  if (!iso) return null;
  return BY_ISO.get(iso.trim().toUpperCase()) ?? null;
}

/**
 * Matches a country name from geocoding or manual entry (e.g. "Colombia", "Columbia",
 * "Estados Unidos", "United States", "México", "MX") to its calling-code entry.
 */
export function findCountryByName(raw?: string | null): CountryCallingCode | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 2) {
    const byIso = findCountryByIso(trimmed);
    if (byIso) return byIso;
  }
  const needle = normalizeCountryQuery(trimmed);
  if (!needle) return null;

  // 1. Exact match against localized names or aliases
  for (const c of COUNTRY_CALLING_CODES) {
    if (
      normalizeCountryQuery(c.es) === needle ||
      normalizeCountryQuery(c.en) === needle ||
      c.iso.toLowerCase() === needle ||
      c.aliases?.some((a) => normalizeCountryQuery(a) === needle)
    ) {
      return c;
    }
  }

  // 2. Clean containment match (e.g. "United States of America", "Republic of Colombia")
  for (const c of COUNTRY_CALLING_CODES) {
    const esNorm = normalizeCountryQuery(c.es);
    const enNorm = normalizeCountryQuery(c.en);
    if (
      (esNorm.length >= 4 && needle.includes(esNorm)) ||
      (enNorm.length >= 4 && needle.includes(enNorm))
    ) {
      return c;
    }
  }

  return null;
}

/**
 * Searches countries by Spanish name, English name, ISO code, calling code (`+57` / `57`),
 * or common spelling aliases (e.g. `"columbia"` -> Colombia).
 */
export function searchCountries(
  query: string,
  language: 'es' | 'en' = 'es',
): CountryCallingCode[] {
  const q = normalizeCountryQuery(query);
  if (!q) return [...COUNTRY_CALLING_CODES];
  const digitsOnly = query.replace(/\D/g, '');
  const startsWithPlus = query.trim().startsWith('+');

  const scored: { country: CountryCallingCode; rank: number }[] = [];

  for (const c of COUNTRY_CALLING_CODES) {
    const primary = normalizeCountryQuery(language === 'en' ? c.en : c.es);
    const secondary = normalizeCountryQuery(language === 'en' ? c.es : c.en);
    const aliases = (c.aliases ?? []).map(normalizeCountryQuery);

    let rank = -1;
    if (digitsOnly && (startsWithPlus || /^\d+$/.test(q))) {
      if (c.dial === digitsOnly) {
        rank = c.iso === 'US' ? 0 : 1;
      } else if (c.dial.startsWith(digitsOnly)) {
        rank = 2;
      }
    }

    if (rank < 0) {
      if (primary === q || secondary === q || c.iso.toLowerCase() === q || aliases.includes(q)) {
        rank = 0;
      } else if (
        primary.startsWith(q) ||
        secondary.startsWith(q) ||
        aliases.some((a) => a.startsWith(q))
      ) {
        rank = 1;
      } else if (
        primary.includes(q) ||
        secondary.includes(q) ||
        aliases.some((a) => a.includes(q)) ||
        (digitsOnly.length > 0 && c.dial === digitsOnly)
      ) {
        rank = 2;
      }
    }

    if (rank >= 0) {
      scored.push({ country: c, rank });
    }
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const nameA = language === 'en' ? a.country.en : a.country.es;
    const nameB = language === 'en' ? b.country.en : b.country.es;
    return nameA.localeCompare(nameB, language);
  });

  return scored.map((s) => s.country);
}

/**
 * Formats national digits gently as the user types using authentic per-country spacing
 * without ever trapping backspace or mangling partial input.
 */
export function formatNationalPhone(
  rawDigits: string,
  country: CountryCallingCode,
): string {
  const digits = rawDigits.replace(/\D/g, '').slice(0, 15);
  if (!digits) return '';

  // NANP (+1): US, Canada, Puerto Rico, Dominican Republic, Caribbean -> (209) 555-0140
  if (country.dial === '1') {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    if (digits.length <= 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10)}`;
  }

  // Colombia (+57): 300 555 0140 (3-3-4)
  if (country.iso === 'CO') {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    if (digits.length <= 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10)}`;
  }

  // Mexico (+52): CDMX (55), Guadalajara (33), Monterrey (81) -> 55 1234 5678; others -> 664 123 4567
  if (country.iso === 'MX') {
    const twoDigitArea =
      digits.startsWith('55') || digits.startsWith('33') || digits.startsWith('81');
    if (twoDigitArea) {
      if (digits.length <= 2) return digits;
      if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
      if (digits.length <= 10) return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
      return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6, 10)} ${digits.slice(10)}`;
    }
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    if (digits.length <= 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10)}`;
  }

  // 8-digit Central America (GT, SV, HN, NI, CR, PA, HT): 5512 3456
  if (['GT', 'SV', 'HN', 'NI', 'CR', 'PA', 'HT'].includes(country.iso)) {
    if (digits.length <= 4) return digits;
    if (digits.length <= 8) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
  }

  // 9-digit Spain / Peru / Portugal: 612 345 678
  if (['ES', 'PE', 'PT'].includes(country.iso)) {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }

  // Brazil (+55): 11 98765-4321 (11-digit mobile) / 11 3456-7890 (10-digit)
  if (country.iso === 'BR') {
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 10) return `${digits.slice(0, 2)} ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }

  // Default readable international grouping (3-3-4+)
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  if (digits.length <= 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)} ${digits.slice(10)}`;
}

// Sorted longest-dial-code-first so `+502` matches before `+5`, `+593` before `+59`, etc.
const DIAL_MATCH_ORDER: readonly CountryCallingCode[] = [...COUNTRY_CALLING_CODES].sort(
  (a, b) => {
    if (b.dial.length !== a.dial.length) return b.dial.length - a.dial.length;
    if (a.iso === 'US') return -1;
    if (b.iso === 'US') return 1;
    if (a.iso === 'RU') return -1;
    if (b.iso === 'RU') return 1;
    return 0;
  },
);

const NANP_AREA_COUNTRIES = COUNTRY_CALLING_CODES.filter(
  (c) => c.dial === '1' && c.nanpAreaCodes && c.nanpAreaCodes.length > 0,
);

function resolveDialMatch(
  allDigits: string,
  fallbackCountry: CountryCallingCode,
): { country: CountryCallingCode; nationalDigits: string } | null {
  if (!allDigits) return null;

  // Prefer fallback country first if its exact dial code matches (handles shared codes like +1 CA vs US, +7 KZ vs RU)
  if (allDigits.startsWith(fallbackCountry.dial)) {
    const rest = allDigits.slice(fallbackCountry.dial.length);
    if (fallbackCountry.dial === '1' && rest.length >= 3) {
      const area = rest.slice(0, 3);
      const specificNanp = NANP_AREA_COUNTRIES.find((c) => c.nanpAreaCodes?.includes(area));
      if (specificNanp) {
        return { country: specificNanp, nationalDigits: rest };
      }
    }
    return { country: fallbackCountry, nationalDigits: rest };
  }

  // Otherwise match longest dial code
  for (const candidate of DIAL_MATCH_ORDER) {
    if (allDigits.startsWith(candidate.dial)) {
      const rest = allDigits.slice(candidate.dial.length);
      if (candidate.dial === '1' && rest.length >= 3) {
        const area = rest.slice(0, 3);
        const specificNanp = NANP_AREA_COUNTRIES.find((c) => c.nanpAreaCodes?.includes(area));
        if (specificNanp) {
          return { country: specificNanp, nationalDigits: rest };
        }
      }
      return { country: candidate, nationalDigits: rest };
    }
  }
  return null;
}

export interface ParsedChurchPhone {
  country: CountryCallingCode;
  nationalDigits: string;
  formattedNational: string;
  hadInternationalPrefix: boolean;
}

/**
 * Parses a stored or pasted phone number into `{ country, nationalDigits, formattedNational }`.
 * - Recognizes `+57 300 555 0140`, `+1 (408) 375-0157`, `0057 300...`, etc.
 * - Falls back cleanly to `fallbackCountry` for local numbers like `(408) 375-0157`.
 */
export function parseStoredPhone(
  raw?: string | null,
  fallbackCountry: CountryCallingCode = DEFAULT_COUNTRY,
): ParsedChurchPhone {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return {
      country: fallbackCountry,
      nationalDigits: '',
      formattedNational: '',
      hadInternationalPrefix: false,
    };
  }

  const startsPlus = trimmed.startsWith('+');
  const startsDoubleZero = !startsPlus && trimmed.startsWith('00') && trimmed.replace(/\D/g, '').length >= 9;

  if (startsPlus || startsDoubleZero) {
    const rawDigits = trimmed.replace(/\D/g, '');
    const intlDigits = startsDoubleZero ? rawDigits.slice(2) : rawDigits;
    const matched = resolveDialMatch(intlDigits, fallbackCountry);
    if (matched) {
      return {
        country: matched.country,
        nationalDigits: matched.nationalDigits,
        formattedNational: formatNationalPhone(matched.nationalDigits, matched.country),
        hadInternationalPrefix: true,
      };
    }
  }

  let digits = trimmed.replace(/\D/g, '');
  // Handle pasted 11-digit NANP numbers starting with '1' (e.g. "1 (408) 375-0157") when on a +1 country
  if (fallbackCountry.dial === '1' && digits.length === 11 && digits.startsWith('1')) {
    const rest = digits.slice(1);
    const area = rest.slice(0, 3);
    const specificNanp = NANP_AREA_COUNTRIES.find((c) => c.nanpAreaCodes?.includes(area));
    const country = specificNanp ?? fallbackCountry;
    return {
      country,
      nationalDigits: rest,
      formattedNational: formatNationalPhone(rest, country),
      hadInternationalPrefix: true,
    };
  }

  // Clamp national digits cleanly
  digits = digits.slice(0, 15);
  return {
    country: fallbackCountry,
    nationalDigits: digits,
    formattedNational: formatNationalPhone(digits, fallbackCountry),
    hadInternationalPrefix: false,
  };
}

/**
 * Composes a clean international E.164 display string (`+57 300 555 0140`, `+1 (209) 555-0140`).
 * Returns `""` when no national digits have been entered (never outputs bare `"+1"`).
 * Always stays within the 32-character Cloudflare Worker `cleanPhone` limit.
 */
export function composeInternationalPhone(
  country: CountryCallingCode,
  nationalDigits: string,
): string {
  const digits = nationalDigits.replace(/\D/g, '');
  if (!digits) return '';
  const formatted = formatNationalPhone(digits, country);
  const full = `+${country.dial} ${formatted}`;
  if (full.length <= 32) return full;
  // Compact fallback if a very long international number exceeds 32 chars with spaces
  return `+${country.dial} ${digits}`.slice(0, 32);
}

/**
 * Exact parity with Cloudflare Worker `cleanPhone` (`workers/ebp-auth-sync/community.js`):
 * Empty is valid (optional field); non-empty must match `/^[+0-9()\s.-]{5,32}$/`
 * with at least 7 total digits (or at least 7 national digits when using a country code).
 */
export function isValidOptionalChurchPhone(raw?: string | null): boolean {
  const s = (raw ?? '').trim();
  if (!s) return true;
  if (!/^[+0-9()\s.-]{5,32}$/.test(s)) return false;
  const digitCount = s.replace(/\D/g, '').length;
  return digitCount >= 7 && digitCount <= 16;
}

/** Exact parity with Cloudflare Worker `cleanPublicEmail`. */
export function isValidOptionalChurchEmail(raw?: string | null): boolean {
  const s = (raw ?? '').trim().toLowerCase();
  if (!s) return true;
  return s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

/** Exact parity with Cloudflare Worker `cleanPublicWebsite` (pure, zero URL-polyfill risk on Hermes). */
export function isValidOptionalChurchWebsite(raw?: string | null): boolean {
  const s = (raw ?? '').trim();
  if (!s) return true;
  if (s.length > 240 || /\s/.test(s)) return false;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  return /^https?:\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)(?::\d{1,5})?(?:[/?#].*)?$/i.test(
    withProto,
  );
}

/**
 * Builds the localized section list for the native Country Picker sheet:
 * - `suggested`: detected church country (if any) + top Americas/Spain countries
 * - `all`: every country sorted alphabetically in the active language
 */
export function buildCountryPickerSections(
  language: 'es' | 'en' = 'es',
  preferredIso?: string | null,
): {
  suggested: CountryCallingCode[];
  all: CountryCallingCode[];
} {
  const suggestedIsos: string[] = [];
  const pref = preferredIso ? findCountryByIso(preferredIso) : null;
  if (pref) suggestedIsos.push(pref.iso);
  for (const iso of SUGGESTED_COUNTRY_ISOS) {
    if (!suggestedIsos.includes(iso)) suggestedIsos.push(iso);
  }
  const suggested = suggestedIsos
    .map((iso) => BY_ISO.get(iso))
    .filter((c): c is CountryCallingCode => Boolean(c));

  const all = [...COUNTRY_CALLING_CODES].sort((a, b) => {
    const nameA = language === 'en' ? a.en : a.es;
    const nameB = language === 'en' ? b.en : b.es;
    return nameA.localeCompare(nameB, language);
  });

  return { suggested, all };
}
