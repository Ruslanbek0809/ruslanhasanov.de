/**
 * Site-wide settings. Text lives in src/data/ and src/content/, not here.
 */

export const site = {
  name: 'Ruslan Hasanov',
  url: 'https://ruslanhasanov.de',
  email: 'ruslanbek0809@gmail.com',
  github: 'https://github.com/Ruslanbek0809',
  linkedin: 'https://www.linkedin.com/in/ruslan-hasanoff-34208a218/',
  locality: 'Bremerhaven',
  ogImage: '/og.png',

  /**
   * CV downloads, served from public/cv/. The PDFs there are web copies without street address
   * and date of birth. While a value is null, no button for that language is rendered.
   */
  cv: {
    en: '/cv/ruslan-hasanov-cv-en.pdf',
    de: '/cv/ruslan-hasanov-lebenslauf-de.pdf',
  } as { en: string | null; de: string | null },
};
