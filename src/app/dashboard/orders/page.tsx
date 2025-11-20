'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  collectionGroup,
  query,
  orderBy,
  collection,
  doc,
  updateDoc,
} from 'firebase/firestore';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import type { Order, UserProfile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const statusVariant: {
  [key: string]: 'default' | 'secondary' | 'destructive' | 'outline';
} = {
  delivered: 'default',
  shipped: 'secondary',
  processing: 'outline',
  pending: 'destructive',
};

const orderStatuses: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered'];

export default function DashboardOrdersPage() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const ordersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
        collectionGroup(firestore, 'orders'),
        orderBy('created_at', 'desc')
    );
  }, [firestore]);

  const { data: orders, isLoading: ordersLoading } =
    useCollection<Order>(ordersQuery);

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading: usersLoading } =
    useCollection<UserProfile>(usersCollectionRef);

  const isLoading = ordersLoading || usersLoading;

  const userMap = useMemo(() => {
    if (!users) return {};
    return users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {} as { [key: string]: UserProfile });
  }, [users]);
  
  const handleStatusUpdate = async (order: Order, newStatus: Order['status']) => {
    const orderRef = doc(firestore, `users/${order.user_id}/orders`, order.id);
    try {
      await updateDoc(orderRef, { status: newStatus });
      toast({
        title: 'Order Status Updated',
        description: `Order ${order.id} is now ${newStatus}.`,
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: 'Could not update the order status.',
      });
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">Orders</h1>

      <div className="border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-medium">{order.id}</TableCell>
                   <TableCell>{userMap[order.user_id]?.email || order.user_id}</TableCell>
                  <TableCell>
                    {order.created_at
                      ? new Date(
                          (order.created_at as any).seconds * 1000
                        ).toLocaleDateString()
                      : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={statusVariant[order.status] || 'default'}
                      className={
                        order.status === 'delivered' ? 'bg-green-600 text-white' : ''
                      }
                    >
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell>${order.total_price.toFixed(2)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          aria-haspopup="true"
                          size="icon"
                          variant="ghost"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem disabled>View Details</DropdownMenuItem>
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>Update Status</DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                             <DropdownMenuSubContent>
                                {orderStatuses.map(status => (
                                  <DropdownMenuItem key={status} onSelect={() => handleStatusUpdate(order, status)} disabled={order.status === status}>
                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                  </DropdownMenuItem>
                                ))}
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
       {orders.length === 0 && !isLoading && (
        <div className="text-center p-8 text-muted-foreground">
            No orders found.
        </div>
      )}
    </div>
  );
}
