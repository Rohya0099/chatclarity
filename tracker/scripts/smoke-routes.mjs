import http from "node:http";
import https from "node:https";

const baseUrl = process.env.SMOKE_BASE_URL || "http://localhost:3000";
const routes = [
  "/landing",
  "/pricing",
  "/privacy",
  "/terms",
  "/dashboard",
  "/settings",
  "/onboarding-v2",
  "/planning",
  "/analytics",
  "/archive",
  "/life-score",
  "/future",
  "/decision",
  "/ai-chat",
  "/ai-lab",
  "/plan-review"
];

function requestUrl(url) {
  const client = url.startsWith("https:") ? https : http;

  return new Promise((resolve) => {
    const request = client.get(url, { timeout: 12000 }, (response) => {
      response.resume();
      response.on("end", () => {
        resolve({
          url,
          status: response.statusCode ?? 0
        });
      });
    });

    request.on("timeout", () => {
      request.destroy(new Error("timeout"));
    });
    request.on("error", (error) => {
      resolve({
        url,
        status: 0,
        error: error.message
      });
    });
  });
}

const results = await Promise.all(
  routes.map((route) => requestUrl(new URL(route, baseUrl).toString()))
);
const failures = results.filter((result) => result.status < 200 || result.status >= 400);

for (const result of results) {
  const label = result.status ? result.status : `ERROR ${result.error ?? "unknown"}`;
  console.log(`${label} ${result.url}`);
}

if (failures.length) {
  process.exitCode = 1;
}
