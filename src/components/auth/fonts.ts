import { Cormorant_Garamond } from 'next/font/google';

/** Editorial serif used for display headings on the auth screens. */
export const displaySerif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
});
