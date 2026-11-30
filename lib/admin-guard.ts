import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "@/lib/session";

/**
 * Guard for admin pages. Layouts and pages render independently in the App Router, so every admin
 * page calls this itself instead of relying on the layout alone.
 * Guests go to the login form; signed-in non-admins are sent home.
 */
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.isBlocked) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
