import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const listingsTable = pgTable(
  "moto_market_listings",
  {
    id: text("id").primaryKey(),
    listingNumber: serial("listing_number").notNull(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    year: integer("year").notNull(),
    priceIqd: integer("price_iqd").notNull(),
    city: text("city").notNull(),
    district: text("district").notNull(),
    description: text("description").notNull(),
    condition: text("condition").notNull(),
    images: text("images").array().notNull().default([]),
    sellerId: text("seller_id").notNull(),
    sellerName: text("seller_name").notNull(),
    phone: text("phone").notNull(),
    whatsapp: text("whatsapp").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: text("status").notNull().default("active"),
  },
  (table) => [
    uniqueIndex("moto_market_listings_number_idx").on(table.listingNumber),
    index("moto_market_listings_public_idx").on(
      table.status,
      table.category,
      table.city,
      table.createdAt,
    ),
    index("moto_market_listings_seller_idx").on(table.sellerId),
  ],
);

export type ListingRow = typeof listingsTable.$inferSelect;
