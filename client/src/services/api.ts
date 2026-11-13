const isTauri = "__TAURI_INTERNALS__" in window;

let cachedBase: string | null = null;
let cachedToken: string | null = null;

interface ApiConfig {
  baseUrl: string;
  token: string | null;
}

async function getApiConfig(): Promise<ApiConfig> {
  if (cachedBase) {
    return { baseUrl: cachedBase, token: cachedToken };
  }

  if (isTauri) {
    const { invoke } = await import("@tauri-apps/api/core");
    const port = await invoke<number>("get_api_port");
    const token = await invoke<string>("get_api_token");
    cachedBase = `http://127.0.0.1:${port}`;
    cachedToken = token;
    return { baseUrl: cachedBase, token: cachedToken };
  }

  if (!import.meta.env.DEV) {
    throw new Error("No API configured for this build");
  }

  const devUrl = import.meta.env.VITE_API_LOCAL_URL ?? "http://localhost:8000";
  const parsed = new URL(devUrl);
  if (!["localhost", "127.0.0.1"].includes(parsed.hostname)) {
    throw new Error("Dev API must point to localhost");
  }
  cachedBase = devUrl;
  cachedToken = null;
  return { baseUrl: cachedBase, token: null };
}

export async function apiFetch(path: string, init?: RequestInit) {
  const { baseUrl, token } = await getApiConfig();

  const headers = new Headers(init?.headers);
  if (token) headers.set("X-Api-Token", token);

  if (
    init?.body &&
    !headers.has("Content-Type") &&
    !(init.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${res.statusText}`);
  }
  return res;
}
