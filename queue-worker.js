require("dotenv").config();

const { Queue, Worker } = require("bullmq");
const { createRedisClient } = require("./context-store");
const { runAnalysis } = require("./orchestrator");

const QUEUE_NAME = process.env.QUEUE_NAME || "attraction-analysis";

function createConnection() {
  const connection = createRedisClient();
  if (!connection) {
    throw new Error("REDIS_URL is required for BullMQ queue mode.");
  }
  return connection;
}

function createAnalysisQueue(connection = createConnection()) {
  return new Queue(QUEUE_NAME, { connection });
}

function createAnalysisWorker(connection = createConnection()) {
  return new Worker(
    QUEUE_NAME,
    async (job) => {
      const result = await runAnalysis(job.data);
      return result;
    },
    {
      connection,
      concurrency: Number(process.env.WORKER_CONCURRENCY || 5)
    }
  );
}

if (require.main === module) {
  const worker = createAnalysisWorker();

  worker.on("completed", (job) => {
    console.log(`analysis job ${job.id} completed`);
  });

  worker.on("failed", (job, error) => {
    console.error(`analysis job ${job && job.id} failed`, error);
  });
}

module.exports = {
  createAnalysisQueue,
  createAnalysisWorker
};
