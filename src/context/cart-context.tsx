
'use client';

import { createContext, useContext, useState, ReactNode, useMemo, useEffect, useCallback } from 'react';
import type { CartItem, Product } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, runTransaction, onSnapshot, query, Unsubscribe } from 'firebase/firestore';
import { deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';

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

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    // If there's no user, clear the cart, stop loading, and do nothing else.
    if (!user || !firestore) {
      setCart([]);
      setCartLoading(false);
      return;
    }

    setCartLoading(true);

    // Create a query for the products. This is needed to get full product details for cart items.
    const productsRef = collection(firestore, 'products');

    // Subscribe to products
    const productsUnsubscribe = onSnapshot(productsRef, (productsSnapshot) => {
      const productsData = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];
      
      // Now that we have the latest products, subscribe to the user's cart
      const cartItemsRef = collection(firestore, 'users', user.uid, 'cart');
      const cartItemsUnsubscribe = onSnapshot(cartItemsRef, (cartSnapshot) => {
        // Map cart items to their full product data
        const hydratedCart = cartSnapshot.docs.map(itemDoc => {
          const itemData = itemDoc.data();
          const product = productsData.find(p => p.id === itemData.product_id);
          // Only include the item if the product still exists
          return product ? {
            id: itemDoc.id,
            product: product,
            quantity: itemData.quantity
          } : null;
        }).filter((item): item is CartItem => item !== null); // Filter out any nulls
        
        setCart(hydratedCart);
        setCartLoading(false);
      }, (error) => {
        console.error("Error fetching cart items:", error);
        setCartLoading(false);
      });

      // Return the cleanup function for the cart listener
      return () => cartItemsUnsubscribe();
    }, (error) => {
      console.error("Error fetching products for cart:", error);
      setCartLoading(false);
    });

    // Return the cleanup function for the products listener
    return () => productsUnsubscribe();

  }, [user, firestore]);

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
