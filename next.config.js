/** @type {import('next').NextConfig} */
const path = require("path");

const nextConfig = {
  devIndicators: false,
  outputFileTracingRoot: path.join(__dirname),
  outputFileTracingIncludes: {
    "/api/analyze": ["./knowledge/**/*.md"]
  }
};

module.exports = nextConfig;
