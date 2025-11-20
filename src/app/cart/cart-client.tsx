'use client';

import { useCart } from '@/context/cart-context';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Minus, Plus, Trash2, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { placeOrder } from '@/app/actions';
import { useTransition, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { CartItem } from '@/lib/types';
import { useUser } from '@/firebase';

export function CartClient() {
  const { cart, updateQuantity, removeFromCart, isLoading } = useCart();
  const { user } = useUser();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  
  const [shippingAddress, setShippingAddress] = useState({
    address: '',
    city: '',
    state: '',
    zip: '',
  });

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setShippingAddress(prev => ({...prev, [id]: value}));
  }

  const subtotal = cart.reduce((sum, item) => {
     const price = item.product.on_sale && item.product.sale_price ? item.product.sale_price : item.product.price;
    return sum + price * item.quantity;
  }, 0);
  const shipping = 5.0; // Example flat rate
  const total = subtotal + shipping;

  const handlePlaceOrder = () => {
    if (!user || !user.email) {
        toast({
            variant: "destructive",
            title: "Not Logged In",
            description: "You must be logged in to place an order.",
        });
        return;
    }
     if (!shippingAddress.address || !shippingAddress.city || !shippingAddress.state || !shippingAddress.zip) {
      toast({
        variant: "destructive",
        title: "Missing Address",
        description: "Please fill out all shipping address fields.",
      });
      return;
    }

    startTransition(async () => {
      try {
        await placeOrder(cart, total, user.uid, user.email!, shippingAddress);
        // Redirect happens in the server action, cart clearing is also done there.
      } catch (error) {
        console.error("Failed to place order:", error);
        toast({
            variant: "destructive",
            title: "Order Failed",
            description: "There was a problem placing your order. Please try again.",
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center py-16">
        <ShoppingCart className="h-24 w-24 text-muted-foreground animate-pulse mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Loading your cart...</h2>
      </div>
    );
  }

  if (cart.length === 0 && !isPending) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <ShoppingCart className="h-24 w-24 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Your cart is empty</h2>
            <p className="text-muted-foreground mb-6">
              Looks like you haven't added anything to your cart yet.
            </p>
            <Button asChild>
                <Link href="/products">Start Shopping</Link>
            </Button>
        </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col">
              {cart.map((item: CartItem, index: number) => (
                <>
                  <div key={item.id} className="flex gap-4 py-4">
                    <div className="relative h-24 w-24 rounded-md overflow-hidden">
                      {item.product.images && item.product.images[0] ? (
                        <Image
                          src={item.product.images[0]?.url || ''}
                          alt={item.product.images[0]?.alt || item.product.name}
                          fill
                          className="object-cover"
                          data-ai-hint={item.product.images[0]?.hint}
                        />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <span className="text-xs text-muted-foreground">No Image</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-grow flex flex-col sm:flex-row justify-between gap-4">
                      <div className="flex-grow">
                        <Link href={`/products/${item.product.id}`} className="font-medium hover:underline">
                          {item.product.name}
                        </Link>
                         <p className="text-sm text-muted-foreground">
                          $
                          {(item.product.on_sale && item.product.sale_price
                            ? item.product.sale_price
                            : item.product.price
                          ).toFixed(2)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center font-semibold text-right sm:min-w-[80px] justify-end">
                        $
                        {((item.product.on_sale && item.product.sale_price ? item.product.sale_price : item.product.price) * item.quantity).toFixed(2)}
                      </div>
                       <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground self-center sm:self-auto"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                  {index < cart.length - 1 && <Separator />}
                </>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Checkout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="address">Shipping Address</Label>
                <Input id="address" placeholder="123 Main St" value={shippingAddress.address} onChange={handleAddressChange} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" placeholder="Anytown" value={shippingAddress.city} onChange={handleAddressChange} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" placeholder="ST" value={shippingAddress.state} onChange={handleAddressChange} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="zip">ZIP Code</Label>
                    <Input id="zip" placeholder="12345" value={shippingAddress.zip} onChange={handleAddressChange} />
                </div>
            </div>
            <Separator />
            <div className="space-y-2">
                <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>${shipping.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" onClick={handlePlaceOrder} disabled={isPending || !user}>
              {isPending ? 'Placing Order...' : 'Place Order'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
