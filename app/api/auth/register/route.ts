import bcrypt from "bcryptjs";
import { handle, json, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { registerSchema } from "@/lib/validation";

export const POST = handle(async (req) => {
  const { username, email, password } = await parseBody(req, registerSchema);

  const [emailTaken, usernameTaken] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } }, select: { id: true } }),
  ]);
  if (emailTaken) throw Errors.conflict("EMAIL_TAKEN", "A user with this email already exists");
  if (usernameTaken) throw Errors.conflict("USERNAME_TAKEN", "This username is already taken");

  const user = await prisma.user.create({
    data: { username, email, passwordHash: await bcrypt.hash(password, 12) },
    select: { id: true, username: true, email: true, role: true, createdAt: true },
  });
  return json(user, 201);
});
