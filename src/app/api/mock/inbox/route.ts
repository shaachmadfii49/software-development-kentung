import { NextResponse } from "next/server";
import { listDispatchLogs } from "@/lib/db/store";
import type { DispatchChannel } from "@/types/scam";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const channel = searchParams.get("channel") as DispatchChannel | null;
  const validChannels: DispatchChannel[] = ["bank", "iasc", "komdigi", "telegram"];
  const filter = channel && validChannels.includes(channel) ? channel : undefined;
  const logs = await listDispatchLogs(filter);
  return NextResponse.json({ logs });
}
