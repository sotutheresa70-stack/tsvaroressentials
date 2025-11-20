'use client';

import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { DashboardNav } from './components/dashboard-nav';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  // useMemoFirebase is crucial here to prevent re-creating the doc ref on every render
  const adminRoleRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'roles_admin', user.uid);
  }, [user, firestore]);
  
  const { data: adminRole, isLoading: isAdminRoleLoading } = useDoc(adminRoleRef);
  
  const isLoading = isUserLoading || isAdminRoleLoading;
  
  useEffect(() => {
    // Wait until all loading is complete before making a routing decision.
    if (!isLoading) {
      // If, after loading, there is no authenticated user or the user does not have an admin role document, redirect to login.
      if (!user || !adminRole) {
        router.push('/login');
      }
    }
    // This effect should only re-run when the loading state or user/role data changes.
  }, [isLoading, user, adminRole, router]);

  // While loading, show a full-screen spinner to prevent showing content prematurely.
  if (isLoading) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }

  // If loading is complete and the user is an admin, render the dashboard.
  // Otherwise, the useEffect hook will handle the redirect and this component will render null briefly.
  if (user && adminRole) {
    return (
        <SidebarProvider>
            <Sidebar>
                <DashboardNav />
            </Sidebar>
            <SidebarInset>
                <div className="p-4 md:p-8">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
  }

  // Render nothing while the redirect is in-flight.
  return null;
}
