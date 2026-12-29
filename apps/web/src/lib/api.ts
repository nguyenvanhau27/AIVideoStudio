export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ApiFieldIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly issues?: ApiFieldIssue[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_URL + path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });

  if (!res.ok) {
    let body: { message?: string; issues?: ApiFieldIssue[] } | undefined;
    try {
      body = (await res.json()) as { message?: string; issues?: ApiFieldIssue[] };
    } catch {
      // Bỏ qua nếu body không phải JSON
    }
    throw new ApiError(
      res.status,
      body?.message ?? `Lỗi máy chủ (${res.status})`,
      body?.issues,
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
