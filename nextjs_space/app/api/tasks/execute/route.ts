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
    const { taskId } = await request.json();
    if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

    const task = await prisma.agentTask.findFirst({
      where: { id: taskId, userId },
      include: { agent: true },
    });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    // Update task to running
    await prisma.agentTask.update({ where: { id: taskId }, data: { status: "running", startedAt: new Date() } });
    await prisma.activityLog.create({
      data: { level: "info", category: "task", message: `Task "${task.title}" started`, userId, taskId, agentId: task?.agentId },
    });

    const agent = task?.agent;
    const systemPrompt = agent?.systemPrompt ?? "You are a helpful AI assistant. Complete the given task precisely.";
    const model = agent?.model ?? "gpt-5.4-mini";
    const maxTokens = agent?.maxTokens ?? 3000;
    const temperature = agent?.temperature ?? 0.7;

    const messages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Task: ${task.title}\n\nDescription: ${task?.description ?? "No description"}\n\nInput: ${task?.input ?? "No additional input"}\n\nPlease complete this task and provide your output.` },
    ];

    // Stream LLM response
    const response = await fetch("https://apps.abacus.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({ model, messages, stream: true, max_tokens: maxTokens, temperature }),
    });

    if (!response?.ok) {
      const errText = await response?.text?.();
      await prisma.agentTask.update({ where: { id: taskId }, data: { status: "failed", errorMessage: errText ?? "LLM API call failed", completedAt: new Date() } });
      await prisma.activityLog.create({
        data: { level: "error", category: "task", message: `Task "${task.title}" failed: LLM API error`, userId, taskId },
      });
      return NextResponse.json({ error: "LLM API call failed" }, { status: 500 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response?.body?.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        let buffer = "";
        let partialRead = "";

        try {
          while (true) {
            const { done, value } = (await reader?.read()) ?? { done: true, value: undefined };
            if (done) break;
            partialRead += decoder.decode(value, { stream: true });
            const lines = partialRead.split("\n");
            partialRead = lines?.pop() ?? "";
            for (const line of lines ?? []) {
              if (line?.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") {
                  // Save output
                  await prisma.agentTask.update({
                    where: { id: taskId },
                    data: { status: "completed", output: buffer, completedAt: new Date() },
                  });
                  await prisma.activityLog.create({
                    data: { level: "info", category: "task", message: `Task "${task.title}" completed`, userId, taskId, agentId: task?.agentId },
                  });
                  const finalData = JSON.stringify({ status: "completed", output: buffer });
                  controller.enqueue(encoder.encode(`data: ${finalData}\n\n`));
                  controller.close();
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed?.choices?.[0]?.delta?.content ?? "";
                  buffer += content;
                  const progressData = JSON.stringify({ status: "streaming", content, partial: buffer });
                  controller.enqueue(encoder.encode(`data: ${progressData}\n\n`));
                } catch {}
              }
            }
          }
          // If we got here without [DONE], still save
          if (buffer) {
            await prisma.agentTask.update({
              where: { id: taskId },
              data: { status: "completed", output: buffer, completedAt: new Date() },
            });
          }
          controller.close();
        } catch (error: any) {
          console.error("Stream error:", error);
          await prisma.agentTask.update({
            where: { id: taskId },
            data: { status: "failed", errorMessage: error?.message ?? "Stream error", completedAt: new Date() },
          });
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("Execute error:", error);
    return NextResponse.json({ error: "Failed to execute task" }, { status: 500 });
  }
}
