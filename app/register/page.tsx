import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Регистрация" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const user = await getSessionUser();
  if (user && !user.isBlocked) redirect(target);

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-2 text-3xl font-semibold">Регистрация</h1>
      <p className="mb-8 text-muted">Создайте аккаунт, чтобы ставить оценки, писать отзывы и получать рекомендации.</p>
      <AuthForm mode="register" next={target} />
    </div>
  );
}
