import type { Analytics, Order } from './types.ts';

export function createAnalytics(): Analytics {
  return {
    completedOrders: 0,
    revenue: 0,
    profit: 0,
    categories: {},
    customers: {},
    products: {},
    dailySales: {},
  };
}

export function calculateAnalytics(
  orders: Order[],
): Analytics {
  const result = createAnalytics();

  for (const order of orders) {
    if (order.status !== 'completed') continue;

    const revenue = order.price * order.quantity;
    const profit = (order.price - order.cost) * order.quantity;

    const day = new Date(order.createdAt)
      .toISOString()
      .slice(0, 10);

    result.completedOrders++;
    result.revenue += revenue;
    result.profit += profit;

    result.categories[order.categoryId] =
      (result.categories[order.categoryId] ?? 0) + revenue;

    result.customers[order.customerId] =
      (result.customers[order.customerId] ?? 0) + revenue;

    result.products[order.productId] =
      (result.products[order.productId] ?? 0) + profit;

    result.dailySales[day] =
      (result.dailySales[day] ?? 0) + revenue;
  }

  return result;
}

export function mergeAnalytics(
  results: Analytics[],
): Analytics {
  const merged = createAnalytics();

  for (const result of results) {
    merged.completedOrders += result.completedOrders;
    merged.revenue += result.revenue;
    merged.profit += result.profit;

    const fields = [
      'categories',
      'customers',
      'products',
      'dailySales',
    ] as const;

    for (const field of fields) {
      const target: Record<string, number> = merged[field];

      for (const [key, value] of Object.entries(result[field])) {
        target[key] = (target[key] ?? 0) + value;
      }
    }
  }

  return merged;
}

export function createReport(result: Analytics) {
  function top100(values: Record<string, number>) {
    return Object.entries(values)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 100);
  }

  return {
    completedOrders: result.completedOrders,
    revenue: result.revenue,
    profit: result.profit,
    averageOrderValue:
      result.revenue / (result.completedOrders || 1),
    categories: result.categories,
    topCustomers: top100(result.customers),
    topProducts: top100(result.products),
    dailySales: result.dailySales,
  };
}
