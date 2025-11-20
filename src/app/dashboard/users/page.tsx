'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export default function DashboardUsersPage() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);
  const { data: users, isLoading: usersLoading } = useCollection(usersCollectionRef);

  const adminRolesCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'roles_admin');
  }, [firestore]);
  const { data: adminRoles, isLoading: adminRolesLoading } = useCollection(adminRolesCollectionRef);

  const handleAdminToggle = async (userId: string, isAdmin: boolean) => {
    const adminRoleRef = doc(firestore, 'roles_admin', userId);
    try {
      if (isAdmin) {
        await deleteDoc(adminRoleRef);
        toast({
          title: 'Admin Revoked',
          description: `User ${userId} is no longer an admin.`,
          variant: 'destructive',
        });
      } else {
        await setDoc(adminRoleRef, {
          user_id: userId,
          granted_at: serverTimestamp(),
        });
        toast({
          title: 'Admin Granted',
          description: `User ${userId} is now an admin.`,
        });
      }
    } catch (error) {
      console.error('Failed to toggle admin role:', error);
      toast({
        title: 'Error',
        description: 'Failed to update admin role. See console for details.',
        variant: 'destructive',
      });
    }
  };

  const isLoading = usersLoading || adminRolesLoading;

  const usersWithRoles = users.map(user => {
    const isAdmin = adminRoles.some(role => role.id === user.id);
    return { ...user, isAdmin };
  });

  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">User Management</h1>
      
      <div className="border rounded-lg">
        {isLoading ? (
            <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Admin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersWithRoles.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono text-xs">{user.id}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Switch
                      checked={user.isAdmin}
                      onCheckedChange={() => handleAdminToggle(user.id, user.isAdmin)}
                      aria-label="Toggle admin status"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
       <div className="mt-4 text-sm text-muted-foreground">
        <p><strong>Note:</strong> To initially grant the first admin role, you must do so directly in your Firestore console. Create a document in the `roles_admin` collection where the document ID is the user's UID.</p>
      </div>
    </div>
  );
}
