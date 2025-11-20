import { supabaseAdminClient } from "../db";
import { Event, NewEvent, UUID } from "../../types/db";

export async function createEvent(event: NewEvent): Promise<Event> {
  const { data, error } = await supabaseAdminClient
    .from<Event>("events")
    .insert(event)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create event: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function getEventById(id: UUID): Promise<Event | null> {
  const { data, error } = await supabaseAdminClient
    .from<Event>("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch event: ${error.message}`);
  }

  return data;
}

export async function listEventsByOrganizer(organizerId: UUID): Promise<Event[]> {
  const { data, error } = await supabaseAdminClient
    .from<Event>("events")
    .select("*")
    .eq("organizer_id", organizerId)
    .order("starts_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to list events: ${error.message}`);
  }

  return data ?? [];
}

export async function updateEvent(
  id: UUID,
  updates: Partial<Omit<NewEvent, "organizer_id">>
): Promise<Event> {
  const { data, error } = await supabaseAdminClient
    .from<Event>("events")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to update event: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function deleteEvent(id: UUID): Promise<void> {
  const { error } = await supabaseAdminClient.from("events").delete().eq("id", id);

  if (error) {
    throw new Error(`Failed to delete event: ${error.message}`);
  }
}
