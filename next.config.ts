import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep this project's AGENTS.md owned by the assignment.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    agentFeedback: false,
  },
  // Keep the PostgreSQL driver out of the Next.js bundle.
  serverExternalPackages: ["@prisma/adapter-pg", "pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
