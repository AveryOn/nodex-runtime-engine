import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';

import {
  calculateAnalytics,
  mergeAnalytics,
  createReport,
} from './analytics.mts';

import type { Order, Analytics } from './types.ts';

interface WorkerResult {
  result: Analytics;
  computationTime: number;
}

export class Executor {
  private workers: Worker[] = [];
  private busy = false;

  constructor(
    private orders: Order[],
    private mode: 'main' | 'worker',
    private workerCount: number,
  ) {}

  async initialize() {
    if (this.mode === 'main') return;

    const chunkSize = Math.ceil(
      this.orders.length / this.workerCount,
    );

    for (let i = 0; i < this.workerCount; i++) {
      const chunk = this.orders.slice(
        i * chunkSize,
        (i + 1) * chunkSize,
      );

      const worker = new Worker(
        new URL('./worker.mts', import.meta.url),
        {
          workerData: chunk,
          execArgv: [],
        },
      );

      this.workers.push(worker);

      await new Promise<void>((resolve, reject) => {
        worker.once('online', resolve);
        worker.once('error', reject);
      });
    }
  }

  private executeWorker(worker: Worker) {
    return new Promise<WorkerResult>((resolve, reject) => {
      const cleanup = () => {
        worker.off('message', onMessage);
        worker.off('error', onError);
        worker.off('exit', onExit);
      };

      const onMessage = (result: WorkerResult) => {
        cleanup();
        resolve(result);
      };

      const onError = (error: Error) => {
        cleanup();
        reject(error);
      };

      const onExit = (code: number) => {
        cleanup();
        reject(new Error(`Worker exited: ${code}`));
      };

      worker.once('message', onMessage);
      worker.once('error', onError);
      worker.once('exit', onExit);

      worker.postMessage('calculate');
    });
  }

  async execute() {
    if (this.busy) {
      throw new Error('Executor is busy');
    }

    this.busy = true;

    const startedAt = performance.now();

    try {
      let result: Analytics;
      let computationTimes: number[];
      let mergeTime = 0;

      if (this.mode === 'main') {
        const start = performance.now();

        result = calculateAnalytics(this.orders);
        computationTimes = [performance.now() - start];
      } else {
        const results = await Promise.all(
          this.workers.map(worker =>
            this.executeWorker(worker),
          ),
        );

        computationTimes = results.map(
          item => item.computationTime,
        );

        const mergeStartedAt = performance.now();

        result = mergeAnalytics(
          results.map(item => item.result),
        );

        mergeTime = performance.now() - mergeStartedAt;
      }

      const report = createReport(result);

      return {
        mode: this.mode,
        workerCount: this.workers.length,
        computationTimes,
        mergeTime,
        totalExecutionTime: performance.now() - startedAt,
        report,
      };
    } finally {
      this.busy = false;
    }
  }

  async close() {
    await Promise.all(
      this.workers.map(worker => worker.terminate()),
    );
  }
}
