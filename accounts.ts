import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  AddFavoriteParams,
  AddFavoriteResponse,
  GetMyProfileResponse,
  ListMyFavoritesResponse,
  ListMyListingsResponse,
  RemoveFavoriteParams,
  UpdateMyProfileBody,
  UpdateMyProfileResponse,
} from "@workspace/api-zod";
import { db, favoritesTable, listingsTable, usersTable } from "@workspace/db";
import {
  requireUserId,
  syncMarketplaceUser,
} from "../lib/market-auth";

const router: IRouter = Router();

router.get("/users/me", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const account = await syncMarketplaceUser(userId);
  res.json(
    GetMyProfileResponse.parse({
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
      status: account.status,
    }),
  );
});

router.patch("/users/me", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  await syncMarketplaceUser(userId);

  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [account] = await db
    .update(usersTable)
    .set({
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      updatedAt: new Date(),
    })
    .where(eq(usersTable.id, userId))
    .returning();

  res.json(
    UpdateMyProfileResponse.parse({
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role,
      status: account.status,
    }),
  );
});

router.get("/users/me/listings", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const rows = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.sellerId, userId))
    .orderBy(desc(listingsTable.createdAt));
  res.json(ListMyListingsResponse.parse(rows));
});

router.get("/favorites", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  await syncMarketplaceUser(userId);

  const rows = await db
    .select({ listing: listingsTable })
    .from(favoritesTable)
    .innerJoin(listingsTable, eq(favoritesTable.listingId, listingsTable.id))
    .where(
      and(
        eq(favoritesTable.userId, userId),
        eq(listingsTable.status, "active"),
      ),
    )
    .orderBy(desc(favoritesTable.createdAt));
  res.json(ListMyFavoritesResponse.parse(rows.map((row) => row.listing)));
});

router.put("/favorites/:listingId", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  await syncMarketplaceUser(userId);

  const params = AddFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [listing] = await db
    .select({ id: listingsTable.id })
    .from(listingsTable)
    .where(
      and(
        eq(listingsTable.id, params.data.listingId),
        eq(listingsTable.status, "active"),
      ),
    );
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  await db
    .insert(favoritesTable)
    .values({ userId, listingId: listing.id })
    .onConflictDoNothing();
  res.json(AddFavoriteResponse.parse({ listingId: listing.id }));
});

router.delete("/favorites/:listingId", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const params = RemoveFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(favoritesTable)
    .where(
      and(
        eq(favoritesTable.userId, userId),
        eq(favoritesTable.listingId, params.data.listingId),
      ),
    );
  res.sendStatus(204);
});

export default router;
