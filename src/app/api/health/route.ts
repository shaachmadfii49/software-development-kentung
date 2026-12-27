import { NextResponse } from "next/server";
import { getSystemHealth } from "@/lib/config";

export async function GET() {
  return NextResponse.json(getSystemHealth());
}
