import { NextRequest, NextResponse } from "next/server";

import { getCurrentOrganizerId } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createEvent, listEventsByOrganizer } from "@/lib/repositories/eventsRepo";
import { NewEvent } from "@/types/db";

function validateEventPayload(body: any): { event: Omit<NewEvent, "organizer_id">; errors: string[] } {
  const errors: string[] = [];

  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const description = body?.description ?? null;
  const venue = body?.venue ?? null;
  const timezone = body?.timezone ?? null;
  const is_published = Boolean(body?.is_published ?? false);

  if (!title) {
    errors.push("title is required");
  }

  if (!slug) {
    errors.push("slug is required");
  }

  const starts_at = parseDateString(body?.starts_at, "starts_at", errors);
  const ends_at = parseOptionalDate(body?.ends_at, "ends_at", errors);

  if (starts_at && ends_at) {
    const startTime = Date.parse(starts_at);
    const endTime = Date.parse(ends_at);

    if (!Number.isNaN(startTime) && !Number.isNaN(endTime) && startTime > endTime) {
      errors.push("ends_at must be after starts_at");
    }
  }

  return {
    event: {
      title,
      slug,
      description,
      venue,
      starts_at: starts_at ?? "",
      ends_at: ends_at ?? null,
      timezone,
      is_published,
    },
    errors,
  };
}

function parseDateString(value: unknown, field: string, errors: string[]): string | null {
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${field} is required and must be a string ISO date`);
    return null;
  }

  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    errors.push(`${field} must be a valid date`);
    return null;
  }

  return new Date(parsed).toISOString();
}

function parseOptionalDate(value: unknown, field: string, errors: string[]): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    errors.push(`${field} must be a string ISO date`);
    return null;
  }

  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    errors.push(`${field} must be a valid date`);
    return null;
  }

  return new Date(parsed).toISOString();
}

export async function POST(request: NextRequest) {
  // TODO: Replace mock organizer resolution with authenticated organizer context.
  const organizerId = getCurrentOrganizerId(request);
  const body = await request.json().catch(() => null);

  const { event, errors } = validateEventPayload(body);

  if (errors.length > 0) {
    return jsonError("Invalid event payload", 400, errors);
  }

  try {
    const created = await createEvent({ ...event, organizer_id: organizerId });
    return NextResponse.json({ event: created }, { status: 201 });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to create event", 500);
  }
}

export async function GET(request: NextRequest) {
  const organizerId = getCurrentOrganizerId(request);

  try {
    const events = await listEventsByOrganizer(organizerId);
    return NextResponse.json({ events });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to fetch events", 500);
  }
}
