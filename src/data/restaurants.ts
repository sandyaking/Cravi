import type { Restaurant } from './types';

/**
 * Sample restaurants for development and demos.
 * Real menus will come from the database once Supabase is connected.
 */
export const RESTAURANTS: Restaurant[] = [
  {
    slug: 'juniper-ash',
    name: 'Juniper & Ash',
    tagline: 'Modern global · Small plates & mains',
    kind: 'casual',
    sections: ['Small plates', 'Mains', 'Dessert'],
    dishes: [
      { id: 'broc', section: 'Small plates', name: 'Charred Broccolini', price: 14, description: 'Lemon, chili crisp, toasted garlic', cuisine: 'American', flavors: ['smoky', 'fresh'], spice: 1, vegan: true, vegetarian: true, light: true, shareable: true, tint: '#DDE8D5' },
      { id: 'dump', section: 'Small plates', name: 'Spicy Pork Dumplings', price: 13, description: 'Chili oil, black vinegar, scallion', cuisine: 'Chinese', flavors: ['savory', 'tangy', 'spicy'], spice: 2, gluten: true, ingredients: ['pork'], popular: true, shareable: true, tint: '#F2DCCB' },
      { id: 'burr', section: 'Small plates', name: 'Burrata & Stone Fruit', price: 16, description: 'Peach, basil, aged balsamic', cuisine: 'Italian', flavors: ['fresh', 'sweet'], spice: 0, vegetarian: true, dairy: true, light: true, shareable: true, tint: '#F4E6CF' },
      { id: 'taco', section: 'Small plates', name: 'Shrimp Tacos', price: 19, description: 'Lime crema, pickled onion, cilantro', cuisine: 'Mexican', flavors: ['tangy', 'fresh'], spice: 1, shellfish: true, dairy: true, ingredients: ['cilantro', 'seafood'], light: true, shareable: true, tint: '#F6E0D2' },
      { id: 'cod', section: 'Mains', name: 'Miso Black Cod', price: 34, description: 'Sweet miso glaze, bok choy, rice', cuisine: 'Japanese', flavors: ['savory', 'rich', 'sweet'], spice: 0, fish: true, ingredients: ['seafood'], bold: true, tint: '#E8E1D3' },
      { id: 'chick', section: 'Mains', name: 'Gochujang Fried Chicken', price: 24, description: 'Sticky chili glaze, sesame, pickles', cuisine: 'Korean', flavors: ['savory', 'spicy', 'sweet'], spice: 3, gluten: true, popular: true, bold: true, shareable: true, tint: '#F1D3C4' },
      { id: 'riso', section: 'Mains', name: 'Wild Mushroom Risotto', price: 26, description: 'Parmesan, thyme, brown butter', cuisine: 'Italian', flavors: ['rich', 'savory'], spice: 0, vegetarian: true, dairy: true, ingredients: ['mushrooms'], tint: '#E6DDCF' },
      { id: 'curry', section: 'Mains', name: 'Green Curry with Tofu', price: 22, description: 'Coconut, Thai basil, jasmine rice', cuisine: 'Thai', flavors: ['tangy', 'rich', 'fresh', 'spicy'], spice: 2, vegan: true, vegetarian: true, tint: '#DCE6D2' },
      { id: 'steak', section: 'Mains', name: 'Grilled Ribeye', price: 48, description: 'Chimichurri, crispy potatoes', cuisine: 'American', flavors: ['smoky', 'savory', 'rich'], spice: 0, ingredients: ['cilantro'], popular: true, tint: '#E9D6CD' },
      { id: 'tart', section: 'Dessert', name: 'Dark Chocolate Tart', price: 12, description: 'Hazelnut praline, sea salt', cuisine: 'French', flavors: ['sweet', 'rich'], spice: 0, vegetarian: true, dairy: true, gluten: true, nuts: true, popular: true, shareable: true, tint: '#E3D7CE' },
      { id: 'sorb', section: 'Dessert', name: 'Yuzu Sorbet', price: 9, description: 'Candied ginger, mint', cuisine: 'Japanese', flavors: ['sweet', 'tangy', 'fresh'], spice: 0, vegan: true, vegetarian: true, light: true, bold: true, shareable: true, tint: '#F3EBC8' },
    ],
  },
  {
    slug: 'early-bird',
    name: 'Early Bird Coffee',
    tagline: 'Coffee bar · Pastries',
    kind: 'coffee',
    sections: ['Drinks', 'Bakery'],
    dishes: [
      { id: 'oatlatte', section: 'Drinks', name: 'Oat Milk Latte', price: 6, description: 'Double shot, oat milk, hot or iced', cuisine: 'Cafe', flavors: ['rich'], spice: 0, vegan: true, vegetarian: true, popular: true, tint: '#EADFCF' },
      { id: 'cortado', section: 'Drinks', name: 'Cortado', price: 5, description: 'Equal parts espresso and steamed milk', cuisine: 'Cafe', flavors: ['rich'], spice: 0, vegetarian: true, dairy: true, tint: '#E2D3C0' },
      { id: 'chai', section: 'Drinks', name: 'Spiced Chai', price: 5.5, description: 'House chai concentrate, cinnamon, ginger', cuisine: 'Cafe', flavors: ['sweet', 'spicy'], spice: 1, vegetarian: true, dairy: true, tint: '#EFD9C2' },
      { id: 'matcha', section: 'Drinks', name: 'Iced Yuzu Matcha', price: 6.5, description: 'Ceremonial matcha, yuzu, sparkling water', cuisine: 'Japanese', flavors: ['fresh', 'tangy'], spice: 0, vegan: true, vegetarian: true, light: true, bold: true, tint: '#DCE8CF' },
      { id: 'croissant', section: 'Bakery', name: 'Butter Croissant', price: 4.5, description: 'Laminated daily', cuisine: 'French', flavors: ['rich'], spice: 0, vegetarian: true, dairy: true, gluten: true, popular: true, tint: '#F2E3C8' },
      { id: 'banana', section: 'Bakery', name: 'Banana Walnut Loaf', price: 4, description: 'Brown sugar, toasted walnuts', cuisine: 'American', flavors: ['sweet'], spice: 0, vegetarian: true, gluten: true, nuts: true, tint: '#EAD9C4' },
      { id: 'toast', section: 'Bakery', name: 'Avocado Toast', price: 11, description: 'Sourdough, chili flakes, lemon, herbs', cuisine: 'American', flavors: ['fresh', 'savory'], spice: 1, vegan: true, vegetarian: true, gluten: true, ingredients: ['cilantro'], tint: '#DDE6D0' },
    ],
  },
];

export function getRestaurant(slug: string | undefined): Restaurant | undefined {
  return RESTAURANTS.find((r) => r.slug === slug);
}
