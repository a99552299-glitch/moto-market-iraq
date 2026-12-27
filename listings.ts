import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, ilike, lte, or } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateListingBody,
  CreateListingResponse,
  DeleteListingParams,
  GetListingParams,
  GetListingResponse,
  ListListingsQueryParams,
  ListListingsResponse,
  UpdateListingBody,
  UpdateListingParams,
  UpdateListingResponse,
  UpdateOwnListingStatusBody,
  UpdateOwnListingStatusParams,
  UpdateOwnListingStatusResponse,
} from "@workspace/api-zod";
import { db, listingsTable } from "@workspace/db";
import {
  requireActiveAccount,
  requireUserId,
} from "../lib/market-auth";
import {
  deleteListingImages,
  ListingImageError,
  publishListingImages,
  setListingImagesVisibility,
} from "../lib/market-images";

const router: IRouter = Router();

function normalizeWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("964")) return digits;
  if (digits.startsWith("0")) return `964${digits.slice(1)}`;
  return digits;
}

router.get("/listings", async (req, res): Promise<void> => {
  const parsed = ListListingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const filters = parsed.data;
  const conditions = [eq(listingsTable.status, "active")];
  if (filters.category) conditions.push(eq(listingsTable.category, filters.category));
  if (filters.brand) conditions.push(eq(listingsTable.brand, filters.brand));
  if (filters.city) conditions.push(eq(listingsTable.city, filters.city));
  if (filters.minPrice !== undefined) {
    conditions.push(gte(listingsTable.priceIqd, filters.minPrice));
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(lte(listingsTable.priceIqd, filters.maxPrice));
  }
  const search = filters.query?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const searchFilter = or(
      ilike(listingsTable.title, pattern),
      ilike(listingsTable.brand, pattern),
      ilike(listingsTable.model, pattern),
      ilike(listingsTable.city, pattern),
      ilike(listingsTable.district, pattern),
    );
    if (searchFilter) conditions.push(searchFilter);
  }

  const rows = await db
    .select()
    .from(listingsTable)
    .where(and(...conditions))
    .orderBy(desc(listingsTable.createdAt));
  res.json(ListListingsResponse.parse(rows));
});

router.get("/listings/:id", async (req, res): Promise<void> => {
  const params = GetListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [listing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, params.data.id));
  if (!listing || listing.status === "hidden") {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  res.json(GetListingResponse.parse(listing));
});

router.post("/listings", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const account = await requireActiveAccount(userId, res);
  if (!account) return;

  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;
  try {
    await publishListingImages(userId, input.images);
  } catch (error) {
    if (error instanceof ListingImageError) {
      res.status(400).json({ error: error.message });
      return;
    }
    throw error;
  }

  try {
    const [listing] = await db
      .insert(listingsTable)
      .values({
        id: randomUUID(),
        category: input.category,
        title: input.title.trim(),
        brand: input.brand.trim(),
        model: input.model.trim(),
        year: input.year,
        priceIqd: input.priceIqd,
        city: input.city.trim(),
        district: input.district.trim(),
        description: input.description.trim(),
        condition: input.condition.trim(),
        images: input.images,
        sellerId: userId,
        sellerName: account.name,
        phone: input.phone.trim(),
        whatsapp: normalizeWhatsApp(input.whatsapp?.trim() || input.phone),
        status: "active",
      })
      .returning();
    res.status(201).json(CreateListingResponse.parse(listing));
  } catch (error) {
    try {
      await setListingImagesVisibility(userId, input.images, "private");
    } catch (cleanupError) {
      req.log.error({ err: cleanupError }, "Could not privatize unused listing photos");
    }
    throw error;
  }
});

router.patch("/listings/:id", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const account = await requireActiveAccount(userId, res);
  if (!account) return;

  const params = UpdateListingParams.safeParse(req.params);
  const parsed = UpdateListingBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(and(eq(listingsTable.id, params.data.id), eq(listingsTable.sellerId, userId)));
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const input = parsed.data;
  try {
    await publishListingImages(userId, input.images);
  } catch (error) {
    if (error instanceof ListingImageError) {
      res.status(400).json({ error: error.message });
      return;
    }
    throw error;
  }

  const [listing] = await db
    .update(listingsTable)
    .set({
      category: input.category,
      title: input.title.trim(),
      brand: input.brand.trim(),
      model: input.model.trim(),
      year: input.year,
      priceIqd: input.priceIqd,
      city: input.city.trim(),
      district: input.district.trim(),
      description: input.description.trim(),
      condition: input.condition.trim(),
      images: input.images,
      sellerName: account.name,
      phone: input.phone.trim(),
      whatsapp: normalizeWhatsApp(input.whatsapp?.trim() || input.phone),
    })
    .where(and(eq(listingsTable.id, params.data.id), eq(listingsTable.sellerId, userId)))
    .returning();

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  const removedImages = existing.images.filter((path) => !input.images.includes(path));
  try {
    await deleteListingImages(removedImages);
  } catch (error) {
    req.log.error({ err: error }, "Could not remove replaced listing photos");
  }
  res.json(UpdateListingResponse.parse(listing));
});

router.delete("/listings/:id", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const account = await requireActiveAccount(userId, res);
  if (!account) return;

  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [listing] = await db
    .delete(listingsTable)
    .where(and(eq(listingsTable.id, params.data.id), eq(listingsTable.sellerId, userId)))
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
  res.sendStatus(204);
});

router.patch("/listings/:id/status", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const account = await requireActiveAccount(userId, res);
  if (!account) return;

  const params = UpdateOwnListingStatusParams.safeParse(req.params);
  const parsed = UpdateOwnListingStatusBody.safeParse(req.body);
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
    .where(and(eq(listingsTable.id, params.data.id), eq(listingsTable.sellerId, userId)))
    .returning();
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  res.json(UpdateOwnListingStatusResponse.parse(listing));
});

export default router;
