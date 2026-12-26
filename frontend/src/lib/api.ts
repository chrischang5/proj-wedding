// The only place that calls the Python backend. Import this from server code
// only: API_URL is not exposed to the browser.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

export type RsvpStatus = "ATTENDING" | "DECLINED" | "NO_ANSWER";

export type Guest = {
  id: number;
  first_name: string;
  last_name: string;
  rsvp_status: RsvpStatus;
  dietary_notes: string;
};

export type Invitation = {
  name: string;
  email: string;
  guests: Guest[];
};

export type RegistryItem = {
  id: number;
  name: string;
  description: string;
  price_cad: string;
  product_url: string;
  image_url: string;
  claimed: boolean;
  claimed_by_me: boolean;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: "GET" | "PUT" | "DELETE",
  path: string,
  { body, token }: { body?: unknown; token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token !== undefined)
    headers.Authorization = `Bearer ${encodeURIComponent(token)}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new ApiError(
      response.status,
      `${method} ${path} failed with status ${response.status}`,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

function invitationPath(inviteCode: string) {
  return `/api/invitation/${encodeURIComponent(inviteCode)}`;
}

export function getInvitation(inviteCode: string) {
  return request<Invitation>("GET", invitationPath(inviteCode));
}

export function updateInvitation(inviteCode: string, data: { email: string }) {
  return request<Invitation>("PUT", invitationPath(inviteCode), { body: data });
}

export function updateGuest(
  inviteCode: string,
  guestId: number,
  data: { rsvp_status: RsvpStatus; dietary_notes: string },
) {
  return request<Guest>(
    "PUT",
    `${invitationPath(inviteCode)}/guest/${guestId}`,
    { body: data },
  );
}

export function getRegistryItems(inviteCode: string) {
  return request<RegistryItem[]>("GET", "/api/registry/items", {
    token: inviteCode,
  });
}

export function claimRegistryItem(inviteCode: string, itemId: number) {
  return request<void>("PUT", `/api/registry/items/${itemId}/claim`, {
    token: inviteCode,
  });
}

export function unclaimRegistryItem(inviteCode: string, itemId: number) {
  return request<void>("DELETE", `/api/registry/items/${itemId}/claim`, {
    token: inviteCode,
  });
}
