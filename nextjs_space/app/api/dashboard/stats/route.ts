export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = (session.user as any)?.id;

    const [agents, tasks, completedTasks, failedTasks, pendingTasks, runningTasks, files, recentLogs] = await Promise.all([
      prisma.agent.count({ where: { userId, isActive: true } }),
      prisma.agentTask.count({ where: { userId } }),
      prisma.agentTask.count({ where: { userId, status: "completed" } }),
      prisma.agentTask.count({ where: { userId, status: "failed" } }),
      prisma.agentTask.count({ where: { userId, status: "pending" } }),
      prisma.agentTask.count({ where: { userId, status: "running" } }),
      prisma.projectFile.count({ where: { userId } }),
      prisma.activityLog.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    // Generate task-by-day data for last 7 days
    const now = new Date();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const tasksByDay = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      const [completed, failed] = await Promise.all([
        prisma.agentTask.count({ where: { userId, status: "completed", completedAt: { gte: start, lt: end } } }),
        prisma.agentTask.count({ where: { userId, status: "failed", completedAt: { gte: start, lt: end } } }),
      ]);
      tasksByDay.push({ date: days[date.getDay()] ?? "?", completed, failed, total: completed + failed });
    }

    return NextResponse.json({
      agents, tasks, completedTasks, failedTasks, pendingTasks, runningTasks, files, recentLogs, tasksByDay,
    });
  } catch (error: any) {
    console.error("Stats error:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
