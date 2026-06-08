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
    const { to, subject, body: emailBody, isHtml } = await request.json();

    if (!to || !subject || !emailBody) {
      return NextResponse.json({ error: "to, subject, and body required" }, { status: 400 });
    }

    const appUrl = process.env.NEXTAUTH_URL ?? "";
    let appName = "Sovereign";
    try { appName = new URL(appUrl)?.hostname?.split(".")?.[0] ?? "Sovereign"; } catch {}

    const response = await fetch("https://apps.abacus.ai/api/sendNotificationEmail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        app_id: process.env.WEB_APP_ID,
        notification_id: process.env.NOTIF_ID_PROJECT_COMMUNICATION,
        subject,
        body: emailBody,
        is_html: isHtml ?? true,
        recipient_email: to,
        sender_email: `noreply@${new URL(appUrl).hostname}`,
        sender_alias: appName,
      }),
    });

    const result = await response.json();
    if (!result?.success && !result?.notification_disabled) {
      throw new Error(result?.message ?? "Failed to send email");
    }

    await prisma.activityLog.create({
      data: { level: "info", category: "email", message: `Email sent to ${to}: ${subject}`, userId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Email error:", error);
    return NextResponse.json({ error: error?.message ?? "Failed to send email" }, { status: 500 });
  }
}
