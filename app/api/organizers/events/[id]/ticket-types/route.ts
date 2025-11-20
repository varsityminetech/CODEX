import { NextRequest, NextResponse } from "next/server";

import { getCurrentOrganizerId } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getEventById } from "@/lib/repositories/eventsRepo";
import { createTicketType, listTicketTypesByEvent } from "@/lib/repositories/ticketTypesRepo";
import { NewTicketType } from "@/types/db";

async function loadEventIfAuthorized(eventId: string, organizerId: string) {
  const event = await getEventById(eventId);

  if (!event || event.organizer_id !== organizerId) {
    return null;
  }

  return event;
}

function validateTicketTypePayload(body: any): { ticketType: Omit<NewTicketType, "event_id">; errors: string[] } {
  const errors: string[] = [];

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = body?.description ?? null;
  const currency = typeof body?.currency === "string" && body.currency.trim() ? body.currency.trim() : "INR";

  if (!name) {
    errors.push("name is required");
  }

  const price = coerceNumber(body?.price);
  if (price === null || price < 0) {
    errors.push("price must be a non-negative number");
  }

  const quantity_available = coerceOptionalInteger(body?.quantity_available);
  if (quantity_available !== null && quantity_available <= 0) {
    errors.push("quantity_available must be a positive integer when provided");
  }

  const sales_start = parseOptionalDate(body?.sales_start, "sales_start", errors);
  const sales_end = parseOptionalDate(body?.sales_end, "sales_end", errors);

  if (sales_start && sales_end) {
    const startTime = Date.parse(sales_start);
    const endTime = Date.parse(sales_end);

    if (!Number.isNaN(startTime) && !Number.isNaN(endTime) && startTime > endTime) {
      errors.push("sales_end must be after sales_start");
    }
  }

  return {
    ticketType: {
      name,
      description,
      price: price ?? 0,
      currency,
      quantity_available,
      sales_start,
      sales_end,
    },
    errors,
  };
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

function coerceNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function coerceOptionalInteger(value: unknown): number | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : null;
  }

  return null;
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  // TODO: Replace mock organizer resolution with authenticated organizer context.
  const organizerId = getCurrentOrganizerId(request);
  const body = await request.json().catch(() => null);
  const eventId = params.id;

  try {
    const event = await loadEventIfAuthorized(eventId, organizerId);

    if (!event) {
      return jsonError("Event not found", 404);
    }

    const { ticketType, errors } = validateTicketTypePayload(body);

    if (errors.length > 0) {
      return jsonError("Invalid ticket type payload", 400, errors);
    }

    const created = await createTicketType({ ...ticketType, event_id: event.id });
    return NextResponse.json({ ticketType: created }, { status: 201 });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to create ticket type", 500);
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  // TODO: Replace mock organizer resolution with authenticated organizer context.
  const organizerId = getCurrentOrganizerId(request);
  const eventId = params.id;

  try {
    const event = await loadEventIfAuthorized(eventId, organizerId);

    if (!event) {
      return jsonError("Event not found", 404);
    }

    const ticketTypes = await listTicketTypesByEvent(event.id);
    return NextResponse.json({ ticketTypes });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to fetch ticket types", 500);
  }
}
