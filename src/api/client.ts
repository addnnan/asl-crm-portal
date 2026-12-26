export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Sales Manager" | "Sales Executive";
  phone: string;
  department: string;
  active: boolean;
  monthlyTarget: string;
  avatarColor: string;
  joinedAt: string;
}

export interface AuthResponse {
  access: string;
  user: ApiUser;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly data: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "") || "";
const API_PREFIX = "/api/v1";
const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let accessToken: string | null = null;
let csrfToken: string | null = null;
let refreshRequest: Promise<AuthResponse | null> | null = null;
let onSessionUser: ((user: ApiUser | null) => void) | null = null;

function apiUrl(path: string): string {
  if (!API_BASE_URL) {
    throw new Error("Set VITE_API_BASE_URL to the Django server URL before using the CRM.");
  }
  return `${API_BASE_URL}${API_PREFIX}${path}`;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionUserHandler(handler: (user: ApiUser | null) => void) {
  onSessionUser = handler;
}

async function readResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const message =
      typeof data === "object" && data && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status, data);
  }
  return data as T;
}

async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(apiUrl("/auth/csrf/"), {
    credentials: "include",
  });
  const data = await readResponse<{ csrfToken: string }>(response);
  csrfToken = data.csrfToken;
  return csrfToken;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (unsafeMethods.has(method)) {
    headers.set("X-CSRFToken", csrfToken || (await fetchCsrfToken()));
  }

  const response = await fetch(apiUrl(path), {
    ...init,
    method,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && retryAfterRefresh && accessToken) {
    const refreshed = await refreshSession();
    if (refreshed) return request<T>(path, init, false);
  }
  return readResponse<T>(response);
}

async function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      try {
        await fetchCsrfToken();
        const session = await request<AuthResponse>(
          "/auth/refresh/",
          { method: "POST" },
          false,
        );
        accessToken = session.access;
        onSessionUser?.(session.user);
        return session;
      } catch (error) {
        if (error instanceof ApiError && [401, 403].includes(error.status)) {
          accessToken = null;
          onSessionUser?.(null);
          return null;
        }
        throw error;
      } finally {
        refreshRequest = null;
      }
    })();
  }
  return refreshRequest;
}

export async function restoreSession(): Promise<AuthResponse | null> {
  return refreshSession();
}

export async function loginRequest(email: string, password: string): Promise<AuthResponse> {
  const session = await request<AuthResponse>("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  accessToken = session.access;
  return session;
}

export async function logoutRequest(): Promise<void> {
  try {
    await request<void>("/auth/logout/", { method: "POST" }, false);
  } finally {
    accessToken = null;
  }
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path);
}

export function apiPost<T>(path: string, data: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(data) });
}

export function apiPatch<T>(path: string, data: unknown): Promise<T> {
  return request<T>(path, { method: "PATCH", body: JSON.stringify(data) });
}

export function apiDelete(path: string): Promise<void> {
  return request<void>(path, { method: "DELETE" });
}
