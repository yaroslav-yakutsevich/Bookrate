import { Errors } from "@/lib/errors";

const USER_AGENT = "BookRate/1.0 (student project)";

export async function fetchJson<T>(url: string, init: RequestInit = {}): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { Accept: "application/json", "User-Agent": USER_AGENT, ...init.headers },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
  } catch {
    throw Errors.upstream("The external books catalog is not responding");
  }

  if (response.status === 404) return null;
  if (!response.ok) throw Errors.upstream(`The external books catalog returned status ${response.status}`);

  try {
    return (await response.json()) as T;
  } catch {
    throw Errors.upstream("The external books catalog returned an invalid response");
  }
}
