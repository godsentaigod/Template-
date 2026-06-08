export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const userId = (session.user as any)?.id;
    const { messages, agentId, model: requestModel } = await request.json();

    let systemPrompt = "You are a helpful AI assistant within the Sovereign project management system. Help the user with their development tasks.";
    let model = requestModel ?? "gpt-5.4-mini";
    let temperature = 0.7;
    let maxTokens = 3000;

    if (agentId) {
      const agent = await prisma.agent.findFirst({ where: { id: agentId, userId } });
      if (agent) {
        systemPrompt = agent.systemPrompt ?? systemPrompt;
        model = agent.model ?? model;
        temperature = agent.temperature ?? temperature;
        maxTokens = agent.maxTokens ?? maxTokens;
      }
    }

    const fullMessages = [
      { role: "system", content: systemPrompt },
      ...(messages ?? []),
    ];

    const response = await fetch("https://apps.abacus.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({ model, messages: fullMessages, stream: true, max_tokens: maxTokens, temperature }),
    });

    if (!response?.ok) {
      const errText = await response?.text?.();
      return new Response(JSON.stringify({ error: errText ?? "LLM API failed" }), { status: 500 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response?.body?.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        try {
          while (true) {
            const { done, value } = (await reader?.read()) ?? { done: true, value: undefined };
            if (done) break;
            const chunk = decoder.decode(value);
            controller.enqueue(encoder.encode(chunk));
          }
        } catch (error) {
          console.error("Stream error:", error);
          controller.error(error);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: "Chat failed" }), { status: 500 });
  }
}
