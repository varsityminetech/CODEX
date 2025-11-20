import { supabaseAdminClient } from "../db";
import { NewTicketType, TicketType, UUID } from "../../types/db";

export async function createTicketType(ticketType: NewTicketType): Promise<TicketType> {
  const { data, error } = await supabaseAdminClient
    .from<TicketType>("ticket_types")
    .insert(ticketType)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create ticket type: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function getTicketTypeById(id: UUID): Promise<TicketType | null> {
  const { data, error } = await supabaseAdminClient
    .from<TicketType>("ticket_types")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch ticket type: ${error.message}`);
  }

  return data;
}

export async function listTicketTypesByEvent(eventId: UUID): Promise<TicketType[]> {
  const { data, error } = await supabaseAdminClient
    .from<TicketType>("ticket_types")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to list ticket types: ${error.message}`);
  }

  return data ?? [];
}

export async function updateTicketType(
  id: UUID,
  updates: Partial<NewTicketType>
): Promise<TicketType> {
  const { data, error } = await supabaseAdminClient
    .from<TicketType>("ticket_types")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to update ticket type: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function deleteTicketType(id: UUID): Promise<void> {
  const { error } = await supabaseAdminClient
    .from("ticket_types")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete ticket type: ${error.message}`);
  }
}
