
export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  sale_price?: number;
  on_sale: boolean;
  category_id?: string;
  stock_quantity: number;
  images: { url: string; alt: string; hint: string }[];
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
  user_email?: string;
  total_price: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  shipping_address: string;
  created_at: string | { seconds: number; nanoseconds: number }; // Support for Firestore Timestamp
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string; // Denormalized for display
  quantity: number;
  price_at_purchase: number;
};

export type UserProfile = {
  id: string;
  email: string;
  full_name?: string;
  address?: string;
  phone_number?: string;
};
