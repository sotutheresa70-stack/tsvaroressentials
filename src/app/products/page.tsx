import { ProductsClient } from './products-client';

export const metadata = {
  title: 'All Products',
  description: 'Browse our full collection of essential products.',
};

export default function ProductsPage() {
  return (
    <div className="container mx-auto py-12 md:py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-headline font-bold">
          Our Collection
        </h1>
        <p className="text-lg text-muted-foreground mt-4 max-w-2xl mx-auto">
          Explore products designed with nature and your well-being in mind.
        </p>
      </div>
      <ProductsClient />
    </div>
  );
}
