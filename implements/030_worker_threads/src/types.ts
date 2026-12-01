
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
