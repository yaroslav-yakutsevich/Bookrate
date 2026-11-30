export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

/** Calls the BookRate REST API from the browser; throws ApiClientError for non-2xx responses. */
export async function apiFetch<T = unknown>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    throw new ApiClientError(0, "NETWORK_ERROR", "Network error");
  }

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body?.error;
    throw new ApiClientError(
      response.status,
      error?.code ?? "UNKNOWN_ERROR",
      error?.message ?? "Request failed",
      Array.isArray(error?.details) ? error.details : undefined,
    );
  }
  return body as T;
}

const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: "Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.",
  UNAUTHORIZED: "Войдите в аккаунт, чтобы продолжить.",
  ACCOUNT_BLOCKED: "Ваш аккаунт заблокирован.",
  ADMIN_ONLY: "Это действие доступно только администратору.",
  INVALID_CREDENTIALS: "Неверный email или пароль.",
  EMAIL_TAKEN: "Пользователь с таким email уже зарегистрирован.",
  USERNAME_TAKEN: "Это имя пользователя уже занято.",
  REVIEW_ALREADY_EXISTS: "Вы уже оценили эту книгу.",
  BOOK_ALREADY_RATED: "Вы уже оценили эту книгу, поэтому вернуть её в «Хочу прочитать» нельзя. Сначала удалите оценку.",
  BOOK_ALREADY_EXISTS: "Книга с таким ISBN уже есть в каталоге.",
  BOOK_NOT_FOUND: "Книга не найдена.",
  EXTERNAL_API_ERROR: "Внешний каталог сейчас недоступен. Попробуйте позже или добавьте книгу вручную.",
  EXTERNAL_BOOK_NOT_FOUND: "Эта книга не найдена во внешнем каталоге.",
  CANNOT_MODIFY_SELF: "Нельзя заблокировать себя или снять с себя роль администратора.",
  RATE_UNAVAILABLE: "Курс НБ РБ сейчас недоступен, цены остаются в BYN.",
  RATE_LIMITED: "Слишком много запросов. Подождите немного и попробуйте снова.",
  INTERNAL_ERROR: "Что-то пошло не так на сервере. Попробуйте ещё раз чуть позже.",
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (MESSAGES[error.code]) return MESSAGES[error.code];
    if (error.code === "VALIDATION_ERROR" && error.details?.length) return error.details.map((d) => d.message).join(". ");
    return error.message;
  }
  return MESSAGES.INTERNAL_ERROR;
}

/** Field-level errors from a VALIDATION_ERROR response, keyed by field name. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiClientError) || !error.details) return {};
  return Object.fromEntries(error.details.map((detail) => [detail.path, detail.message]));
}
