// The only place that calls the Python backend. Import this from server code
// only: API_URL is not exposed to the browser.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

export type Health = { status: string };

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    throw new Error(`GET ${path} failed with status ${response.status}`);
  }
  return response.json();
}

export function getHealth() {
  return get<Health>("/health");
}
