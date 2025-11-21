
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useFirestore } from '@/firebase';
import { doc, setDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { Product } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Upload } from 'lucide-react';

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be non-negative'),
  sale_price: z.coerce.number().optional(),
  on_sale: z.boolean().default(false),
  stock_quantity: z.coerce.number().int('Stock must be an integer').min(0, 'Stock must be non-negative'),
  image_url: z.string().optional(),
  image_alt: z.string().optional(),
  image_hint: z.string().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  product: Product | null;
}

export function ProductForm({ isOpen, onOpenChange, product }: ProductFormProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      sale_price: undefined,
      on_sale: false,
      stock_quantity: 0,
      image_url: '',
      image_alt: '',
      image_hint: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (product) {
        const imageUrl = product.images?.[0]?.url || '';
        form.reset({
          name: product.name,
          description: product.description,
          price: product.price,
          sale_price: product.sale_price,
          on_sale: product.on_sale,
          stock_quantity: product.stock_quantity,
          image_url: imageUrl,
          image_alt: product.images?.[0]?.alt || '',
          image_hint: product.images?.[0]?.hint || '',
        });
        setImagePreview(imageUrl);
      } else {
        form.reset({
          name: '',
          description: '',
          price: 0,
          sale_price: undefined,
          on_sale: false,
          stock_quantity: 0,
          image_url: '',
          image_alt: '',
          image_hint: '',
        });
        setImagePreview(null);
      }
    }
  }, [product, form, isOpen]);
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            const dataUrl = reader.result as string;
            form.setValue('image_url', dataUrl);
            setImagePreview(dataUrl);
        };
        reader.readAsDataURL(file);
    }
  };


  const onSubmit = async (data: ProductFormValues) => {
    if (!firestore) return;
    const productRef = product ? doc(firestore, 'products', product.id) : doc(collection(firestore, 'products'));
    
    try {
      // Find a suitable placeholder if no image URL is provided.
      const imageUrl = data.image_url || PlaceHolderImages.find(p => p.id === 'product-1')?.imageUrl || '';
      const imageHint = data.image_hint || 'product image';
      
      const productData: Omit<Product, 'id'> = {
        name: data.name,
        description: data.description || '',
        price: data.price,
        on_sale: data.on_sale,
        stock_quantity: data.stock_quantity,
        images: [{ 
            url: imageUrl, 
            alt: data.image_alt || data.name,
            hint: imageHint
        }],
      };
      
      if (data.on_sale && data.sale_price !== undefined && !isNaN(data.sale_price)) {
          productData.sale_price = data.sale_price;
      }

      await setDoc(productRef, {
        id: productRef.id,
        ...productData
      }, { merge: true });

      toast({
        title: product ? 'Product Updated' : 'Product Created',
        description: `Product "${data.name}" has been saved.`,
      });
      onOpenChange(false);
    } catch (error) {
       console.error("Error saving product:", error);
       toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save the product. Check console for details.',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit Product' : 'Add New Product'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
             <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Organic Green Tea" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder="A short description of the product." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="stock_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                 <FormField
                  control={form.control}
                  name="on_sale"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm mt-8">
                      <div className="space-y-0.5">
                        <FormLabel>On Sale</FormLabel>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                 <FormField
                    control={form.control}
                    name="sale_price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sale Price</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} disabled={!form.watch('on_sale')} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
            </div>

            <div className="space-y-4 pt-4">
                <h3 className="text-sm font-medium">Image</h3>
                 <FormItem>
                    <FormLabel>Product Image</FormLabel>
                    <FormControl>
                        <div className="flex items-center gap-4">
                            {imagePreview ? (
                                <Image src={imagePreview} alt="Image preview" width={80} height={80} className="rounded-md object-cover aspect-square" />
                            ) : (
                                <div className="w-20 h-20 rounded-md bg-muted flex items-center justify-center">
                                    <Upload className="h-6 w-6 text-muted-foreground" />
                                </div>
                            )}
                            <Input type="file" accept="image/*" className="flex-1" onChange={handleImageChange} />
                        </div>
                    </FormControl>
                    <FormMessage />
                </FormItem>

                 <FormField
                    control={form.control}
                    name="image_alt"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Image Alt Text</FormLabel>
                        <FormControl>
                            <Input placeholder="A descriptive alt text" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="image_hint"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>AI Hint</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. green tea" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>


            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Save Product</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
