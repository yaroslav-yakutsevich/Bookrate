import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Вход" };
export const dynamic = "force-dynamic";

function safeNext(value: string | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; blocked?: string }> }) {
  const { next, blocked } = await searchParams;
  const target = safeNext(next);
  const user = await getSessionUser();
  if (user && !user.isBlocked) redirect(target);

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-2 text-3xl font-semibold">Вход</h1>
      <p className="mb-8 text-muted">Войдите, чтобы оценивать книги и вести свою библиотеку.</p>
      {blocked && <p role="alert" className="mb-6 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">Ваш аккаунт заблокирован.</p>}
      <AuthForm mode="login" next={target} />
    </div>
  );
}
