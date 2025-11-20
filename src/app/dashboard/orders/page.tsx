import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// Mock data for orders
const orders = [
  { id: 'ORD001', customer: 'Liam Johnson', date: '2023-11-23', status: 'Delivered', total: '$250.00' },
  { id: 'ORD002', customer: 'Olivia Smith', date: '2023-11-24', status: 'Shipped', total: '$150.00' },
  { id: 'ORD003', customer: 'Noah Williams', date: '2023-11-25', status: 'Processing', total: '$350.00' },
  { id: 'ORD004', customer: 'Emma Brown', date: '2023-11-26', status: 'Delivered', total: '$450.00' },
  { id: 'ORD005', customer: 'James Jones', date: '2023-11-27', status: 'Pending', total: '$550.00' },
];

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
    Delivered: 'default',
    Shipped: 'secondary',
    Processing: 'outline',
    Pending: 'destructive'
}


export default function DashboardOrdersPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">Orders</h1>
      
      <div className="border rounded-lg">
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
                <TableCell className="font-medium">{order.id}</TableCell>
                <TableCell>{order.customer}</TableCell>
                <TableCell>{order.date}</TableCell>
                <TableCell>
                    <Badge variant={statusVariant[order.status] || 'default'} className={order.status === 'Delivered' ? 'bg-green-600 text-white' : ''}>
                        {order.status}
                    </Badge>
                </TableCell>
                <TableCell>{order.total}</TableCell>
                <TableCell>
                   <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem>View Details</DropdownMenuItem>
                      <DropdownMenuItem>Update Status</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
