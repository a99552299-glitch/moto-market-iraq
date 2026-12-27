import { desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  AccountStatusInput,
  DeleteAdminListingParams,
  DeleteAdminListingResponse,
  ListAdminListingsResponse,
  ListAdminUsersResponse,
  UpdateAdminListingStatusBody,
  UpdateAdminListingStatusParams,
  UpdateAdminListingStatusResponse,
  UpdateAdminUserStatusBody,
  UpdateAdminUserStatusParams,
  UpdateAdminUserStatusResponse,
} from "@workspace/api-zod";
import { db, listingsTable, usersTable } from "@workspace/db";
import {
  requireAdminAccount,
  requireUserId,
} from "../lib/market-auth";
import {
  deleteListingImages,
  setListingImagesVisibility,
} from "../lib/market-images";

const router: IRouter = Router();

router.get("/admin/listings", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  if (!(await requireAdminAccount(userId, res))) return;
  const rows = await db
    .select()
    .from(listingsTable)
    .orderBy(desc(listingsTable.createdAt));
  res.json(ListAdminListingsResponse.parse(rows));
});

router.patch("/admin/listings/:id/status", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  if (!(await requireAdminAccount(userId, res))) return;
  const params = UpdateAdminListingStatusParams.safeParse(req.params);
  const parsed = UpdateAdminListingStatusBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [listing] = await db
    .update(listingsTable)
    .set({ status: parsed.data.status })
    .where(eq(listingsTable.id, params.data.id))
    .returning();
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  if (parsed.data.status === "hidden" || parsed.data.status === "active") {
    try {
      await setListingImagesVisibility(
        listing.sellerId,
        listing.images,
        parsed.data.status === "active" ? "public" : "private",
      );
    } catch (error) {
      req.log.error({ err: error }, "Could not update listing photo visibility");
    }
  }
  res.json(UpdateAdminListingStatusResponse.parse(listing));
});

router.delete("/admin/listings/:id", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  if (!(await requireAdminAccount(userId, res))) return;
  const params = DeleteAdminListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [listing] = await db
    .delete(listingsTable)
    .where(eq(listingsTable.id, params.data.id))
    .returning();
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  try {
    await deleteListingImages(listing.images);
  } catch (error) {
    req.log.error({ err: error }, "Could not remove photos for deleted listing");
  }
  DeleteAdminListingResponse.parse(undefined);
  res.sendStatus(204);
});

router.get("/admin/users", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  if (!(await requireAdminAccount(userId, res))) return;
  const rows = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt));
  res.json(ListAdminUsersResponse.parse(rows));
});

router.patch("/admin/users/:userId/status", async (req, res): Promise<void> => {
  const adminId = requireUserId(req, res);
  if (!adminId) return;
  if (!(await requireAdminAccount(adminId, res))) return;
  const params = UpdateAdminUserStatusParams.safeParse(req.params);
  const parsed = UpdateAdminUserStatusBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (params.data.userId === adminId) {
    res.status(403).json({ error: "You cannot suspend your own account" });
    return;
  }
  const [account] = await db
    .update(usersTable)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(usersTable.id, params.data.userId))
    .returning();
  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }
  res.json(UpdateAdminUserStatusResponse.parse(account));
});

export default router;
