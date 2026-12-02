import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import type { Order } from './types.ts';

if (!process.env.ORDERS_COUNT) {
  throw new Error('Env. Variable ORDERS_COUNT is not defined!')
}
if (!process.env.RANDOM_SEED) {
  throw new Error('Env. Variable RANDOM_SEED is not defined!')
}

const count = Number(process.env.ORDERS_COUNT);
let seed = Number(process.env.RANDOM_SEED) >>> 0;

function random(): number {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

  return seed / 4294967296;
}

function randomInt(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

const orders: Order[] = [];
const startDate = Date.UTC(2026, 0, 1);


const startTime = performance.now()

for (let i = 0; i < count; i++) {
  const cost = randomInt(100, 100_000);

  orders.push({
    id: i + 1,
    customerId: randomInt(1, 100_000),
    productId: randomInt(1, 10_000),
    categoryId: randomInt(1, 100),
    quantity: randomInt(1, 10),
    price: cost + randomInt(100, 20_000),
    cost,
    createdAt: startDate + randomInt(0, 31_535_999) * 1000,
    status: random() > 0.15 ? 'completed' : 'cancelled',
  });
}

writeFileSync(
  new URL('../data/orders.mock.json', import.meta.url),
  JSON.stringify(orders),
);

console.log(`Generated ${orders.length} orders`);
console.table([{
  rows_count: orders.length,
  time: performance.now() - startTime,
} ])
