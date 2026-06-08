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
    const status = searchParams.get("status");
    const type = searchParams.get("type");

    const where: any = { userId };
    if (status) where.status = status;
    if (type) where.type = type;

    const tasks = await prisma.agentTask.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { agent: { select: { name: true, type: true } } },
    });
    return NextResponse.json(tasks);
  } catch (error: any) {
    console.error("Tasks GET error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const body = await request.json();
    const task = await prisma.agentTask.create({
      data: {
        title: body?.title ?? "Untitled Task",
        description: body?.description ?? null,
        type: body?.type ?? "general",
        priority: body?.priority ?? 0,
        input: body?.input ?? null,
        agentId: body?.agentId ?? null,
        userId,
      },
    });
    await prisma.activityLog.create({
      data: { level: "info", category: "task", message: `Task "${task.title}" created`, userId, taskId: task.id },
    });
    return NextResponse.json(task);
  } catch (error: any) {
    console.error("Tasks POST error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
