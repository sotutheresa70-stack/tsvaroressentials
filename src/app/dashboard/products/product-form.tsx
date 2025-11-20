'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, setDoc, collection } from 'firebase/firestore';
import type { Product, Category } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be non-negative'),
  sale_price: z.coerce.number().optional(),
  on_sale: z.boolean().default(false),
  category_id: z.string().min(1, 'Category is required'),
  stock_quantity: z.coerce.number().int('Stock must be an integer').min(0, 'Stock must be non-negative'),
  image_url: z.string().url('Must be a valid URL').optional(),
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
  
  const categoriesCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'categories');
  }, [firestore]);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesCollectionRef);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      sale_price: undefined,
      on_sale: false,
      category_id: '',
      stock_quantity: 0,
      image_url: '',
      image_alt: '',
      image_hint: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (product) {
        form.reset({
          name: product.name,
          description: product.description,
          price: product.price,
          sale_price: product.sale_price,
          on_sale: product.on_sale,
          category_id: product.category_id,
          stock_quantity: product.stock_quantity,
          image_url: product.images[0]?.url || '',
          image_alt: product.images[0]?.alt || '',
          image_hint: product.images[0]?.hint || '',
        });
      } else {
        form.reset({
          name: '',
          description: '',
          price: 0,
          sale_price: undefined,
          on_sale: false,
          category_id: '',
          stock_quantity: 0,
          image_url: '',
          image_alt: '',
          image_hint: '',
        });
      }
    }
  }, [product, form, isOpen]);

  const onSubmit = async (data: ProductFormValues) => {
    if (!firestore) return;
    const productRef = product ? doc(firestore, 'products', product.id) : doc(collection(firestore, 'products'));
    
    try {
      // Find a suitable placeholder if no image URL is provided.
      const imageUrl = data.image_url || PlaceHolderImages.find(p => p.id === 'product-1')?.imageUrl || '';
      const imageHint = data.image_hint || 'product image';

      await setDoc(productRef, {
        id: productRef.id,
        name: data.name,
        description: data.description,
        price: data.price,
        sale_price: data.sale_price,
        on_sale: data.on_sale,
        category_id: data.category_id,
        stock_quantity: data.stock_quantity,
        images: [{ 
            url: imageUrl, 
            alt: data.image_alt || data.name,
            hint: imageHint
        }],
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
                    name="category_id"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <FormControl>
                            <SelectTrigger disabled={categoriesLoading}>
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            {categories.map(category => (
                                <SelectItem key={category.id} value={category.id}>
                                {category.name}
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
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
            </div>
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

            <div className="space-y-2 pt-4">
                <h3 className="text-sm font-medium">Image</h3>
                 <FormField
                    control={form.control}
                    name="image_url"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Image URL</FormLabel>
                        <FormControl>
                            <Input placeholder="https://example.com/image.jpg" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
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
