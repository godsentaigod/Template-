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
    const level = searchParams.get("level");
    const category = searchParams.get("category");
    const limit = parseInt(searchParams.get("limit") ?? "100", 10);

    const where: any = { userId };
    if (level) where.level = level;
    if (category) where.category = category;

    const logs = await prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 500),
      include: {
        agent: { select: { name: true } },
        task: { select: { title: true } },
      },
    });
    return NextResponse.json(logs);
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
    const log = await prisma.activityLog.create({
      data: {
        level: body?.level ?? "info",
        category: body?.category ?? "system",
        message: body?.message ?? "",
        metadata: body?.metadata ? JSON.stringify(body.metadata) : null,
        userId,
        agentId: body?.agentId ?? null,
        taskId: body?.taskId ?? null,
      },
    });
    return NextResponse.json(log);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
