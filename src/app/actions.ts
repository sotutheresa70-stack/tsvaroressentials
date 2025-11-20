'use server';

import { redirect } from 'next/navigation';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getSdks } from '@/firebase'; // Using admin-like SDK access on the server
import { initializeApp, getApps } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';
import type { CartItem } from '@/lib/types';


interface CartItemData {
  id: string;
  name: string;
  quantity: number;
  price: number;
  product_id: string;
}

export async function placeOrder(cartItems: CartItem[], total: number, userId: string, userEmail: string, shippingAddress: any) {
  if (!userId) {
    throw new Error('User is not authenticated.');
  }

  // HACK: Server Actions are executed in a separate context.
  // We need to initialize the app here to get the Firestore instance.
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  const { firestore } = getSdks(app);

  const orderRef = doc(collection(firestore, `users/${userId}/orders`));

  const batch = writeBatch(firestore);

  // 1. Create the order document
  batch.set(orderRef, {
    user_id: userId,
    user_email: userEmail,
    total_price: total,
    status: 'pending',
    shipping_address: `${shippingAddress.address}, ${shippingAddress.city}, ${shippingAddress.state} ${shippingAddress.zip}`,
    created_at: serverTimestamp(),
    id: orderRef.id
  });

  // 2. Create order items from cart items
  cartItems.forEach(item => {
    const orderItemRef = doc(collection(firestore, `users/${userId}/orders/${orderRef.id}/items`));
    batch.set(orderItemRef, {
      id: orderItemRef.id,
      order_id: orderRef.id,
      product_id: item.product.id,
      quantity: item.quantity,
      price_at_purchase: item.product.on_sale && item.product.sale_price ? item.product.sale_price : item.product.price,
      product_name: item.product.name // Denormalize for easier display
    });
  });

  // 3. Clear the cart
  const cartItemRefs = cartItems.map(item => doc(firestore, `users/${userId}/cart`, item.product.id));
  cartItemRefs.forEach(ref => batch.delete(ref));
  
  // 4. Commit the batch
  await batch.commit();

  console.log(`Order ${orderRef.id} placed successfully for user ${userId}.`);
  
  redirect('/order/success');
}
