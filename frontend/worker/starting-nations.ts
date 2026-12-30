import type { Nation } from '../src/app/models/nations';

/** The campaign's nations and houses, used until the GM first saves a list of their own. */
export const STARTING_NATIONS: Nation[] = [
  { name: 'Kingdom of Atalon', houses: ['Stuart', 'Chambers', 'Goldhall', 'Silverwell'] },
  { name: 'Ethos Dynasty', houses: ['Cunningham'] },
  { name: 'Braccan Kingdom', houses: ['Hawkins'] },
];
