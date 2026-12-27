import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const usersTable = pgTable(
  "moto_market_users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().default(""),
    phone: text("phone").notNull().default(""),
    role: text("role").notNull().default("user"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("moto_market_users_status_idx").on(table.status)],
);

export type User = typeof usersTable.$inferSelect;
