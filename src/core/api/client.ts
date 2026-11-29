export class ApiRequestError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function requestJson(path: string, options?: RequestInit): Promise<unknown> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (payload && typeof payload === "object" && "error" in payload) {
      const error = payload.error;
      if (typeof error === "string") throw new ApiRequestError(response.status, error);
      if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
        throw new ApiRequestError(response.status, error.message);
      }
    }
    throw new ApiRequestError(response.status, "ارتباط با سرور برقرار نشد.");
  }
  return payload;
}
