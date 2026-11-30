import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { SearchBar } from "@/components/search-bar";
import { CurrencySwitch } from "@/components/currency-switch";
import { getCurrencyContext } from "@/lib/currency-context";
import { getSessionUser } from "@/lib/session";
import { buttonClass } from "@/lib/ui";

const navLink = "rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink";

export async function Header() {
  const [user, { currency }] = await Promise.all([getSessionUser(), getCurrencyContext()]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Logo />

        <Suspense fallback={<div className="h-10 min-w-64 flex-1 rounded-full bg-surface" />}>
          <SearchBar className="order-last w-full md:order-none md:max-w-md md:flex-1" />
        </Suspense>

        <nav aria-label="Основная навигация" className="ml-auto flex flex-wrap items-center gap-1">
          <CurrencySwitch current={currency} />
          <Link href="/books" className={navLink}>
            Каталог
          </Link>
          <Link href="/authors" className={navLink}>
            Авторы
          </Link>
          {user && (
            <>
              <Link href="/recommendations" className={navLink}>
                Рекомендации
              </Link>
              <Link href="/profile" className={navLink}>
                {user.username}
              </Link>
              {user.role === "ADMIN" && (
                <Link href="/admin" className={navLink}>
                  Админка
                </Link>
              )}
              <LogoutButton />
            </>
          )}
          {!user && (
            <>
              <Link href="/login" className={buttonClass("ghost", "sm")}>
                Войти
              </Link>
              <Link href="/register" className={buttonClass("primary", "sm")}>
                Регистрация
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
