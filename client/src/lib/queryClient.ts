import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { API_BASE, getAuthToken, isNativeApp } from "./auth-token";

// Every API call goes through here so the app gets the server address and
// login token, and the website keeps using its session cookie.
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (isNativeApp) {
    headers.set("X-Auth-Mode", "token");
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(API_BASE + path, {
    ...init,
    headers,
    credentials: isNativeApp ? "omit" : "include",
  });
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await apiFetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await apiFetch(queryKey[0] as string);

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Review lists depend on who is looking (blocked users and reported reviews
// are hidden), so refresh them after login, logout, blocking or reporting.
export function invalidateReviewLists() {
  return queryClient.invalidateQueries({
    predicate: (query) => String(query.queryKey[0]).endsWith("/reviews"),
  });
}
