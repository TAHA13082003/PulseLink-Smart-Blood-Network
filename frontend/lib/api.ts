export function logout() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("refresh");
}
export async function api(path: string, method = "GET", body?: object, retry = true): Promise<any> {
  const token = sessionStorage.getItem("token");
  const res = await fetch(`/api/${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && retry) {
    // Access tokens are short-lived: refresh once, then repeat the call.
    const r = await fetch("/api/refresh/", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: sessionStorage.getItem("refresh") }) });
    if (r.ok) sessionStorage.setItem("token", (await r.json()).access);
    else logout();
    return api(path, method, body, false);
  }
  if (!res.ok) throw new Error(res.status === 401 ? "Please log in." : Object.values(data).flat().join(" ") || "Request failed.");
  return data;
}
export const GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const values = (f: HTMLFormElement) => Object.fromEntries(new FormData(f)) as Record<string, string>;
