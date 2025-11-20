import { supabaseAdminClient } from "../db";
import { NewTicket, Ticket, TicketWithRelations, UUID } from "../../types/db";

export async function issueTicket(ticket: NewTicket): Promise<Ticket> {
  const { data, error } = await supabaseAdminClient
    .from<Ticket>("tickets")
    .insert(ticket)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to issue ticket: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function getTicketById(id: UUID): Promise<TicketWithRelations | null> {
  const { data, error } = await supabaseAdminClient
    .from<TicketWithRelations>("tickets")
    .select("*, order_item:order_items(*), ticket_type:ticket_types(*), event:events(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch ticket: ${error.message}`);
  }

  return data;
}

export async function getTicketByQrCode(qrCode: string): Promise<TicketWithRelations | null> {
  // QR code currently maps to the ticket ID; adjust this helper if a dedicated QR column is added.
  return getTicketById(qrCode as UUID);
}
