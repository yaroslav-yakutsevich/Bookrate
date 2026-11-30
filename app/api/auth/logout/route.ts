import { signOut } from "@/auth";
import { handle, json } from "@/lib/api";

export const POST = handle(async () => {
  await signOut({ redirect: false });
  return json({ success: true });
});
