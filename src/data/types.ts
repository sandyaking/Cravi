export type Flavor = 'savory' | 'sweet' | 'tangy' | 'rich' | 'fresh' | 'smoky' | 'spicy';

/** Structured facts about a dish. Allergen flags drive hard filtering, so they must be reviewed by a person. */
export type Dish = {
  id: string;
  section: string;
  name: string;
  price: number;
  description: string;
  cuisine: string;
  flavors: Flavor[];
  /** 0 = none, 3 = very hot */
  spice: 0 | 1 | 2 | 3;
  vegan?: boolean;
  vegetarian?: boolean;
  gluten?: boolean;
  dairy?: boolean;
  nuts?: boolean;
  shellfish?: boolean;
  fish?: boolean;
  /** Lower-case ingredients people commonly dislike (mushrooms, cilantro, pork, seafood). */
  ingredients?: string[];
  light?: boolean;
  bold?: boolean;
  popular?: boolean;
  shareable?: boolean;
  /** Placeholder colour until real photos exist. */
  tint: string;
};

export type Restaurant = {
  slug: string;
  name: string;
  tagline: string;
  kind: 'coffee' | 'casual' | 'fine';
  sections: string[];
  dishes: Dish[];
};

export type Profile = {
  diet: string[];
  dislikes: string[];
  spice: number | null;
  cuisines: string[];
  flavors: string[];
  adventure: number | null;
};

export type LoggedItem = {
  dishId: string;
  name: string;
  cuisine: string;
  flavors: Flavor[];
  price: number;
  /** Was this dish in the diner's top picks when they ordered it? */
  recommended: boolean;
  rank: number | null;
  stars: number | null;
  tags: string[];
};

export type Visit = {
  id: string;
  restaurantSlug: string;
  restaurantName: string;
  date: string;
  items: LoggedItem[];
  /** True once this meal is saved to the member's account. */
  synced?: boolean;
};
