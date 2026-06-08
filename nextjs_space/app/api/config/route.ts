export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const where: any = { userId };
    if (category) where.category = category;

    const configs = await prisma.projectConfig.findMany({ where, orderBy: { key: "asc" } });
    // Mask secret values
    const masked = (configs ?? []).map((c: any) => ({
      ...(c ?? {}),
      value: c?.isSecret ? "••••••••" : c?.value,
    }));
    return NextResponse.json(masked);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const body = await request.json();
    const config = await prisma.projectConfig.upsert({
      where: { key_userId: { key: body?.key, userId } },
      update: { value: body?.value ?? "", category: body?.category ?? "general", description: body?.description, isSecret: body?.isSecret ?? false },
      create: { key: body?.key, value: body?.value ?? "", category: body?.category ?? "general", description: body?.description, isSecret: body?.isSecret ?? false, userId },
    });
    await prisma.activityLog.create({
      data: { level: "info", category: "system", message: `Config "${body?.key}" updated`, userId },
    });
    return NextResponse.json(config);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
