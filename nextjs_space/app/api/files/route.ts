export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getFileUrl } from "@/lib/s3";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any)?.id;
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const where: any = { userId };
    if (category) where.category = category;

    const files = await prisma.projectFile.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    // Generate URLs for each file
    const filesWithUrls = await Promise.all(
      (files ?? []).map(async (f: any) => {
        try {
          const url = await getFileUrl(f.cloudStoragePath, f.fileType, f.isPublic);
          return { ...(f ?? {}), url };
        } catch {
          return { ...(f ?? {}), url: null };
        }
      })
    );

    return NextResponse.json(filesWithUrls);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
