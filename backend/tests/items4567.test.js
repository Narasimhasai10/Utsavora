import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Socket } from "node:net";
import { prisma } from "../src/utils/prisma.js";
import app from "../src/app.js";
import { signAccessToken } from "../src/utils/jwt.js";
import { getTodayIST } from "../src/utils/dateIST.js";
import { validateAmenitiesList } from "../src/modules/vendor-docs-storage/amenities.js";

function requestApp(appInstance, { method = "GET", url, headers = {}, body = null }) {
  return new Promise((resolve) => {
    const socket = new Socket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    const lowerHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    const bodyBuf = body
      ? Buffer.from(typeof body === "string" ? body : JSON.stringify(body))
      : null;
    if (bodyBuf) {
      if (!lowerHeaders["content-type"]) lowerHeaders["content-type"] = "application/json";
      lowerHeaders["content-length"] = String(bodyBuf.length);
    }
    req.headers = { host: "localhost", ...lowerHeaders };

    const res = new http.ServerResponse(req);
    res.assignSocket(socket);

    const chunks = [];
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.from(chunk));
      const text = Buffer.concat(chunks).toString("utf8");
      let json = null;
      try { json = JSON.parse(text); } catch {}
      resolve({ status: res.statusCode, headers: res.getHeaders(), text, json });
    };

    appInstance(req, res);
    if (bodyBuf) req.push(bodyBuf);
    req.push(null);
  });
}

function addDays(ymd, delta) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

describe("Items 4, 5, 6 & 7: Blocked Dates, Reviews, Custom Amenities, Vendor Cancel AI Alert", () => {
  let city;
  let customerA;
  let customerB;
  let vendor1;
  let vendor2;
  let tokenA;
  let tokenB;
  let tokenV1;
  let branch1;
  let branch2;
  let branchBlocked;
  const todayIST = getTodayIST();
  const futureBlocked = addDays(todayIST, 20);
  const futureOpen = addDays(todayIST, 25);
  const futureSpanStart = addDays(todayIST, 19);
  const futureSpanEnd = addDays(todayIST, 21);
  const pastDate = addDays(todayIST, -5);

  before(async () => {
    city = await prisma.city.findFirst();
    const s = Date.now().toString().slice(-6);

    customerA = await prisma.user.create({
      data: { role: "user", name: "Item Test Customer A", phone: `9310${s}`, email: `custA_${s}@example.com`, passwordHash: "h" }
    });
    customerB = await prisma.user.create({
      data: { role: "user", name: "Item Test Customer B", phone: `9311${s}`, email: `custB_${s}@example.com`, passwordHash: "h" }
    });
    vendor1 = await prisma.user.create({
      data: { role: "vendor", name: "Item Test Vendor 1", phone: `9312${s}`, username: `itv1_${s}`, email: `itv1_${s}@example.com`, passwordHash: "h" }
    });
    vendor2 = await prisma.user.create({
      data: { role: "vendor", name: "Item Test Vendor 2", phone: `9313${s}`, username: `itv2_${s}`, email: `itv2_${s}@example.com`, passwordHash: "h" }
    });

    tokenA = signAccessToken({ userId: customerA.id, role: "user" });
    tokenB = signAccessToken({ userId: customerB.id, role: "user" });
    tokenV1 = signAccessToken({ userId: vendor1.id, role: "vendor" });

    branch1 = await prisma.branch.create({
      data: {
        vendorId: vendor1.id,
        kind: "hall",
        name: `Test Hall Primary ${s}`,
        cityId: city.id,
        status: "live",
        amenities: JSON.stringify(["Parking", "Stage"]),
        hallDetails: {
          create: { capacity: 500, acMode: "both", priceFullDayNonAc: 50000, priceFullDayAc: 70000, parking: "50 cars", rooms: 2 }
        }
      }
    });

    branch2 = await prisma.branch.create({
      data: {
        vendorId: vendor2.id,
        kind: "hall",
        name: `Test Hall Alt Available ${s}`,
        cityId: city.id,
        status: "live",
        ratingAvg: 4.8,
        ratingCount: 15,
        amenities: JSON.stringify(["Parking", "Stage"]),
        hallDetails: {
          create: { capacity: 600, acMode: "both", priceFullDayNonAc: 52000, priceFullDayAc: 72000, parking: "60 cars", rooms: 3 }
        }
      }
    });

    branchBlocked = await prisma.branch.create({
      data: {
        vendorId: vendor2.id,
        kind: "hall",
        name: `Test Hall Alt Blocked ${s}`,
        cityId: city.id,
        status: "live",
        ratingAvg: 5.0,
        ratingCount: 40,
        amenities: JSON.stringify(["Parking"]),
        hallDetails: {
          create: { capacity: 600, acMode: "both", priceFullDayNonAc: 50000, priceFullDayAc: 70000, parking: "60 cars", rooms: 3 }
        }
      }
    });

    // Block futureBlocked on branch1 with a private reason that MUST NOT leak publicly
    await prisma.availabilityBlock.create({
      data: { branchId: branch1.id, date: futureBlocked, reason: "SECRET_FAMILY_WEDDING_DO_NOT_LEAK" }
    });
    // Also block futureOpen on branchBlocked so AI alternatives must exclude it
    await prisma.availabilityBlock.create({
      data: { branchId: branchBlocked.id, date: futureOpen, reason: "PRIVATE_BLOCK" }
    });
  });

  test("Item 4: GET /vendors/:id returns upcoming blockedDates without private reason", async () => {
    const res = await requestApp(app, { method: "GET", url: `/api/v1/vendors/${branch1.id}` });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.data.blockedDates));
    assert.ok(res.json.data.blockedDates.includes(futureBlocked));
    assert.equal(res.text.includes("SECRET_FAMILY_WEDDING_DO_NOT_LEAK"), false);
  });

  test("Item 4: POST /bookings rejects single blocked date and multi-day span containing blocked date", async () => {
    const r1 = await requestApp(app, {
      method: "POST",
      url: "/api/v1/bookings",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { branchId: branch1.id, startDate: futureBlocked, endDate: futureBlocked, guests: 200 }
    });
    assert.equal(r1.status, 409);
    assert.equal(r1.json.error.code, "DATE_BLOCKED");

    const r2 = await requestApp(app, {
      method: "POST",
      url: "/api/v1/bookings",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { branchId: branch1.id, startDate: futureSpanStart, endDate: futureSpanEnd, guests: 200 }
    });
    assert.equal(r2.status, 409);
    assert.equal(r2.json.error.code, "DATE_BLOCKED");
  });

  test("Item 4: Payments create-order and confirm reject if vendor blocks date after booking creation", async () => {
    const lateBlockDate = addDays(todayIST, 40);
    const created = await requestApp(app, {
      method: "POST",
      url: "/api/v1/bookings",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { branchId: branch1.id, startDate: lateBlockDate, endDate: lateBlockDate, guests: 200 }
    });
    assert.equal(created.status, 201);
    const bookingId = created.json.data.id;

    // Vendor blocks date AFTER user created booking hold
    await prisma.availabilityBlock.create({
      data: { branchId: branch1.id, date: lateBlockDate, reason: "Sudden block" }
    });

    const orderRes = await requestApp(app, {
      method: "POST",
      url: "/api/v1/payments/create-order",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { bookingId }
    });
    assert.equal(orderRes.status, 409);
    assert.equal(orderRes.json.error.code, "DATE_BLOCKED");

    const confirmRes = await requestApp(app, {
      method: "POST",
      url: "/api/v1/payments/confirm",
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { bookingId }
    });
    assert.equal(confirmRes.status, 409);
    assert.equal(confirmRes.json.error.code, "DATE_BLOCKED");
  });

  test("Item 5: Review rules enforce paid/confirmed + past IST date, block cancelled/unpaid/future, and block duplicates", async () => {
    const makeBooking = async (overrides) => prisma.booking.create({
      data: {
        code: `RV-${Math.floor(Math.random() * 900000) + 100000}`,
        userId: customerA.id,
        vendorId: vendor1.id,
        branchId: branch1.id,
        kind: "hall",
        eventType: "wedding",
        startDate: futureOpen,
        endDate: futureOpen,
        slot: "full_day",
        guests: 200,
        options: "{}",
        priceBreakdown: "{}",
        subtotal: 50000,
        gst: 9000,
        total: 59000,
        commission: 5000,
        vendorPayout: 45000,
        status: "confirmed",
        paymentStatus: "paid",
        ...overrides
      }
    });

    const futurePaid = await makeBooking({ startDate: futureOpen, endDate: futureOpen, status: "confirmed", paymentStatus: "paid" });
    const cancelledPaid = await makeBooking({ startDate: pastDate, endDate: pastDate, status: "cancelled_by_user", paymentStatus: "paid" });
    const unpaidPast = await makeBooking({ startDate: pastDate, endDate: pastDate, status: "pending_payment", paymentStatus: "unpaid" });
    const pastConfirmedPaid = await makeBooking({ startDate: pastDate, endDate: pastDate, status: "confirmed", paymentStatus: "paid" });

    for (const bk of [futurePaid, cancelledPaid, unpaidPast]) {
      const r = await requestApp(app, {
        method: "POST",
        url: `/api/v1/bookings/${bk.id}/review`,
        headers: { Authorization: `Bearer ${tokenA}` },
        body: { rating: 5, comment: "Nice" }
      });
      assert.equal(r.status, 400);
      assert.equal(r.json.error.code, "REVIEW_NOT_ALLOWED");
    }

    const ok = await requestApp(app, {
      method: "POST",
      url: `/api/v1/bookings/${pastConfirmedPaid.id}/review`,
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { rating: 5, comment: "Great event!" }
    });
    assert.equal(ok.status, 201);

    // Duplicate review rejected
    const dup = await requestApp(app, {
      method: "POST",
      url: `/api/v1/bookings/${pastConfirmedPaid.id}/review`,
      headers: { Authorization: `Bearer ${tokenA}` },
      body: { rating: 4, comment: "Second try" }
    });
    assert.equal(dup.status, 400);
    assert.equal(dup.json.error.code, "REVIEW_EXISTS");
  });

  test("Item 6: Custom amenity validation (trim, HTML strip, length, duplicates, max 20)", () => {
    const clean = validateAmenitiesList(["Parking", "  <b>Rooftop Terrace</b>  ", "Valet"]);
    assert.equal(clean.valid, true);
    assert.deepEqual(clean.amenities, ["Parking", "Valet", "Rooftop Terrace"]);

    assert.equal(validateAmenitiesList(["a"]).valid, false);
    assert.equal(validateAmenitiesList(["x".repeat(41)]).valid, false);
    assert.equal(validateAmenitiesList(["Rooftop", "rooftop"]).valid, false);
    const twentyOne = Array.from({ length: 21 }, (_, i) => `CustomAmenity${i}`);
    assert.equal(validateAmenitiesList(twentyOne).valid, false);
    assert.equal(validateAmenitiesList(twentyOne.slice(0, 20)).valid, true);
  });

  test("Item 7: Vendor cancel requires 10-300 char reason, persists owner-only AI alert, and excludes blocked alternatives", async () => {
    const booking = await prisma.booking.create({
      data: {
        code: `CN-${Math.floor(Math.random() * 900000) + 100000}`,
        userId: customerA.id,
        vendorId: vendor1.id,
        branchId: branch1.id,
        kind: "hall",
        eventType: "wedding",
        startDate: futureOpen,
        endDate: futureOpen,
        slot: "full_day",
        guests: 300,
        options: "{}",
        priceBreakdown: "{}",
        subtotal: 50000,
        gst: 9000,
        total: 59000,
        commission: 5000,
        vendorPayout: 45000,
        status: "confirmed",
        paymentStatus: "paid"
      }
    });

    // Missing or too short reason -> 400
    const badShort = await requestApp(app, {
      method: "POST",
      url: `/api/v1/bookings/${booking.id}/cancel`,
      headers: { Authorization: `Bearer ${tokenV1}` },
      body: { reason: "short" }
    });
    assert.equal(badShort.status, 400);
    assert.equal(badShort.json.error.code, "CANCEL_REASON_REQUIRED");

    // Too long reason -> 400
    const badLong = await requestApp(app, {
      method: "POST",
      url: `/api/v1/bookings/${booking.id}/cancel`,
      headers: { Authorization: `Bearer ${tokenV1}` },
      body: { reason: "x".repeat(301) }
    });
    assert.equal(badLong.status, 400);
    assert.equal(badLong.json.error.code, "CANCEL_REASON_REQUIRED");

    // Valid cancellation reason
    const exactReason = "Urgent electrical repair required in the main hall.";
    const okCancel = await requestApp(app, {
      method: "POST",
      url: `/api/v1/bookings/${booking.id}/cancel`,
      headers: { Authorization: `Bearer ${tokenV1}` },
      body: { reason: exactReason }
    });
    assert.equal(okCancel.status, 200);
    assert.equal(okCancel.json.data.status, "cancelled_by_vendor");

    // Owner customerA sees the AI cancellation alert with exact reason and available alt (NOT blocked alt, NOT vendor1)
    const notifA = await requestApp(app, {
      method: "GET",
      url: "/api/v1/notifications",
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(notifA.status, 200);
    const alert = notifA.json.data.find((n) => n.type === "ai_vendor_cancelled" && n.body.includes(booking.code));
    assert.ok(alert, "Expected ai_vendor_cancelled notification for booking owner");
    const payload = JSON.parse(alert.body);
    assert.equal(payload.reason, exactReason);
    assert.ok(Array.isArray(payload.alternatives));
    assert.ok(payload.alternatives.some((a) => a.id === branch2.id), "Available alternative branch2 should be suggested");
    assert.equal(payload.alternatives.some((a) => a.id === branchBlocked.id), false, "Blocked branch must NOT be suggested");
    assert.equal(payload.alternatives.some((a) => a.id === branch1.id), false, "Cancelling vendor branch must NOT be suggested");

    // Non-owner customerB MUST NOT see customerA's alert
    const notifB = await requestApp(app, {
      method: "GET",
      url: "/api/v1/notifications",
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(notifB.status, 200);
    assert.equal(notifB.json.data.some((n) => n.body && n.body.includes(booking.code)), false);
  });
});
