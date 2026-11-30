"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage, fieldErrors } from "@/lib/client-api";
import { buttonClass, inputClass } from "@/lib/ui";

interface AuthFormProps {
  mode: "login" | "register";
  next: string;
}

function Field({ id, label, error, hint, ...props }: { id: string; label: string; error?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={inputClass} {...props} />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function AuthForm({ mode, next }: AuthFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get("username") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const local: Record<string, string> = {};
    if (isRegister && username.length < 3) local.username = "Имя пользователя должно быть не короче 3 символов.";
    if (isRegister && username && !/^[a-zA-Z0-9_]+$/.test(username)) local.username = "Допустимы латинские буквы, цифры и подчёркивание.";
    if (!/^\S+@\S+\.\S+$/.test(email)) local.email = "Введите корректный email.";
    if (!password) local.password = "Введите пароль.";
    else if (isRegister && (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)))
      local.password = "Пароль: от 8 символов, хотя бы одна буква и одна цифра.";
    setErrors(local);
    setFormError(null);
    if (Object.keys(local).length > 0) return;

    setPending(true);
    try {
      if (isRegister) await apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify({ username, email, password }) });
      await apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      toast.success(isRegister ? "Аккаунт создан. Добро пожаловать!" : "Вы вошли в аккаунт");
      router.push(next);
      router.refresh();
    } catch (error) {
      const serverFields = fieldErrors(error);
      if (Object.keys(serverFields).length > 0) setErrors(serverFields);
      else setFormError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {formError && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}
      {isRegister && <Field id="username" label="Имя пользователя" autoComplete="username" error={errors.username} hint="Латиница, цифры и подчёркивание, 3–30 символов" />}
      <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
      <Field
        id="password"
        label="Пароль"
        type="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
        error={errors.password}
        hint={isRegister ? "От 8 символов, хотя бы одна буква и одна цифра" : undefined}
      />
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full")}>
        {pending ? "Подождите…" : isRegister ? "Создать аккаунт" : "Войти"}
      </button>
      <p className="text-center text-sm text-muted">
        {isRegister ? "Уже есть аккаунт? " : "Нет аккаунта? "}
        <Link href={`${isRegister ? "/login" : "/register"}?next=${encodeURIComponent(next)}`} className="text-gilt underline-offset-4 hover:underline">
          {isRegister ? "Войти" : "Зарегистрироваться"}
        </Link>
      </p>
    </form>
  );
}
