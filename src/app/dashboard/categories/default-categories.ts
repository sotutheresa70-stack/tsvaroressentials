import type { Category } from '@/lib/types';

export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
    {
        id: 'wellness',
        name: 'Wellness',
        description: 'Products for your health and well-being.'
    },
    {
        id: 'home-goods',
        name: 'Home Goods',
        description: 'Items to make your house a home.'
    },
    {
        id: 'skincare',
        name: 'Skincare',
        description: 'Nourish your skin with natural ingredients.'
    },
    {
        id: 'eco-friendly',
        name: 'Eco-Friendly',
        description: 'Sustainable products for a greener lifestyle.'
    }
];
