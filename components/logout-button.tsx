"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass } from "@/lib/ui";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      toast.success("Вы вышли из аккаунта");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={logout} disabled={pending} className={buttonClass("ghost", "sm")}>
      Выйти
    </button>
  );
}
