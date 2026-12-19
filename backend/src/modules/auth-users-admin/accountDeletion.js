import { prisma } from '../../utils/prisma.js';
import { storageAdapter } from '../../adapters/storage/index.js';

/**
 * Permanently deletes a caller's own account and ALL related records + stored files.
 * Must be executed strictly with the authenticated caller's userId from JWT/session.
 * Handles non-cascading foreign keys safely for PostgreSQL and SQLite.
 */
export async function deleteAccountPermanently(userId) {
  // Gather owned branches, works, and all file records to remove from storage after commit
  const ownedBranches = await prisma.branch.findMany({
    where: { vendorId: userId },
    select: { id: true, coverPhotoId: true }
  });
  const branchIds = ownedBranches.map((b) => b.id);

  const ownedWorks = branchIds.length
    ? await prisma.previousWork.findMany({
        where: { branchId: { in: branchIds } },
        select: { id: true }
      })
    : [];
  const workIds = ownedWorks.map((w) => w.id);

  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, photoFileId: true }
  });

  if (!currentUser) {
    const err = new Error('Account not found.');
    err.status = 404;
    throw err;
  }

  // Collect referenced FileRecord IDs (owned files, profile avatar, docs, branch/work photos)
  const fileIdSet = new Set();
  if (currentUser.photoFileId) fileIdSet.add(currentUser.photoFileId);
  for (const b of ownedBranches) {
    if (b.coverPhotoId) fileIdSet.add(b.coverPhotoId);
  }

  const docs = await prisma.document.findMany({
    where: {
      OR: [
        { vendorId: userId },
        ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
      ]
    },
    select: { fileId: true }
  });
  for (const d of docs) {
    if (d.fileId) fileIdSet.add(d.fileId);
  }

  if (branchIds.length || workIds.length) {
    const photos = await prisma.photo.findMany({
      where: {
        OR: [
          ...(branchIds.length ? [{ branchId: { in: branchIds } }] : []),
          ...(workIds.length ? [{ workId: { in: workIds } }] : [])
        ]
      },
      select: { fileId: true }
    });
    for (const p of photos) {
      if (p.fileId) fileIdSet.add(p.fileId);
    }
  }

  const fileRecords = await prisma.fileRecord.findMany({
    where: {
      OR: [
        { ownerId: userId },
        ...(fileIdSet.size ? [{ id: { in: Array.from(fileIdSet) } }] : [])
      ]
    },
    select: { id: true, path: true }
  });
  const fileRecordIds = fileRecords.map((fr) => fr.id);

  await prisma.$transaction(async (tx) => {
    // Identify all bookings touching this user (as customer, vendor, or via owned branch)
    const bookings = await tx.booking.findMany({
      where: {
        OR: [
          { userId },
          { vendorId: userId },
          ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
        ]
      },
      select: { id: true }
    });
    const bookingIds = bookings.map((b) => b.id);

    // Identify all conversations touching this user (as customer, vendor, or via owned branch)
    const conversations = await tx.conversation.findMany({
      where: {
        OR: [
          { userId },
          { vendorId: userId },
          ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
        ]
      },
      select: { id: true }
    });
    const conversationIds = conversations.map((c) => c.id);

    // Capture other vendors' branches reviewed by this user so ratings stay accurate
    const userReviews = await tx.review.findMany({
      where: { userId },
      select: { branchId: true }
    });
    const otherReviewedBranchIds = Array.from(
      new Set(userReviews.map((r) => r.branchId).filter((bid) => !branchIds.includes(bid)))
    );

    // 1. Communication & violation records
    await tx.contactViolation.deleteMany({
      where: {
        OR: [
          { userId },
          ...(conversationIds.length ? [{ conversationId: { in: conversationIds } }] : [])
        ]
      }
    });

    await tx.call.deleteMany({
      where: {
        OR: [
          { callerId: userId },
          { calleeId: userId },
          ...(conversationIds.length ? [{ conversationId: { in: conversationIds } }] : [])
        ]
      }
    });

    await tx.message.deleteMany({
      where: {
        OR: [
          { senderId: userId },
          ...(conversationIds.length ? [{ conversationId: { in: conversationIds } }] : [])
        ]
      }
    });

    if (conversationIds.length) {
      await tx.conversation.deleteMany({
        where: { id: { in: conversationIds } }
      });
    }

    // 2. Reviews, payouts, refunds, payments, booking dates, bookings
    await tx.review.deleteMany({
      where: {
        OR: [
          { userId },
          ...(bookingIds.length ? [{ bookingId: { in: bookingIds } }] : []),
          ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
        ]
      }
    });

    await tx.payout.deleteMany({
      where: {
        OR: [
          { vendorId: userId },
          ...(bookingIds.length ? [{ bookingId: { in: bookingIds } }] : [])
        ]
      }
    });

    if (bookingIds.length) {
      await tx.refund.deleteMany({
        where: { bookingId: { in: bookingIds } }
      });
      await tx.payment.deleteMany({
        where: { bookingId: { in: bookingIds } }
      });
      await tx.bookingDate.deleteMany({
        where: {
          OR: [
            { bookingId: { in: bookingIds } },
            ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
          ]
        }
      });
      await tx.booking.deleteMany({
        where: { id: { in: bookingIds } }
      });
    } else if (branchIds.length) {
      await tx.bookingDate.deleteMany({
        where: { branchId: { in: branchIds } }
      });
    }

    // Recalculate ratingAvg/ratingCount for other branches reviewed by this user
    for (const bid of otherReviewedBranchIds) {
      const agg = await tx.review.aggregate({
        where: { branchId: bid },
        _avg: { rating: true },
        _count: { rating: true }
      });
      await tx.branch.updateMany({
        where: { id: bid },
        data: {
          ratingCount: agg._count.rating || 0,
          ratingAvg: agg._count.rating ? Math.round((agg._avg.rating || 0) * 10) / 10 : 4.5
        }
      });
    }

    // 3. Vendor documents, service listings, photos, works, file records
    await tx.document.deleteMany({
      where: {
        OR: [
          { vendorId: userId },
          ...(branchIds.length ? [{ branchId: { in: branchIds } }] : [])
        ]
      }
    });

    await tx.serviceListing.deleteMany({
      where: { vendorId: userId }
    });

    if (branchIds.length || workIds.length) {
      await tx.photo.deleteMany({
        where: {
          OR: [
            ...(branchIds.length ? [{ branchId: { in: branchIds } }] : []),
            ...(workIds.length ? [{ workId: { in: workIds } }] : [])
          ]
        }
      });
    }

    if (branchIds.length) {
      await tx.previousWork.deleteMany({
        where: { branchId: { in: branchIds } }
      });
    }

    if (fileRecordIds.length) {
      await tx.fileRecord.deleteMany({
        where: { id: { in: fileRecordIds } }
      });
    }

    // 4. Plans, notifications, refresh tokens, vendor profile, branches, audit logs, user
    await tx.plan.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.vendorProfile.deleteMany({ where: { userId } });

    if (branchIds.length) {
      await tx.branch.deleteMany({ where: { id: { in: branchIds } } });
    }

    await tx.auditLog.deleteMany({
      where: {
        OR: [{ actorId: userId }, { entityId: userId }]
      }
    });

    await tx.user.delete({ where: { id: userId } });
  });

  // Best-effort physical file cleanup AFTER database transaction succeeds
  for (const fr of fileRecords) {
    if (!fr.path) continue;
    try {
      await storageAdapter.remove(fr.path);
    } catch {
      // Ignore missing or external storage removal errors after DB record is gone
    }
  }

  return {
    deleted: true,
    removedFiles: fileRecords.length,
    removedBranches: branchIds.length
  };
}
