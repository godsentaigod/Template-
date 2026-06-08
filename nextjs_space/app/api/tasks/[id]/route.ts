export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const body = await request.json();
    await prisma.agentTask.updateMany({
      where: { id: params?.id, userId },
      data: {
        ...(body?.status !== undefined && { status: body.status }),
        ...(body?.title !== undefined && { title: body.title }),
        ...(body?.description !== undefined && { description: body.description }),
        ...(body?.output !== undefined && { output: body.output }),
        ...(body?.errorMessage !== undefined && { errorMessage: body.errorMessage }),
        ...(body?.status === "running" && { startedAt: new Date() }),
        ...(body?.status === "completed" && { completedAt: new Date() }),
        ...(body?.status === "failed" && { completedAt: new Date() }),
      },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    await prisma.agentTask.deleteMany({ where: { id: params?.id, userId } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
