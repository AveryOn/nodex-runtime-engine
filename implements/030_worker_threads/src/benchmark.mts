import { performance } from 'node:perf_hooks';
import { setTimeout } from 'node:timers/promises';

const port = Number(process.env.PORT ?? 3000);
const duration = Number(
  process.env.BENCHMARK_DURATION_SECONDS ?? 30,
) * 1000;

const baseUrl = `http://localhost:${port}`;

const analyticsTimes: number[] = [];
const healthTimes: number[] = [];

const deadline = performance.now() + duration;

let failedRequests = 0;

async function request(
  endpoint: string,
  samples: number[],
) {
  const startedAt = performance.now();

  try {
    const response = await fetch(`${baseUrl}/${endpoint}`);

    await response.arrayBuffer();

    if (!response.ok) {
      failedRequests++;
      return;
    }

    samples.push(performance.now() - startedAt);
  } catch {
    failedRequests++;
  }
}

async function analyticsLoad() {
  while (performance.now() < deadline) {
    await request('analytics', analyticsTimes);
  }
}

async function healthLoad() {
  while (performance.now() < deadline) {
    await request('health', healthTimes);
    await setTimeout(50);
  }
}

function summarize(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);

  function percentile(p: number) {
    if (!sorted.length) return null;

    return sorted[
      Math.max(0, Math.ceil(sorted.length * p) - 1)
    ];
  }

  return {
    requests: sorted.length,
    mean: sorted.length
      ? sorted.reduce((a, b) => a + b, 0) / sorted.length
      : null,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: sorted.at(-1),
  };
}

await fetch(`${baseUrl}/metrics`);

const startedAt = performance.now();

await Promise.all([
  analyticsLoad(),
  healthLoad(),
]);

const elapsed = performance.now() - startedAt;

const metrics = await fetch(
  `${baseUrl}/metrics`,
).then(response => response.json());

console.table({
  analytics: summarize(analyticsTimes),
  health: summarize(healthTimes),
});

console.table(metrics);

console.log({
  durationMs: elapsed,
  analyticsRequestsPerSecond:
    analyticsTimes.length / (elapsed / 1000),
  failedRequests,
});
