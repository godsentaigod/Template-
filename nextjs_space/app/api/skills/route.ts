export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const skills = await prisma.skill.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(skills);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const skill = await prisma.skill.create({
      data: {
        name: body?.name ?? "new-skill",
        description: body?.description ?? null,
        instructions: body?.instructions ?? null,
        category: body?.category ?? "general",
        isBuiltIn: false,
      },
    });
    return NextResponse.json(skill);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
