
export interface Order {
  id: number;
  customerId: number;
  productId: number;
  categoryId: number;
  quantity: number;
  price: number;
  cost: number;
  createdAt: number;
  status: 'completed' | 'cancelled' | 'pending';
}

export interface Analytics {
  completedOrders: number;
  revenue: number;
  profit: number;
  categories: Record<number, number>;
  customers: Record<number, number>;
  products: Record<number, number>;
  dailySales: Record<string, number>;
}
