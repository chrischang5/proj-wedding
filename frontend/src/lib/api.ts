// The only place that calls the Python backend. Import this from server code
// only: API_URL is not exposed to the browser.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

export type Health = { status: string };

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

// Carries the HTTP status, so callers can tell "no such invitation" (404)
// apart from the backend being down.
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: "GET" | "PUT",
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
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
  return response.json();
}

function invitationPath(inviteCode: string) {
  return `/api/invitation/${encodeURIComponent(inviteCode)}`;
}

export function getHealth() {
  return request<Health>("GET", "/health");
}

export function getInvitation(inviteCode: string) {
  return request<Invitation>("GET", invitationPath(inviteCode));
}

export function updateInvitation(inviteCode: string, data: { email: string }) {
  return request<Invitation>("PUT", invitationPath(inviteCode), data);
}

export function updateGuest(
  inviteCode: string,
  guestId: number,
  data: { rsvp_status: RsvpStatus; dietary_notes: string },
) {
  return request<Guest>(
    "PUT",
    `${invitationPath(inviteCode)}/guest/${guestId}`,
    data,
  );
}
