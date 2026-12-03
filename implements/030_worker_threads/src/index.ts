/*
  Поработаем с потоками.
  По теории, в процессоре есть свои аппаратные потоки (1 аппаратный поток = 1 логический процессор)
  И программный поток (Software Thread) - это единица исполнения внутри процесса операционной системы.
  Операционная система распределяет программные потоки между аппаратными потоками с помощью планировщика (Scheduler).
*/

/*
  HTTP Сервер который реализует серверный обработчики сервиса заказов
*/


import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import * as dotenv from 'dotenv'
dotenv.config()

import { Executor } from './executor.mjs';
import { Metrics } from './metrics.mjs';
import type { Order } from './types';

async function main() {
  const startupTime = performance.now();

  if(
       typeof process.env.PORT === 'undefined'
    || typeof process.env.EXECUTION_MODE === 'undefined'
    || typeof process.env.WORKER_COUNT === 'undefined'
  ) {
    throw new Error('Check env file!')
  }

  const port = Number(process.env.PORT);
  const mode = process.env.EXECUTION_MODE;
  const workerCount = Number(process.env.WORKER_COUNT);

  if (mode !== 'main' && mode !== 'worker') {
    throw new Error('Invalid EXECUTION_MODE');
  }

  if (!Number.isInteger(workerCount) || workerCount < 1) {
    throw new Error('Invalid WORKER_COUNT');
  }

  const orders: Order[] = JSON.parse(
    readFileSync('./data/orders.mock.json', 'utf8'),
  );

  const executor = new Executor(
    orders,
    mode,
    workerCount,
  );

  await executor.initialize();

  const metrics = new Metrics();

  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');

    switch (req.url) {
      case '/health':
        res.end(JSON.stringify({ status: 'ok' }));
        break;

      case '/metrics':
        const metricsReady = metrics.collect()
        console.table(metricsReady)
        res.end(JSON.stringify(metricsReady));
        break;

      case '/analytics':
        try {
          const result = await executor.execute();

          console.log({
            mode: result.mode,
            computationTimes: result.computationTimes,
            mergeTime: result.mergeTime,
            totalExecutionTime: result.totalExecutionTime,
          });

          res.end(JSON.stringify(result));
        } catch (error) {
          res.statusCode =
            error instanceof Error &&
            error.message === 'Executor is busy'
              ? 503
              : 500;

          res.end(JSON.stringify({
            error: String(error),
          }));
        }
        break;

      default:
        res.statusCode = 404;
        res.end();
    }
  });

  server.listen(port, () => {
    console.table({
      port,
      mode,
      workerCount: mode === 'worker' ? workerCount : 0,
      orders: orders.length,
      startupTime: performance.now() - startupTime,
    });
  });

  async function shutdown() {
    server.close(async () => {
      metrics.close();
      await executor.close();
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
