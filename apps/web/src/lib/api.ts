export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; details?: any } | null;
  meta?: any;
}

function getTabItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  const tabVal = sessionStorage.getItem(key);
  if (tabVal !== null) return tabVal;
  const sharedVal = localStorage.getItem(key);
  if (sharedVal !== null) {
    // Seed this new tab's isolated sessionStorage once
    sessionStorage.setItem(key, sharedVal);
  }
  return sharedVal;
}

function setTabItem(key: string, value: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(key, value);
  localStorage.setItem(key, value);
}

function removeTabItem(key: string) {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
}

export class ApiClient {
  private static getToken(): string | null {
    return getTabItem("void_access_token");
  }

  private static getRefreshToken(): string | null {
    return getTabItem("void_refresh_token");
  }

  public static hasSession(): boolean {
    return Boolean(getTabItem("void_access_token") || getTabItem("void_refresh_token"));
  }

  public static setTokens(accessToken: string, refreshToken: string) {
    setTabItem("void_access_token", accessToken);
    setTabItem("void_refresh_token", refreshToken);
    // Clear any stale active workspace from a previous account in this tab
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("void_active_workspace");
    }
  }

  public static clearTokens() {
    removeTabItem("void_access_token");
    removeTabItem("void_refresh_token");
    removeTabItem("void_active_workspace");
  }

  public static getActiveWorkspaceId(): string | null {
    return getTabItem("void_active_workspace");
  }

  public static setActiveWorkspaceId(id: string) {
    setTabItem("void_active_workspace", id);
  }

  public static getPostAuthRedirect(): string | null {
    if (typeof window === "undefined") return null;
    return sessionStorage.getItem("void_post_auth_redirect") || localStorage.getItem("void_post_auth_redirect");
  }

  public static setPostAuthRedirect(url: string) {
    setTabItem("void_post_auth_redirect", url);
  }

  public static clearPostAuthRedirect() {
    removeTabItem("void_post_auth_redirect");
  }

  private static async tryRefresh(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;
    try {
      const resp = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!resp.ok) return false;
      const body = await resp.json();
      if (body?.success && body?.data?.access_token) {
        setTabItem("void_access_token", body.data.access_token);
        if (body.data.refresh_token) {
          setTabItem("void_refresh_token", body.data.refresh_token);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  public static async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retried = false
  ): Promise<ApiResponse<T>> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (
      response.status === 401 &&
      !retried &&
      endpoint !== "/auth/login" &&
      endpoint !== "/auth/refresh" &&
      endpoint !== "/ai/gate/unlock"
    ) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        return this.request<T>(endpoint, options, true);
      }
    }

    const raw = await response.json();

    if (!response.ok) {
      if (raw && raw.error) {
        return raw as ApiResponse<T>;
      }
      const message =
        typeof raw?.detail === "string"
          ? raw.detail
          : Array.isArray(raw?.detail)
          ? raw.detail[0]?.msg || "Request failed"
          : "Request failed";
      return {
        success: false,
        data: null,
        error: {
          code: `HTTP_${response.status}`,
          message,
          details: raw?.detail,
        },
      };
    }

    return raw as ApiResponse<T>;
  }
}
