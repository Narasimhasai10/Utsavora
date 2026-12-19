/**
 * Fixed amenities list and custom amenity validation/sanitization helpers.
 * Matches frontend AVAILABLE_AMENITIES in VendorDetails.jsx & VendorHalls.jsx.
 */

export const FIXED_AMENITIES = [
  'Parking',
  'Generator',
  'Dining area',
  'Bridal room',
  'Stage',
  'Sound system',
  'Lift',
  'Valet',
];

export const MAX_CUSTOM_AMENITIES = 20;
export const MIN_AMENITY_LENGTH = 2;
export const MAX_AMENITY_LENGTH = 40;

const FIXED_SET_LOWER = new Set(FIXED_AMENITIES.map((a) => a.toLowerCase()));

/**
 * Strips HTML tags and normalizes whitespace.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizeAmenityText(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validates and sanitizes a combined amenities list (fixed + custom) or separate lists.
 * Returns { valid: true, amenities: string[], customCount: number }
 * or { valid: false, error: { code, message } }.
 *
 * Rules:
 * - Trim text, strip HTML tags
 * - Each custom amenity: 2 to 40 characters
 * - No duplicates (case-insensitive) among custom amenities or matching fixed options
 * - Max 20 custom amenities
 *
 * @param {Array<string>} amenities
 * @returns {{ valid: boolean, amenities?: string[], error?: { code: string, message: string } }}
 */
export function validateAmenitiesList(amenities) {
  if (!Array.isArray(amenities)) {
    return { valid: true, amenities: [] };
  }

  const fixedSeen = new Set();
  const customSeen = new Set();
  const fixedOut = [];
  const customOut = [];

  for (const item of amenities) {
    if (typeof item !== 'string') {
      return {
        valid: false,
        error: { code: 'INVALID_AMENITY', message: 'Each amenity must be text.' },
      };
    }

    const cleaned = sanitizeAmenityText(item);
    const lower = cleaned.toLowerCase();

    if (FIXED_SET_LOWER.has(lower)) {
      if (!fixedSeen.has(lower)) {
        fixedSeen.add(lower);
        const canonical = FIXED_AMENITIES.find((a) => a.toLowerCase() === lower) || cleaned;
        fixedOut.push(canonical);
      }
      continue;
    }

    // Custom amenity
    if (cleaned.length < MIN_AMENITY_LENGTH || cleaned.length > MAX_AMENITY_LENGTH) {
      return {
        valid: false,
        error: {
          code: 'AMENITY_LENGTH',
          message: `Custom amenities must be between ${MIN_AMENITY_LENGTH} and ${MAX_AMENITY_LENGTH} characters.`,
        },
      };
    }

    if (customSeen.has(lower)) {
      return {
        valid: false,
        error: {
          code: 'DUPLICATE_AMENITY',
          message: `Duplicate amenity "${cleaned}" is not allowed.`,
        },
      };
    }

    if (customOut.length >= MAX_CUSTOM_AMENITIES) {
      return {
        valid: false,
        error: {
          code: 'AMENITY_LIMIT',
          message: `You can add at most ${MAX_CUSTOM_AMENITIES} custom amenities.`,
        },
      };
    }

    customSeen.add(lower);
    customOut.push(cleaned);
  }

  return {
    valid: true,
    amenities: [...fixedOut, ...customOut],
    fixed: fixedOut,
    custom: customOut,
  };
}

/**
 * Validates adding a single custom amenity against existing amenities.
 */
export function validateSingleCustomAmenity(raw, existingAmenities = []) {
  const cleaned = sanitizeAmenityText(raw);
  if (cleaned.length < MIN_AMENITY_LENGTH || cleaned.length > MAX_AMENITY_LENGTH) {
    return {
      valid: false,
      error: {
        code: 'AMENITY_LENGTH',
        message: `Custom amenity must be between ${MIN_AMENITY_LENGTH} and ${MAX_AMENITY_LENGTH} characters.`,
      },
    };
  }
  const lower = cleaned.toLowerCase();
  if (FIXED_SET_LOWER.has(lower)) {
    return {
      valid: false,
      error: {
        code: 'DUPLICATE_AMENITY',
        message: `"${cleaned}" already exists in the standard options.`,
      },
    };
  }
  const existingCustom = existingAmenities.filter((a) => !FIXED_SET_LOWER.has(String(a).toLowerCase()));
  if (existingAmenities.some((a) => String(a).trim().toLowerCase() === lower)) {
    return {
      valid: false,
      error: {
        code: 'DUPLICATE_AMENITY',
        message: `"${cleaned}" has already been added.`,
      },
    };
  }
  if (existingCustom.length >= MAX_CUSTOM_AMENITIES) {
    return {
      valid: false,
      error: {
        code: 'AMENITY_LIMIT',
        message: `Maximum ${MAX_CUSTOM_AMENITIES} custom amenities allowed.`,
      },
    };
  }
  return { valid: true, value: cleaned };
}
