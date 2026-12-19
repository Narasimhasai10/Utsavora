import { prisma } from '../../utils/prisma.js';
import { storageAdapter } from '../../adapters/storage/index.js';
import { getDateRangeIST } from '../../utils/dateIST.js';

/**
 * Safely parses JSON array field (SQLite stores strings).
 */
function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (!val || typeof val !== 'string') return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Computes an estimated comparable price for a candidate branch.
 */
function getBranchPrice(branch, booking) {
  if (branch.kind === 'hall') {
    const hd = branch.hallDetails;
    if (!hd) return 0;
    if (booking.slot === 'half_day' && hd.priceHalfDay) return hd.priceHalfDay;
    if (booking.acMode === 'ac' && hd.priceFullDayAc) return hd.priceFullDayAc;
    return hd.priceFullDayNonAc || hd.priceFullDayAc || 0;
  }
  if (branch.kind === 'catering') {
    const rates = branch.plateRates || [];
    if (rates.length === 0) return 0;
    const avgPlate = rates.reduce((sum, r) => sum + (r.price || 0), 0) / rates.length;
    return Math.round(avgPlate * (booking.guests || 100));
  }
  return 0;
}

/**
 * Finds the top 3 available alternative vendors of the same category after a vendor cancels.
 *
 * Filters:
 * - Same kind (hall for hall, catering for catering, etc.)
 * - Same city
 * - Excludes cancelling vendor and cancelling branch
 * - Status === 'live'
 * - Available on EVERY date in booking's [startDate..endDate] span:
 *   NOT in AvailabilityBlock AND NOT actively booked in BookingDate
 * - Budget within +/-20% of original booking subtotal (relaxed first if no match)
 * - Capacity >= booking.guests (relaxed second if still no match)
 *
 * Ranking: ratingAvg, ratingCount, amenity overlap, closeness to original price.
 *
 * @param {object} booking Prisma booking (with branch incl. city, hallDetails, plateRates)
 * @param {object} [options]
 * @returns {Promise<{ alternatives: Array, relaxed: string[] }>}
 */
export async function findCancellationAlternatives(booking, options = {}) {
  const db = options.prisma || prisma;
  const maxResults = options.maxResults || 3;

  const branch = booking.branch;
  if (!branch) {
    return { alternatives: [], relaxed: [] };
  }

  const targetKind = booking.kind || branch.kind;
  const targetCityId = branch.cityId;
  const targetGuests = Number(booking.guests || 0);
  const originalPrice = Number(booking.subtotal || booking.total || 0);
  const originalAmenities = new Set(parseJsonArray(branch.amenities).map((a) => String(a).toLowerCase()));
  const dateStrings = getDateRangeIST(booking.startDate, booking.endDate || booking.startDate);

  const candidates = await db.branch.findMany({
    where: {
      kind: targetKind,
      cityId: targetCityId,
      status: 'live',
      id: { not: branch.id },
      vendorId: { not: booking.vendorId },
    },
    include: {
      city: true,
      hallDetails: true,
      catererDetails: true,
      plateRates: true,
      photos: { orderBy: { sortOrder: 'asc' } },
      blocks: {
        where: dateStrings.length > 0 ? { date: { in: dateStrings } } : undefined,
      },
      bookingDates: {
        where: dateStrings.length > 0
          ? { date: { in: dateStrings }, isActive: true }
          : { isActive: true },
      },
    },
  });

  // Strictly enforce availability (respects blocked dates from Item 4 and active bookings)
  const available = candidates.filter((c) => {
    const hasBlock = (c.blocks || []).some((bl) => dateStrings.includes(bl.date));
    if (hasBlock) return false;
    const hasBooking = (c.bookingDates || []).some((bd) => {
      if (!dateStrings.includes(bd.date) || !bd.isActive) return false;
      if (booking.slot === 'full_day' || bd.slot === 'full_day') return true;
      return bd.slot === booking.slot;
    });
    return !hasBooking;
  });

  if (available.length === 0) {
    return { alternatives: [], relaxed: [] };
  }

  // Gather FileRecords for cover photos
  const coverFileIds = new Set();
  for (const c of available) {
    if (c.coverPhotoId) coverFileIds.add(c.coverPhotoId);
    const cov = (c.photos || []).find((p) => p.isCover) || (c.photos || [])[0];
    if (cov?.fileId) coverFileIds.add(cov.fileId);
  }
  const fileRecords = coverFileIds.size > 0
    ? await db.fileRecord.findMany({ where: { id: { in: Array.from(coverFileIds) } } })
    : [];
  const fileUrlMap = new Map();
  for (const fr of fileRecords) {
    fileUrlMap.set(fr.id, storageAdapter.getUrl(fr.path));
  }

  const minPrice = originalPrice > 0 ? originalPrice * 0.8 : 0;
  const maxPrice = originalPrice > 0 ? originalPrice * 1.2 : Infinity;

  const fitsBudget = (c) => {
    if (originalPrice <= 0) return true;
    const p = getBranchPrice(c, booking);
    if (p <= 0) return true;
    return p >= minPrice && p <= maxPrice;
  };

  const fitsCapacity = (c) => {
    if (targetKind !== 'hall' || targetGuests <= 0) return true;
    const cap = Number(c.hallDetails?.capacity || 0);
    return cap >= targetGuests;
  };

  // Tiered relaxation: strict -> relax budget -> relax capacity
  let pool = available.filter((c) => fitsBudget(c) && fitsCapacity(c));
  const relaxed = [];

  if (pool.length === 0) {
    pool = available.filter((c) => fitsCapacity(c));
    if (pool.length > 0) {
      relaxed.push('budget');
    } else {
      pool = available;
      if (originalPrice > 0) relaxed.push('budget');
      if (targetKind === 'hall' && targetGuests > 0) relaxed.push('capacity');
    }
  }

  const scored = pool.map((c) => {
    const price = getBranchPrice(c, booking);
    const ratingAvg = Number(c.ratingAvg || 0);
    const ratingCount = Number(c.ratingCount || 0);
    const cAmenities = parseJsonArray(c.amenities).map((a) => String(a).toLowerCase());
    const overlapCount = originalAmenities.size > 0
      ? cAmenities.filter((a) => originalAmenities.has(a)).length
      : 0;
    const amenityScore = originalAmenities.size > 0 ? overlapCount / originalAmenities.size : 0;
    const priceDiffRatio = originalPrice > 0 && price > 0
      ? Math.min(1, Math.abs(price - originalPrice) / originalPrice)
      : 0;
    const closenessScore = 1 - priceDiffRatio;

    const score =
      (ratingAvg / 5) * 45 +
      Math.min(1, ratingCount / 20) * 20 +
      amenityScore * 15 +
      closenessScore * 20;

    const covPhoto = (c.photos || []).find((p) => p.isCover) || (c.photos || [])[0];
    const image =
      (c.coverPhotoId && (fileUrlMap.get(c.coverPhotoId) || (c.coverPhotoId.startsWith('/uploads') ? c.coverPhotoId : null))) ||
      (covPhoto?.fileId && (fileUrlMap.get(covPhoto.fileId) || (covPhoto.fileId.startsWith('/uploads') ? covPhoto.fileId : null))) ||
      null;

    return {
      score,
      id: c.id,
      name: c.name,
      kind: c.kind,
      city: c.city?.city || '',
      area: c.area || '',
      price,
      ratingAvg: Number(ratingAvg.toFixed(1)),
      ratingCount,
      capacity: c.hallDetails?.capacity || null,
      image,
      amenities: parseJsonArray(c.amenities),
    };
  });

  scored.sort((a, b) => b.score - a.score || b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);

  return {
    alternatives: scored.slice(0, maxResults).map(({ score, ...rest }) => rest),
    relaxed,
  };
}
