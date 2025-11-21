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
    // This effect manages all data subscriptions for the cart.
    // It will only run when the user or firestore instance changes.

    // If there is no authenticated user or no Firestore instance, we should not attempt to fetch any data.
    // We clear the cart, stop loading, and exit.
    if (!user || !firestore) {
      setCart([]);
      setCartLoading(false);
      return;
    }

    // Start loading whenever we re-evaluate subscriptions.
    setCartLoading(true);

    // This query fetches all products. It's needed to hydrate the cart items with full product details.
    const productsQuery = query(collection(firestore, 'products'));

    // The first listener is on the products collection.
    const productsUnsubscribe = onSnapshot(productsQuery, (productsSnapshot) => {
      const productsData = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Product[];
      
      // Now that we have the latest product data, we can set up the listener for the user's cart.
      const cartItemsQuery = query(collection(firestore, 'users', user.uid, 'cart'));
      
      // This is the listener for the user's specific cart items.
      const cartItemsUnsubscribe = onSnapshot(cartItemsQuery, (cartSnapshot) => {
        const hydratedCart = cartSnapshot.docs.map(itemDoc => {
          const itemData = itemDoc.data();
          const product = productsData.find(p => p.id === itemData.product_id);
          // Only include items in the cart if the corresponding product still exists.
          return product ? {
            id: itemDoc.id,
            product: product,
            quantity: itemData.quantity
          } : null;
        }).filter((item): item is CartItem => item !== null); // Filter out any nulls
        
        setCart(hydratedCart);
        setCartLoading(false); // Cart is now loaded and hydrated
      }, (error) => {
        console.error("Error fetching cart items:", error);
        setCartLoading(false);
      });

      // When the parent listener (products) is cleaned up, we must also clean up the nested cart listener.
      return () => cartItemsUnsubscribe();

    }, (error) => {
      console.error("Error fetching products for cart:", error);
      setCartLoading(false);
    });

    // The main cleanup function for the useEffect hook. This is critical.
    // It runs when the component unmounts or when `user` or `firestore` change.
    // This ensures that when a user logs out, the product listener is immediately detached.
    return () => {
      productsUnsubscribe();
    };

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
