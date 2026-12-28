import { NextResponse } from "next/server";
import { listDispatchLogs } from "@/lib/db/store";
import type { DispatchChannel } from "@/types/scam";

const validChannels: DispatchChannel[] = ["bank", "iasc", "komdigi", "telegram"];

export async function GET(req: Request) {
  const channel = new URL(req.url).searchParams.get("channel");
  const filter = validChannels.find((c) => c === channel);
  return NextResponse.json({ logs: await listDispatchLogs(filter) });
}
