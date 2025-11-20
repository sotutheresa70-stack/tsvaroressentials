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
  userId: string;
  totalPrice: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  shippingAddress: string;
  createdAt: string | { seconds: number; nanoseconds: number; }; // Support for Firestore Timestamp
};

export type OrderItem = {
    id: string;
    orderId: string;
    productId: string;
    productName: string; // Denormalized for display
    quantity: number;
    priceAtPurchase: number;
}

export type UserProfile = {
    id: string;
    email: string;
    fullName?: string;
    address?: string;
    phoneNumber?: string;
}
