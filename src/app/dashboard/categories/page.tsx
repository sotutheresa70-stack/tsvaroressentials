'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { MoreHorizontal, PlusCircle, Loader2, Sparkles } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useState } from 'react';
import { CategoryForm } from './category-form';
import type { Category } from '@/lib/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { DEFAULT_CATEGORIES } from './default-categories';


export default function DashboardCategoriesPage() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const categoriesCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'categories');
  }, [firestore]);
  const { data: categories, isLoading } = useCollection<Category>(categoriesCollectionRef);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  const handleAdd = () => {
    setSelectedCategory(null);
    setIsFormOpen(true);
  }

  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setIsFormOpen(true);
  }

  const handleDelete = async (categoryId: string) => {
    if (!firestore) return;
    const categoryRef = doc(firestore, 'categories', categoryId);
    await deleteDoc(categoryRef);
  }

  const handleCreateDefaults = async () => {
    if (!firestore) return;
    const batch = writeBatch(firestore);
    DEFAULT_CATEGORIES.forEach(category => {
        const categoryRef = doc(firestore, 'categories', category.id);
        batch.set(categoryRef, category);
    });
    try {
        await batch.commit();
        toast({
            title: 'Default Categories Created',
            description: 'Your default categories have been added successfully.',
        });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not create default categories.',
        });
    }
  }

  return (
    <div>
      <CategoryForm 
        isOpen={isFormOpen} 
        onOpenChange={setIsFormOpen}
        category={selectedCategory}
      />
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Categories</h1>
        <div className="flex gap-2">
           <Button onClick={handleAdd}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Category
          </Button>
          {categories.length === 0 && !isLoading && (
            <Button onClick={handleCreateDefaults} variant="outline">
              <Sparkles className="mr-2 h-4 w-4" /> Create Defaults
            </Button>
          )}
        </div>
      </div>
      
      <div className="border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell className="text-muted-foreground">{category.description}</TableCell>
                  <TableCell>
                    <AlertDialog>
                      <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button aria-haspopup="true" size="icon" variant="ghost">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onSelect={() => handleEdit(category)}>Edit</DropdownMenuItem>
                         <AlertDialogTrigger asChild>
                           <DropdownMenuItem onSelect={e => e.preventDefault()} className="text-destructive">Delete</DropdownMenuItem>
                        </AlertDialogTrigger>
                      </DropdownMenuContent>
                    </DropdownMenu>
                     <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the category.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(category.id)} className="bg-destructive hover:bg-destructive/90">
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      {categories.length === 0 && !isLoading && (
        <div className="text-center p-8 text-muted-foreground bg-muted/50 border rounded-lg mt-4">
            <p>No categories found. Get started by adding a new category or creating some defaults.</p>
        </div>
      )}
    </div>
  );
}
