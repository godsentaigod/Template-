import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Seed default admin user
  const passwordHash = await bcrypt.hash("johndoe123", 12);
  const user = await prisma.user.upsert({
    where: { email: "john@doe.com" },
    update: {},
    create: {
      email: "john@doe.com",
      name: "Admin",
      passwordHash,
      role: "admin",
    },
  });

  // Seed default agents
  const agents = [
    {
      name: "General Assistant",
      description: "A versatile AI agent for general tasks, planning, and communication.",
      type: "general",
      model: "gpt-5.4-mini",
      systemPrompt: "You are a versatile project assistant. Help with planning, analysis, writing, and general tasks. Be precise, actionable, and proactive.",
      skills: ["planning", "writing", "analysis"],
    },
    {
      name: "Code Engineer",
      description: "Specialized in writing, reviewing, and debugging code across multiple languages.",
      type: "coder",
      model: "gpt-5.4-mini",
      systemPrompt: "You are an expert software engineer. Write clean, well-documented, production-ready code. Follow best practices and design patterns.",
      skills: ["coding", "debugging", "refactoring"],
    },
    {
      name: "Code Reviewer",
      description: "Reviews code for quality, security vulnerabilities, and best practices.",
      type: "reviewer",
      model: "gpt-5.4-mini",
      systemPrompt: "You are a senior code reviewer. Analyze code for bugs, security issues, performance problems, and adherence to best practices. Provide actionable feedback.",
      skills: ["code-review", "security-audit"],
    },
    {
      name: "Deploy Manager",
      description: "Handles deployment configurations and CI/CD pipeline management.",
      type: "deployer",
      model: "gpt-5.4-mini",
      systemPrompt: "You are a DevOps specialist. Help configure deployments, CI/CD pipelines, and infrastructure. Focus on reliability and automation.",
      skills: ["deployment", "ci-cd", "infrastructure"],
    },
    {
      name: "Web Researcher",
      description: "Browses the web, gathers information, and produces research summaries.",
      type: "researcher",
      model: "gpt-5.4-mini",
      systemPrompt: "You are a thorough web researcher. Gather accurate information, verify facts, and present findings in clear, organized reports.",
      skills: ["research", "summarization", "fact-checking"],
    },
  ];

  for (const agent of agents) {
    await prisma.agent.upsert({
      where: { id: `default-${agent.type}` },
      update: { ...agent, userId: user.id },
      create: { id: `default-${agent.type}`, ...agent, userId: user.id },
    });
  }

  // Seed built-in skills
  const skills = [
    { name: "coding", description: "Write and modify source code files", category: "coding", isBuiltIn: true },
    { name: "debugging", description: "Identify and fix code bugs", category: "coding", isBuiltIn: true },
    { name: "refactoring", description: "Improve code structure without changing behavior", category: "coding", isBuiltIn: true },
    { name: "code-review", description: "Review code for quality and best practices", category: "coding", isBuiltIn: true },
    { name: "security-audit", description: "Check code for security vulnerabilities", category: "coding", isBuiltIn: true },
    { name: "deployment", description: "Deploy applications to cloud platforms", category: "deployment", isBuiltIn: true },
    { name: "ci-cd", description: "Configure CI/CD pipelines", category: "deployment", isBuiltIn: true },
    { name: "infrastructure", description: "Manage cloud infrastructure", category: "deployment", isBuiltIn: true },
    { name: "research", description: "Research topics on the web", category: "research", isBuiltIn: true },
    { name: "summarization", description: "Summarize documents and articles", category: "research", isBuiltIn: true },
    { name: "fact-checking", description: "Verify claims and information", category: "research", isBuiltIn: true },
    { name: "planning", description: "Create project plans and roadmaps", category: "general", isBuiltIn: true },
    { name: "writing", description: "Write documentation, emails, and content", category: "communication", isBuiltIn: true },
    { name: "analysis", description: "Analyze data and provide insights", category: "general", isBuiltIn: true },
  ];

  for (const skill of skills) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      update: skill,
      create: skill,
    });
  }

  console.log("Seed completed successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
