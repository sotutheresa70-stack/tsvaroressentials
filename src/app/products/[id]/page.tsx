'use client';

import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { AddToCartForm } from './add-to-cart-form';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Product } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const firestore = useFirestore();
  const productRef = useMemoFirebase(() => {
    if (!firestore || !params.id) return null;
    return doc(firestore, 'products', params.id);
  }, [firestore, params.id]);
  const { data: product, isLoading, error } = useDoc<Product>(productRef);

  if (isLoading) {
    return (
       <div className="container mx-auto py-12 md:py-24">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-16 items-start">
          <Skeleton className="aspect-square w-full rounded-lg" />
          <div className="space-y-6">
            <Skeleton className="h-8 w-2/4" />
            <Skeleton className="h-12 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-40" />
          </div>
        </div>
       </div>
    )
  }

  if (!product || error) {
    notFound();
  }

  return (
    <div className="container mx-auto py-12 md:py-24">
      <div className="grid md:grid-cols-2 gap-8 lg:gap-16 items-start">
        <Carousel className="w-full">
          <CarouselContent>
            {product.images?.length > 0 ? (
              product.images.map((img, index) => (
                <CarouselItem key={index}>
                  <div className="relative aspect-square w-full">
                    <Image
                      src={img.url}
                      alt={img.alt}
                      fill
                      className="object-cover rounded-lg shadow-lg"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      data-ai-hint={img.hint}
                    />
                  </div>
                </CarouselItem>
              ))
            ) : (
              <CarouselItem>
                <div className="relative aspect-square w-full bg-muted flex items-center justify-center rounded-lg">
                  <span className="text-muted-foreground">No Image</span>
                </div>
              </CarouselItem>
            )}
          </CarouselContent>
           {product.images?.length > 1 && (
            <>
                <CarouselPrevious className="left-2" />
                <CarouselNext className="right-2" />
            </>
           )}
        </Carousel>

        <div className="space-y-6">
          <div>
            {product.on_sale && <Badge>Sale</Badge>}
            <h1 className="text-3xl md:text-4xl font-headline font-bold mt-2">
              {product.name}
            </h1>
          </div>

          <div className="font-semibold text-3xl">
            {product.on_sale && product.sale_price ? (
              <div className="flex items-baseline gap-3">
                <span className="text-primary">${product.sale_price.toFixed(2)}</span>
                <span className="line-through text-muted-foreground text-xl">
                  ${product.price.toFixed(2)}
                </span>
              </div>
            ) : (
              <span>${product.price.toFixed(2)}</span>
            )}
          </div>

          <p className="text-lg text-muted-foreground">{product.description}</p>
          
          <AddToCartForm product={product} />

        </div>
      </div>
    </div>
  );
}
