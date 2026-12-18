import { NextResponse, type NextRequest } from "next/server";
import { getTelegramWebhookSecret } from "@/lib/env";
import {
  handleTelegramUpdate,
  type TelegramUpdate,
} from "@/lib/telegram/command-handler";

export async function POST(request: NextRequest) {
  const expectedSecret = getTelegramWebhookSecret();

  if (expectedSecret) {
    const incomingSecret = request.headers.get(
      "x-telegram-bot-api-secret-token"
    );
    if (incomingSecret !== expectedSecret) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized webhook request" },
        { status: 401 }
      );
    }
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (!update) {
    return NextResponse.json(
      { ok: false, error: "Invalid Telegram update payload" },
      { status: 400 }
    );
  }

  try {
    await handleTelegramUpdate(update);
  } catch (error) {
    console.error("[telegram-webhook] Gagal memproses update:", error);
  }

  return NextResponse.json({ ok: true });
}
