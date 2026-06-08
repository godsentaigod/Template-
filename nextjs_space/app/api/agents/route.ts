export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const agents = await prisma.agent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { tasks: true } } },
    });
    return NextResponse.json(agents);
  } catch (error: any) {
    console.error("Agents GET error:", error);
    return NextResponse.json({ error: "Failed to fetch agents" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const body = await request.json();
    const agent = await prisma.agent.create({
      data: {
        name: body?.name ?? "New Agent",
        description: body?.description ?? null,
        type: body?.type ?? "general",
        model: body?.model ?? "gpt-5.4-mini",
        systemPrompt: body?.systemPrompt ?? null,
        temperature: body?.temperature ?? 0.7,
        maxTokens: body?.maxTokens ?? 3000,
        skills: body?.skills ?? [],
        userId,
      },
    });
    await prisma.activityLog.create({
      data: { level: "info", category: "agent", message: `Agent "${agent.name}" created`, userId, agentId: agent.id },
    });
    return NextResponse.json(agent);
  } catch (error: any) {
    console.error("Agents POST error:", error);
    return NextResponse.json({ error: "Failed to create agent" }, { status: 500 });
  }
}
