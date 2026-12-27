import { primaryKey, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";
import { usersTable } from "./users";

export const favoritesTable = pgTable(
  "moto_market_favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    listingId: text("listing_id")
      .notNull()
      .references(() => listingsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.listingId] })],
);

export type FavoriteRow = typeof favoritesTable.$inferSelect;
