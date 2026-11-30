import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { handle, json, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { ApiError, Errors } from "@/lib/errors";
import { loginSchema } from "@/lib/validation";

// Compared against when the email is unknown so that response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export const POST = handle(async (req) => {
  const { email, password } = await parseBody(req, loginSchema);

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  if (user.isBlocked) throw Errors.forbidden("Your account is blocked", "ACCOUNT_BLOCKED");

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    throw error;
  }

  return json({ id: user.id, username: user.username, email: user.email, role: user.role });
});
