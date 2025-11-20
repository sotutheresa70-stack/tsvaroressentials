'use server';

import { redirect } from 'next/navigation';
import { getAuth } from 'firebase/auth';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getSdks } from '@/firebase'; // Using admin-like SDK access on the server
import { initializeApp, getApps } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';

interface CartItemData {
  id: string;
  name: string;
  quantity: number;
  price: number;
  productId: string;
}

export async function placeOrder(cartItems: CartItemData[], total: number, userId: string, shippingAddress: any) {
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
    userId: userId,
    totalPrice: total,
    status: 'pending',
    shippingAddress: `${shippingAddress.address}, ${shippingAddress.city}, ${shippingAddress.state} ${shippingAddress.zip}`,
    createdAt: serverTimestamp(),
  });

  // 2. Create order items from cart items
  cartItems.forEach(item => {
    const orderItemRef = doc(collection(firestore, `users/${userId}/orders/${orderRef.id}/items`));
    batch.set(orderItemRef, {
      orderId: orderRef.id,
      productId: item.productId,
      quantity: item.quantity,
      priceAtPurchase: item.price,
      productName: item.name // Denormalize for easier display
    });
  });

  // 3. Clear the cart
  cartItems.forEach(item => {
    const cartItemRef = doc(firestore, `users/${userId}/cart`, item.id);
    batch.delete(cartItemRef);
  });
  
  // 4. Commit the batch
  await batch.commit();

  console.log(`Order ${orderRef.id} placed successfully for user ${userId}.`);
  
  redirect('/order/success');
}
