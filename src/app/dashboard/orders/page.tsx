'use client';

import { useFirestore, useCollection } from '@/firebase';
import {
  collectionGroup,
  query,
  orderBy,
  collection,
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
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import type { Order, UserProfile } from '@/lib/types';

const statusVariant: {
  [key: string]: 'default' | 'secondary' | 'destructive' | 'outline';
} = {
  delivered: 'default',
  shipped: 'secondary',
  processing: 'outline',
  pending: 'destructive',
};

export default function DashboardOrdersPage() {
  const firestore = useFirestore();

  // Query for all orders across all users
  const ordersQuery = query(
    collectionGroup(firestore, 'orders'),
    orderBy('createdAt', 'desc')
  );
  const { data: orders, isLoading: ordersLoading } =
    useCollection<Order>(ordersQuery);

  // Query for all user profiles to map user ID to email
  const usersCollectionRef = collection(firestore, 'users');
  const { data: users, isLoading: usersLoading } =
    useCollection<UserProfile>(usersCollectionRef);

  const isLoading = ordersLoading || usersLoading;

  // Create a map of userId to user email for quick lookup
  const userMap = useMemo(() => {
    return users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {} as { [key: string]: UserProfile });
  }, [users]);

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
                   <TableCell>{userMap[order.userId]?.email || order.userId}</TableCell>
                  <TableCell>
                    {order.createdAt
                      ? new Date(
                          (order.createdAt as any).seconds * 1000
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
                  <TableCell>${order.totalPrice.toFixed(2)}</TableCell>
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
                        <DropdownMenuItem disabled>Update Status</DropdownMenuItem>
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
