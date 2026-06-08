export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const { cloud_storage_path, isPublic, fileName, fileType, fileSize, category, description } = await request.json();
    if (!cloud_storage_path || !fileName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const file = await prisma.projectFile.create({
      data: {
        cloudStoragePath: cloud_storage_path,
        isPublic: isPublic ?? false,
        fileName: fileName ?? "unknown",
        fileType: fileType ?? "application/octet-stream",
        fileSize: fileSize ?? 0,
        category: category ?? "general",
        description: description ?? null,
        userId,
      },
    });
    await prisma.activityLog.create({
      data: { level: "info", category: "file", message: `File "${fileName}" uploaded`, userId },
    });
    return NextResponse.json(file);
  } catch (error: any) {
    console.error("Upload complete error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
