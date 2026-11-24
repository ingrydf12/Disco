const isTauri = "__TAURI_INTERNALS__" in window;

interface ApiConfig {
  baseUrl: string;
  token: string | null;
}

let configPromise: Promise<ApiConfig> | null = null;

async function resolveApiConfig(): Promise<ApiConfig> {
  if (isTauri) {
    const { invoke } = await import("@tauri-apps/api/core");
    const [port, token] = await Promise.all([
      invoke<number>("get_api_port"),
      invoke<string>("get_api_token"),
    ]);
    return {
      baseUrl: `http://127.0.0.1:${port}`,
      token,
    };
  }

  if (!import.meta.env.DEV) {
    throw new Error("No API configured for this build");
  }

  const devUrl = import.meta.env.VITE_API_LOCAL_URL ?? "http://localhost:8000";
  const parsed = new URL(devUrl);
  if (!["localhost", "127.0.0.1"].includes(parsed.hostname)) {
    throw new Error("Dev API must point to localhost");
  }

  return { baseUrl: devUrl, token: null };
}

async function getApiConfig(): Promise<ApiConfig> {
  if (!configPromise) {
    configPromise = resolveApiConfig().catch((err) => {
      configPromise = null;
      throw err;
    });
  }
  return configPromise;
}

export function resetApiConfig(): void {
  configPromise = null;
}

export async function apiFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const { baseUrl, token } = await getApiConfig();

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("X-Api-Token", token);
  }

  if (
    init?.body &&
    !headers.has("Content-Type") &&
    !(init.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${baseUrl}${normalizedPath}`, { ...init, headers });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const errorBody = await res.json();
      if (typeof errorBody?.detail === "string") {
        detail = errorBody.detail;
      }
    } catch {
      // statusText
    }
    throw new Error(`API ${res.status}: ${detail}`);
  }

  return res;
}
