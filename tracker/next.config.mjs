import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["10.86.79.174"],
  reactStrictMode: true,
  turbopack: {
    root: projectRoot
  }
};

export default nextConfig;
