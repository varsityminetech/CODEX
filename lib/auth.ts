import { NextRequest } from "next/server";

// Temporary mock helper until auth is wired in
export function getCurrentOrganizerId(request?: NextRequest): string {
  const headerValue = request?.headers.get("x-organizer-id")?.trim();

  if (headerValue) {
    return headerValue;
  }

  return "mock-organizer-id";
}
