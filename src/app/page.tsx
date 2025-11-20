import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { getProducts } from '@/lib/api';
import { ProductCard } from '@/components/product-card';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default async function Home() {
  const products = await getProducts({ limit: 4 });
  const heroImage = PlaceHolderImages.find((img) => img.id === 'hero-1');

  return (
    <div className="flex flex-col gap-12 md:gap-24">
      <section className="relative w-full">
        <div className="container mx-auto grid lg:grid-cols-2 gap-8 items-center py-12 md:py-24">
          <div className="flex flex-col items-start gap-4 text-center lg:text-left">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-headline font-bold tracking-tighter">
              Discover Your Natural Balance
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-xl mx-auto lg:mx-0">
              Explore our curated collection of essential products, designed to
              bring tranquility and wellness into your daily life.
            </p>
            <div className="flex gap-4 mx-auto lg:mx-0">
              <Button asChild size="lg">
                <Link href="/products">Shop Now</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/about">Learn More</Link>
              </Button>
            </div>
          </div>
          <div className="relative h-64 md:h-96 lg:h-[450px] w-full">
            {heroImage && (
              <Image
                src={heroImage.imageUrl}
                alt={heroImage.description}
                fill
                className="object-cover rounded-lg shadow-lg"
                data-ai-hint={heroImage.imageHint}
                priority
              />
            )}
          </div>
        </div>
      </section>

      <section className="container mx-auto">
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-3xl md:text-4xl font-headline font-bold">
            Featured Products
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Handpicked for you, our featured products represent the best in
            quality and value.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mt-8">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        <div className="mt-12 text-center">
          <Button asChild variant="secondary" size="lg">
            <Link href="/products">View All Products</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
