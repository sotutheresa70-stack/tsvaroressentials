'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Package, ShoppingCart, Users, Loader2 } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, collectionGroup, query } from 'firebase/firestore';
import type { Order, Product, UserProfile } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const firestore = useFirestore();

  const ordersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collectionGroup(firestore, 'orders'));
  }, [firestore]);
  const { data: orders, isLoading: ordersLoading } = useCollection<Order>(ordersQuery);

  const productsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'products');
  }, [firestore]);
  const { data: products, isLoading: productsLoading } = useCollection<Product>(productsQuery);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(usersQuery);

  const isLoading = ordersLoading || productsLoading || usersLoading;

  const totalRevenue = orders.reduce((sum, order) => sum + order.total_price, 0);
  const totalOrders = orders.length;
  const totalProducts = products.length;
  const totalUsers = users.length;

  const DashboardCard = ({ title, icon: Icon, value, loading, format = (v) => v, subtext }: { title: string, icon: React.ElementType, value: number, loading: boolean, format?: (v: number) => string | number, subtext?: string }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <>
            <Skeleton className="h-8 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </>
        ) : (
          <>
            <div className="text-2xl font-bold">{format(value)}</div>
            {subtext && <p className="text-xs text-muted-foreground">{subtext}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardCard 
          title="Total Revenue"
          icon={DollarSign}
          value={totalRevenue}
          loading={isLoading}
          format={(v) => `$${v.toFixed(2)}`}
          subtext="Sum of all completed orders"
        />
        <DashboardCard 
          title="Orders"
          icon={ShoppingCart}
          value={totalOrders}
          loading={isLoading}
          subtext="Total orders placed"
        />
        <DashboardCard 
          title="Products"
          icon={Package}
          value={totalProducts}
          loading={isLoading}
          subtext="Total products in store"
        />
        <DashboardCard 
          title="Users"
          icon={Users}
          value={totalUsers}
          loading={isLoading}
          subtext="Total registered users"
        />
      </div>
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : orders.length > 0 ? (
                 <ul className="space-y-2">
                    {orders.slice(0, 5).map(order => (
                        <li key={order.id} className="text-sm text-muted-foreground">
                           New order <span className="font-mono text-xs text-foreground">{order.id}</span> placed for <span className="font-semibold text-foreground">${order.total_price.toFixed(2)}</span>.
                        </li>
                    ))}
                 </ul>
            ) : (
                <p className="text-muted-foreground">No recent activity to show.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
