export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteFile } from "@/lib/s3";

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const file = await prisma.projectFile.findFirst({ where: { id: params?.id, userId } });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
    try { await deleteFile(file.cloudStoragePath); } catch {}
    await prisma.projectFile.delete({ where: { id: file.id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
