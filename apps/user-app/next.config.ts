import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Extra hosts allowed to load the dev server (e.g. testing from a phone on your LAN).
  // Set ALLOWED_DEV_ORIGINS="192.168.1.5,192.168.1.6" in .env if you need it.
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),

  // Next.js can automatically create a standalone folder in .next/standalone 
  // that copies only the necessary files for a production deployment including 
  // select files in node_modules.
  // 
  // This will create a folder at .next/standalone 
  // which can then be deployed on its own without installing node_modules.
  output: "standalone",

  
  // Required in Turborepo so Next.js traces workspace packages (@wallet/db, @wallet/auth, etc.)
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
