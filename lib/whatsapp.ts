import { serverEnv } from "./env";

type SendTicketParams = {
  phone: string;
  ticketId: string;
  pdfBuffer: Buffer;
};

/**
 * Stubbed WhatsApp sender to be replaced with a real provider integration.
 * In production, wire this to WhatsApp Cloud API (or equivalent) using the
 * auth token in serverEnv.WHATSAPP_API_TOKEN and attach the PDF buffer.
 */
export async function sendTicketViaWhatsApp({
  phone,
  ticketId,
  pdfBuffer,
}: SendTicketParams): Promise<{ success: boolean }> {
  // TODO: Replace this stub with a real WhatsApp API call.
  console.log(
    "[WhatsApp] Sending ticket",
    JSON.stringify(
      {
        phone,
        ticketId,
        pdfSize: pdfBuffer.length,
        authConfigured: Boolean(serverEnv.WHATSAPP_API_TOKEN),
      },
      null,
      2
    )
  );

  // Example shape for a real call:
  // await axios.post(
  //   "https://graph.facebook.com/v18.0/{phone-number-id}/messages",
  //   {
  //     messaging_product: "whatsapp",
  //     to: phone,
  //     type: "document",
  //     document: {
  //       filename: `ticket-${ticketId}.pdf`,
  //       // upload the pdfBuffer via media endpoint first and reference the media ID here
  //     },
  //   },
  //   {
  //     headers: { Authorization: `Bearer ${serverEnv.WHATSAPP_API_TOKEN}` },
  //   }
  // );

  return { success: true };
}
