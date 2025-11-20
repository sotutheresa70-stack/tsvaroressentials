import { CartClient } from './cart-client';

export const metadata = {
  title: 'Shopping Cart',
};

export default function CartPage() {
  return (
    <div className="container mx-auto py-12 md:py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-headline font-bold">
          Your Cart
        </h1>
        <p className="text-lg text-muted-foreground mt-4 max-w-2xl mx-auto">
          Review your items and proceed to checkout.
        </p>
      </div>
      <CartClient />
    </div>
  );
}
