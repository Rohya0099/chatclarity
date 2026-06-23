require("dotenv").config();

const Redis = require("ioredis");

const DEFAULT_TTL_SECONDS = Number(process.env.CONTEXT_TTL_SECONDS || 60 * 60 * 24 * 7);

function createRedisClient() {
  if (process.env.MOCK_REDIS !== "false") {
    return null;
  }

  if (!process.env.REDIS_URL) {
    return null;
  }

  return new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false
  });
}

class ContextStore {
  constructor(redis = createRedisClient()) {
    this.redis = redis;
    this.memory = new Map();
    this.ttlSeconds = DEFAULT_TTL_SECONDS;
  }

  historyKey(userId) {
    return `ctx:${userId}:history`;
  }

  rateLimitKey(userId) {
    const month = new Date().toISOString().slice(0, 7);
    return `rate:${userId}:${month}`;
  }

  async getHistory(userId) {
    if (!userId) return [];

    if (this.redis) {
      const raw = await this.redis.get(this.historyKey(userId));
      return raw ? JSON.parse(raw) : [];
    }

    return this.memory.get(this.historyKey(userId)) || [];
  }

  async appendHistory(userId, entry) {
    if (!userId) return;

    const history = await this.getHistory(userId);
    const next = [...history, entry].slice(-25);

    if (this.redis) {
      await this.redis.set(this.historyKey(userId), JSON.stringify(next), "EX", this.ttlSeconds);
      return;
    }

    this.memory.set(this.historyKey(userId), next);
  }

  async getMonthlyUsage(userId) {
    if (!userId) return 0;

    if (this.redis) {
      const count = await this.redis.get(this.rateLimitKey(userId));
      return Number(count || 0);
    }

    return Number(this.memory.get(this.rateLimitKey(userId)) || 0);
  }

  async incrementMonthlyUsage(userId) {
    if (!userId) return 0;

    if (this.redis) {
      const key = this.rateLimitKey(userId);
      const count = await this.redis.incr(key);
      await this.redis.expire(key, 60 * 60 * 24 * 32);
      return count;
    }

    const key = this.rateLimitKey(userId);
    const count = Number(this.memory.get(key) || 0) + 1;
    this.memory.set(key, count);
    return count;
  }

  async disconnect() {
    if (this.redis) {
      await this.redis.quit();
    }
  }
}

module.exports = {
  ContextStore,
  createRedisClient
};
