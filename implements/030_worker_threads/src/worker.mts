import {
  parentPort,
  workerData,
} from 'node:worker_threads';

import { performance } from 'node:perf_hooks';
import { calculateAnalytics } from './analytics.mts';
import type { Order } from './types.ts';

const orders = workerData as Order[];

parentPort!.on('message', () => {
  const startedAt = performance.now();

  const result = calculateAnalytics(orders);

  parentPort!.postMessage({
    result,
    computationTime: performance.now() - startedAt,
  });
});
