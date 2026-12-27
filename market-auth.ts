import { clerkClient, getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { db, usersTable, type User as DbUser } from "@workspace/db";

export function requireUserId(req: Request, res: Response): string | null {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return userId;
}

export async function syncMarketplaceUser(userId: string): Promise<DbUser> {
  const clerkUser = await clerkClient.users.getUser(userId);
  const email = clerkUser.primaryEmailAddress?.emailAddress ?? "";
  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    email ||
    "مستخدم موتو ماركت";
  const role = clerkUser.publicMetadata.role === "admin" ? "admin" : "user";

  const [account] = await db
    .insert(usersTable)
    .values({ id: userId, name, email, role })
    .onConflictDoUpdate({
      target: usersTable.id,
      set: { email, role, updatedAt: new Date() },
    })
    .returning();

  return account;
}

export async function requireActiveAccount(
  userId: string,
  res: Response,
): Promise<DbUser | null> {
  const account = await syncMarketplaceUser(userId);
  if (account.status !== "active") {
    res.status(403).json({ error: "This account is suspended" });
    return null;
  }
  return account;
}

export async function requireAdminAccount(
  userId: string,
  res: Response,
): Promise<DbUser | null> {
  const account = await requireActiveAccount(userId, res);
  if (!account) return null;
  if (account.role !== "admin") {
    res.status(403).json({ error: "Administrator role required" });
    return null;
  }
  return account;
}

export async function updateAccountStatus(
  userId: string,
  status: "active" | "suspended",
): Promise<DbUser | undefined> {
  const [account] = await db
    .update(usersTable)
    .set({ status, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  return account;
}
