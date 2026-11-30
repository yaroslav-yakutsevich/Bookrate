import type { Metadata } from "next";
import "@fontsource-variable/literata/wght.css";
import "@fontsource-variable/manrope/wght.css";
import { Toaster } from "sonner";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BookRate: оценивайте книги и находите, что читать", template: "%s · BookRate" },
  description: "BookRate помогает искать книги, ставить оценки, вести личную библиотеку и получать рекомендации.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
        <Footer />
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{ style: { background: "var(--color-raised)", border: "1px solid var(--color-line)", color: "var(--color-ink)" } }}
        />
      </body>
    </html>
  );
}
