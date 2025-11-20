
'use client';

import { createContext, useContext, useState, ReactNode, useMemo, useEffect, useCallback } from 'react';
import type { CartItem, Product } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, runTransaction } from 'firebase/firestore';
import { deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useCollection as useFirestoreCollection } from '@/firebase/firestore/use-collection';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  isLoading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function LoggedInCart({ onCartUpdate, onLoadingStateChange }: { onCartUpdate: (cart: CartItem[]) => void, onLoadingStateChange: (loading: boolean) => void }) {
  const { user } = useUser();
  const firestore = useFirestore();

  const cartCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'cart');
  }, [user, firestore]);

  const { data: firestoreCart, isLoading: isFirestoreCartLoading } = useFirestoreCollection<{product_id: string, quantity: number}>(cartCollectionRef);

  const productsCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'products');
  }, [user, firestore]);
  
  const { data: products, isLoading: isProductLoading } = useFirestoreCollection<Product>(productsCollectionRef);

  useEffect(() => {
    const isLoading = isFirestoreCartLoading || isProductLoading;
    onLoadingStateChange(isLoading);
  }, [isFirestoreCartLoading, isProductLoading, onLoadingStateChange]);

  useEffect(() => {
    if (isFirestoreCartLoading || isProductLoading || !firestoreCart || !products) {
      return;
    }
    
    const hydratedCart = firestoreCart.map(item => {
      const product = products.find(p => p.id === item.product_id);
      return {
        id: item.id,
        product: product!,
        quantity: item.quantity
      }
    }).filter(item => item.product); // Filter out items where product is not found

    onCartUpdate(hydratedCart);

  }, [firestoreCart, products, onCartUpdate, isFirestoreCartLoading, isProductLoading]);

  return null; // This component does not render anything itself
}


export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    // If the user logs out, clear the cart immediately.
    if (!user && !isUserLoading) {
      setCart([]);
      setCartLoading(false);
    }
  }, [user, isUserLoading]);

  const addToCart = useCallback(async (product: Product, quantity: number) => {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Please sign in',
        description: 'You need to be logged in to add items to your cart.',
      });
      return;
    }
    
    try {
       await runTransaction(firestore, async (transaction) => {
        const cartItemRef = doc(firestore, 'users', user.uid, 'cart', product.id);
        const cartItemDoc = await transaction.get(cartItemRef);

        if (cartItemDoc.exists()) {
          const newQuantity = cartItemDoc.data().quantity + quantity;
          transaction.update(cartItemRef, { quantity: newQuantity });
        } else {
          transaction.set(cartItemRef, { product_id: product.id, quantity });
        }
      });

      toast({
        title: 'Added to cart',
        description: `${quantity} x ${product.name}`,
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description:
          'There was a problem adding the item to your cart.',
      });
    }
  }, [user, firestore, toast]);

  const removeFromCart = useCallback((cartItemId: string) => {
    if (!user || !firestore) return;
    const docRef = doc(firestore, 'users', user.uid, 'cart', cartItemId);
    deleteDocumentNonBlocking(docRef);
    toast({
      title: 'Removed from cart',
      variant: 'destructive',
    });
  }, [user, firestore, toast]);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (!user || !firestore) return;

    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    const docRef = doc(firestore, 'users', user.uid, 'cart', cartItemId);
    updateDocumentNonBlocking(docRef, { quantity });
  }, [user, firestore, removeFromCart]);

  const clearCart = useCallback(async () => {
    if (!firestore || !user || !cart) return;
    
    const batch = writeBatch(firestore);
    cart.forEach((item) => {
        const docRef = doc(firestore, 'users', user.uid, 'cart', item.id);
        batch.delete(docRef);
    });
    await batch.commit();

  }, [firestore, user, cart]);

  const contextValue = useMemo(() => ({
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    isLoading: isUserLoading || cartLoading,
  }), [cart, addToCart, removeFromCart, updateQuantity, clearCart, isCartOpen, isUserLoading, cartLoading]);

  return (
    <CartContext.Provider value={contextValue}>
      {user && <LoggedInCart onCartUpdate={setCart} onLoadingStateChange={setCartLoading} />}
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
