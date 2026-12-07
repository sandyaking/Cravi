import type { Profile } from './types';

export type SurveyStep = {
  key: keyof Profile;
  multi: boolean;
  title: string;
  sub: string;
  options: string[];
};

export const SURVEY: SurveyStep[] = [
  { key: 'diet', multi: true, title: 'Any allergies or dietary needs?', sub: 'Pick all that apply, or skip if none.', options: ['Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'Nut allergy', 'Shellfish allergy'] },
  { key: 'dislikes', multi: true, title: "Anything you just don't like?", sub: "We'll keep these off your picks.", options: ['Mushrooms', 'Cilantro', 'Seafood', 'Pork'] },
  { key: 'spice', multi: false, title: 'How do you feel about spice?', sub: 'Pick the heat level you enjoy.', options: ['No spice', 'A little', 'Medium', 'Bring the heat'] },
  { key: 'cuisines', multi: true, title: 'Cuisines you love', sub: 'Pick as many as you like.', options: ['American', 'Italian', 'Japanese', 'Korean', 'Thai', 'Mexican', 'Chinese', 'French'] },
  { key: 'flavors', multi: true, title: 'Flavors you crave', sub: 'Pick as many as you like.', options: ['Savory', 'Sweet', 'Tangy', 'Rich', 'Fresh', 'Smoky', 'Spicy'] },
  { key: 'adventure', multi: false, title: 'How adventurous are you?', sub: 'This tunes how bold your picks are.', options: ['I stick to my usual', 'Open to new things', 'Surprise me'] },
];

export const EMPTY_PROFILE: Profile = { diet: [], dislikes: [], spice: null, cuisines: [], flavors: [], adventure: null };

const SPICE_LABEL = ['No spice', 'Likes a little spice', 'Medium spice', 'Spice lover'];
const ADVENTURE_LABEL = ['Comfort-food fan', 'Open to new things', 'Adventurous eater'];

/** Short, human labels that summarise a profile ("Vegetarian", "Spice lover", ...). */
export function profileTags(p: Profile): string[] {
  const tags = [...p.diet];
  if (p.dislikes.length) tags.push('No ' + p.dislikes.join(', ').toLowerCase());
  tags.push(SPICE_LABEL[p.spice ?? 1]);
  p.cuisines.slice(0, 3).forEach((c) => tags.push('Loves ' + c));
  p.flavors.slice(0, 2).forEach((f) => tags.push(f + ' flavors'));
  tags.push(ADVENTURE_LABEL[p.adventure ?? 1]);
  return tags;
}
