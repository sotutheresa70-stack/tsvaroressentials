'use client';

import { createContext, useContext, useState, ReactNode, useMemo, useEffect, useCallback } from 'react';
import type { CartItem, Product } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, getDoc, writeBatch, runTransaction, DocumentReference, serverTimestamp } from 'firebase/firestore';
import { addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { getProducts } from '@/lib/api';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: (userId: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  isLoading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [localCart, setLocalCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const cartCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, 'users', user.uid, 'cart');
  }, [user, firestore]);

  const { data: firestoreCart, isLoading: isFirestoreCartLoading } = useCollection<{productId: string, quantity: number}>(cartCollectionRef);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [isProductLoading, setIsProductLoading] = useState(false);

  const cart = useMemo(() => {
    if (!firestoreCart || !products.length) return [];
    
    return firestoreCart.map(item => {
      const product = products.find(p => p.id === item.productId);
      return {
        id: item.id,
        product: product!,
        quantity: item.quantity
      }
    }).filter(item => item.product); // Filter out items where product is not found

  }, [firestoreCart, products]);
  
  useEffect(() => {
    async function fetchProducts() {
      setIsProductLoading(true);
      const allProducts = await getProducts();
      setProducts(allProducts);
      setIsProductLoading(false);
    }
    fetchProducts();
  }, []);

  const isLoading = isUserLoading || isFirestoreCartLoading || isProductLoading;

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
          transaction.set(cartItemRef, { productId: product.id, quantity });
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

  const clearCart = useCallback(async (userId: string) => {
    if (!firestore || !firestoreCart) return;
    
    const batch = writeBatch(firestore);
    firestoreCart.forEach((item) => {
        const docRef = doc(firestore, 'users', userId, 'cart', item.id);
        batch.delete(docRef);
    });
    await batch.commit();

  }, [firestore, firestoreCart]);

  const contextValue = useMemo(() => ({
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    isLoading
  }), [cart, addToCart, removeFromCart, updateQuantity, clearCart, isCartOpen, isLoading]);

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
