import { NextResponse } from "next/server";

type ErrorDetails = string[] | undefined;

export function jsonError(message: string, status = 400, details?: ErrorDetails) {
  return NextResponse.json(
    {
      error: {
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status }
  );
}
