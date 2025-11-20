'use client';

import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { DashboardNav } from './components/dashboard-nav';
import { useUser, useFirestore } from '@/firebase';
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

  const adminRoleRef = user ? doc(firestore, 'roles_admin', user.uid) : null;
  const { data: adminRole, isLoading: isAdminRoleLoading } = useDoc(adminRoleRef);
  
  const isLoading = isUserLoading || isAdminRoleLoading;
  const isAuth = !isLoading && user && adminRole;

  useEffect(() => {
    if (!isLoading && !isAuth) {
        router.push('/login');
    }
  }, [isLoading, isAuth, router]);

  if (isLoading) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }

  if (isAuth) {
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

  return null;
}
