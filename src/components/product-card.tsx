'use client';

import type { Product } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/cart-context';
import { Badge } from './ui/badge';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const firstImage = product.images[0];

  const handleAddToCart = () => {
    addToCart(product, 1);
  };

  return (
    <Card className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg">
      <CardHeader className="p-0">
        <Link href={`/products/${product.id}`} className="block">
          <div className="relative aspect-square w-full">
            {firstImage ? (
               <Image
                src={firstImage.url}
                alt={firstImage.alt}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                data-ai-hint={firstImage.hint}
              />
            ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                    <span className="text-muted-foreground">No image</span>
                </div>
            )}
            {product.on_sale && <Badge className="absolute top-2 right-2">Sale</Badge>}
          </div>
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <Link href={`/products/${product.id}`}>
          <CardTitle className="text-lg font-medium leading-tight hover:text-primary transition-colors">
            {product.name}
          </CardTitle>
        </Link>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex justify-between items-center">
        <div className="font-semibold">
          {product.on_sale && product.sale_price ? (
            <div className="flex items-baseline gap-2">
              <span className="text-primary text-xl">${product.sale_price.toFixed(2)}</span>
              <span className="line-through text-muted-foreground text-sm">${product.price.toFixed(2)}</span>
            </div>
          ) : (
            <span className="text-xl">${product.price.toFixed(2)}</span>
          )}
        </div>
        <Button onClick={handleAddToCart} size="sm">
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
}
