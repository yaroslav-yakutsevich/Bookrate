import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "@/lib/session";

/** For server-rendered pages: send guests to the login form and come back afterwards. */
export async function requirePageUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.isBlocked) redirect("/login?blocked=1");
  return user;
}
