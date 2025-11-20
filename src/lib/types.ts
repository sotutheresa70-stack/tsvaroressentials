export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  sale_price?: number;
  on_sale: boolean;
  category_id: string;
  stock_quantity: number;
  images: { url: string; alt: string; hint: string; }[];
};

export type Category = {
  id: string;
  name: string;
  description: string;
};

export type CartItem = {
  id: string; // This is the cart item ID (same as product ID in our Firestore structure)
  product: Product;
  quantity: number;
};

export type Order = {
  id: string;
  user_id: string;
  total_price: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  shipping_address: string;
  created_at: string;
  order_items: {
    product_id: string;
    quantity: number;
    price_at_purchase: number;
  }[];
};
