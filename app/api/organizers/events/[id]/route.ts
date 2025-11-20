import { NextRequest, NextResponse } from "next/server";

import { getCurrentOrganizerId } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getEventById } from "@/lib/repositories/eventsRepo";

async function loadEventIfAuthorized(eventId: string, organizerId: string) {
  const event = await getEventById(eventId);

  if (!event || event.organizer_id !== organizerId) {
    return null;
  }

  return event;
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

    return NextResponse.json({ event });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to fetch event", 500);
  }
}
