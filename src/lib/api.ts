import { products, categories } from './mock-data';
import type { Product, Category } from './types';

const SIMULATED_DELAY = 500;

export async function getProducts(options: {
  limit?: number;
  category?: string;
  onSale?: boolean;
  query?: string;
} = {}): Promise<Product[]> {
  await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY));

  let filteredProducts = [...products];

  if (options.category) {
    filteredProducts = filteredProducts.filter(p => p.category_id === options.category);
  }

  if (options.onSale) {
    filteredProducts = filteredProducts.filter(p => p.on_sale);
  }

  if (options.query) {
    const lowercasedQuery = options.query.toLowerCase();
    filteredProducts = filteredProducts.filter(p =>
      p.name.toLowerCase().includes(lowercasedQuery) ||
      p.description.toLowerCase().includes(lowercasedQuery)
    );
  }
  
  if (options.limit) {
    return filteredProducts.slice(0, options.limit);
  }

  return filteredProducts;
}

export async function getProductById(id: string): Promise<Product | null> {
  await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY));
  const product = products.find(p => p.id === id) || null;
  return product;
}

export async function getCategories(): Promise<Category[]> {
  await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY));
  return [...categories];
}

export async function getCategoryById(id: string): Promise<Category | null> {
  await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY));
  const category = categories.find(c => c.id === id) || null;
  return category;
}
