import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
        <p>BookRate. Учебный проект: оценивайте книги и ведите свою библиотеку.</p>
        <Link href="/api-docs" className="underline-offset-4 hover:text-ink hover:underline">
          Документация API
        </Link>
      </div>
    </footer>
  );
}
