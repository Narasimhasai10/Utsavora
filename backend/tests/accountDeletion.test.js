import { test, describe } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Socket } from "node:net";
import { prisma } from "../src/utils/prisma.js";
import app from "../src/app.js";
import { signAccessToken } from "../src/utils/jwt.js";
import { storageAdapter } from "../src/adapters/storage/index.js";

function requestApp(appInstance, { method = "DELETE", url, headers = {}, body = null }) {
  return new Promise((resolve) => {
    const socket = new Socket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    const lowerHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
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
    if (body) req.push(Buffer.from(typeof body === "string" ? body : JSON.stringify(body)));
    req.push(null);
  });
}

describe("Account Deletion Endpoints (User & Vendor)", () => {
  test("1. Rejects unauthenticated DELETE requests with 401", async () => {
    const userRes = await requestApp(app, { method: "DELETE", url: "/api/v1/users/me" });
    const vendorRes = await requestApp(app, { method: "DELETE", url: "/api/v1/vendors/me" });
    assert.equal(userRes.status, 401);
    assert.equal(vendorRes.status, 401);
  });

  test("2. Rejects cross-role DELETE requests with 403", async () => {
    const city = await prisma.city.findFirst();
    const suffix = Date.now().toString().slice(-6);
    const u = await prisma.user.create({
      data: {
        role: "user",
        name: "Role Test User",
        phone: `9110${suffix}`,
        email: `roleuser_${suffix}@example.com`,
        passwordHash: "hash",
        city: city?.city || "Kadapa"
      }
    });
    const v = await prisma.user.create({
      data: {
        role: "vendor",
        name: "Role Test Vendor",
        username: `rolev_${suffix}`,
        phone: `9220${suffix}`,
        passwordHash: "hash",
        city: city?.city || "Kadapa"
      }
    });

    const userToken = signAccessToken({ userId: u.id, role: "user" });
    const vendorToken = signAccessToken({ userId: v.id, role: "vendor" });

    const r1 = await requestApp(app, {
      method: "DELETE",
      url: "/api/v1/vendors/me",
      headers: { Authorization: `Bearer ${userToken}` }
    });
    const r2 = await requestApp(app, {
      method: "DELETE",
      url: "/api/v1/users/me",
      headers: { Authorization: `Bearer ${vendorToken}` }
    });

    assert.equal(r1.status, 403);
    assert.equal(r2.status, 403);

    // Cleanup
    await prisma.user.deleteMany({ where: { id: { in: [u.id, v.id] } } });
  });

  test("3. Permanently deletes User and all linked records without touching vendor", async () => {
    const city = await prisma.city.findFirst();
    assert.ok(city, "Expected at least one city in test DB");
    const suffix = (Date.now() + 1).toString().slice(-6);

    const user = await prisma.user.create({
      data: {
        role: "user",
        name: "Delete Me User",
        phone: `9330${suffix}`,
        email: `delu_${suffix}@example.com`,
        passwordHash: "hash"
      }
    });
    const vendor = await prisma.user.create({
      data: {
        role: "vendor",
        name: "Keep Me Vendor",
        username: `keepv_${suffix}`,
        phone: `9440${suffix}`,
        passwordHash: "hash"
      }
    });
    const branch = await prisma.branch.create({
      data: {
        vendorId: vendor.id,
        kind: "hall",
        name: `Keep Hall ${suffix}`,
        cityId: city.id,
        status: "verified"
      }
    });

    const savedFile = await storageAdapter.save({
      buffer: Buffer.from("avatar-bytes"),
      originalname: "avatar.png",
      mime: "image/png",
      isPublic: true
    });
    const fileRec = await prisma.fileRecord.create({
      data: {
        ownerId: user.id,
        purpose: "avatar",
        path: savedFile.path,
        mime: savedFile.mime,
        sizeBytes: savedFile.sizeBytes,
        isPublic: true
      }
    });
    await prisma.user.update({ where: { id: user.id }, data: { photoFileId: fileRec.id } });

    await prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: `rt_${suffix}`, expiresAt: new Date(Date.now() + 86400000) }
    });
    await prisma.plan.create({
      data: { userId: user.id, eventType: "wedding", cityId: city.id, input: "{}", result: "{}" }
    });
    await prisma.notification.create({
      data: { userId: user.id, type: "info", title: "Hello", body: "World" }
    });

    const booking = await prisma.booking.create({
      data: {
        code: `DEL-U-${suffix}`,
        userId: user.id,
        vendorId: vendor.id,
        branchId: branch.id,
        kind: "hall",
        eventType: "wedding",
        startDate: "2027-01-10",
        endDate: "2027-01-10",
        slot: "full_day",
        guests: 200,
        subtotal: 50000,
        gst: 9000,
        total: 59000,
        commission: 5000,
        vendorPayout: 45000,
        status: "completed",
        paymentStatus: "paid"
      }
    });
    await prisma.bookingDate.create({
      data: { bookingId: booking.id, branchId: branch.id, date: "2027-01-10", slot: "full_day", activeKey: "ACTIVE" }
    });
    await prisma.payment.create({
      data: { bookingId: booking.id, amount: 59000, status: "paid", idempotencyKey: `idem_u_${suffix}` }
    });
    await prisma.payout.create({
      data: { vendorId: vendor.id, bookingId: booking.id, gross: 50000, commission: 5000, net: 45000 }
    });
    await prisma.review.create({
      data: { bookingId: booking.id, userId: user.id, branchId: branch.id, rating: 5, comment: "Great!" }
    });
    const convo = await prisma.conversation.create({
      data: { userId: user.id, vendorId: vendor.id, branchId: branch.id }
    });
    await prisma.message.create({
      data: { conversationId: convo.id, senderId: user.id, senderRole: "user", body: "Hi!" }
    });
    await prisma.call.create({
      data: { conversationId: convo.id, callerId: user.id, calleeId: vendor.id }
    });
    await prisma.contactViolation.create({
      data: { userId: user.id, conversationId: convo.id, pattern: "phone" }
    });

    const token = signAccessToken({ userId: user.id, role: "user" });
    const res = await requestApp(app, {
      method: "DELETE",
      url: "/api/v1/users/me",
      headers: { Authorization: `Bearer ${token}` }
    });

    assert.equal(res.status, 200);
    assert.equal(res.json?.success, true);

    assert.equal(await prisma.user.findUnique({ where: { id: user.id } }), null);
    assert.equal(await prisma.booking.findUnique({ where: { id: booking.id } }), null);
    assert.equal(await prisma.conversation.findUnique({ where: { id: convo.id } }), null);
    assert.equal(await prisma.refreshToken.count({ where: { userId: user.id } }), 0);
    assert.equal(await prisma.plan.count({ where: { userId: user.id } }), 0);
    assert.equal(await prisma.notification.count({ where: { userId: user.id } }), 0);
    assert.equal(await prisma.fileRecord.findUnique({ where: { id: fileRec.id } }), null);

    // Vendor & branch must still exist
    assert.ok(await prisma.user.findUnique({ where: { id: vendor.id } }));
    assert.ok(await prisma.branch.findUnique({ where: { id: branch.id } }));

    // Cleanup remaining test vendor
    await prisma.branch.delete({ where: { id: branch.id } });
    await prisma.user.delete({ where: { id: vendor.id } });
  });

  test("4. Permanently deletes Vendor, branches, photos, documents, services & bookings without touching customer", async () => {
    const city = await prisma.city.findFirst();
    const suffix = (Date.now() + 2).toString().slice(-6);

    const customer = await prisma.user.create({
      data: {
        role: "user",
        name: "Keep Me Customer",
        phone: `9550${suffix}`,
        email: `keepc_${suffix}@example.com`,
        passwordHash: "hash"
      }
    });
    const vendor = await prisma.user.create({
      data: {
        role: "vendor",
        name: "Delete Me Vendor",
        username: `delv_${suffix}`,
        phone: `9660${suffix}`,
        passwordHash: "hash"
      }
    });
    await prisma.vendorProfile.create({
      data: { userId: vendor.id, ownerType: "hall", hallBusinessName: "Delete Hall Biz" }
    });
    const branch = await prisma.branch.create({
      data: {
        vendorId: vendor.id,
        kind: "hall",
        name: `Delete Hall ${suffix}`,
        cityId: city.id,
        status: "verified"
      }
    });
    const photoFile = await storageAdapter.save({
      buffer: Buffer.from("hall-photo-bytes"),
      originalname: "hall.png",
      mime: "image/png",
      isPublic: true
    });
    const fileRec = await prisma.fileRecord.create({
      data: {
        ownerId: vendor.id,
        purpose: "photo",
        path: photoFile.path,
        mime: photoFile.mime,
        sizeBytes: photoFile.sizeBytes,
        isPublic: true
      }
    });
    await prisma.photo.create({
      data: { branchId: branch.id, fileId: fileRec.id, isCover: true, sortOrder: 0 }
    });
    await prisma.document.create({
      data: { vendorId: vendor.id, branchId: branch.id, type: "trade_licence", number: `TL-DEL-${suffix}` }
    });
    await prisma.serviceListing.create({
      data: { kind: "decor", vendorId: vendor.id, name: `Decor ${suffix}`, price: 25000 }
    });
    const booking = await prisma.booking.create({
      data: {
        code: `DEL-V-${suffix}`,
        userId: customer.id,
        vendorId: vendor.id,
        branchId: branch.id,
        kind: "hall",
        eventType: "wedding",
        startDate: "2027-02-10",
        endDate: "2027-02-10",
        slot: "full_day",
        guests: 150,
        subtotal: 40000,
        gst: 7200,
        total: 47200,
        commission: 4000,
        vendorPayout: 36000
      }
    });
    await prisma.conversation.create({
      data: { userId: customer.id, vendorId: vendor.id, branchId: branch.id }
    });

    const token = signAccessToken({ userId: vendor.id, role: "vendor" });
    const res = await requestApp(app, {
      method: "DELETE",
      url: "/api/v1/vendors/me",
      headers: { Authorization: `Bearer ${token}` }
    });

    assert.equal(res.status, 200);
    assert.equal(res.json?.success, true);

    assert.equal(await prisma.user.findUnique({ where: { id: vendor.id } }), null);
    assert.equal(await prisma.vendorProfile.findUnique({ where: { userId: vendor.id } }), null);
    assert.equal(await prisma.branch.findUnique({ where: { id: branch.id } }), null);
    assert.equal(await prisma.document.count({ where: { vendorId: vendor.id } }), 0);
    assert.equal(await prisma.serviceListing.count({ where: { vendorId: vendor.id } }), 0);
    assert.equal(await prisma.booking.findUnique({ where: { id: booking.id } }), null);
    assert.equal(await prisma.fileRecord.findUnique({ where: { id: fileRec.id } }), null);

    // Customer must remain intact
    assert.ok(await prisma.user.findUnique({ where: { id: customer.id } }));

    // Cleanup customer
    await prisma.user.delete({ where: { id: customer.id } });
  });
});
