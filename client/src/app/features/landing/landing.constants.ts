import { APP_CONFIG } from '@constants/app.constants';

export const LANDING_HERO = {
  TITLE: 'Unlimited movies, TV shows, and more',
  SUBTITLE: 'Watch anywhere. Cancel anytime.',
  CTA_TEXT: 'Ready to watch? Enter your email to create or restart your membership.',
  EMAIL_PLACEHOLDER: 'Email address',
  GET_STARTED_BTN: 'Get Started',
} as const;

export interface LandingFeature {
  id: string;
  title: string;
  subtitle: string;
  mediaLabel: string;
  iconType: 'tv' | 'download' | 'everywhere' | 'kids';
}

export const LANDING_FEATURES: LandingFeature[] = [
  {
    id: 'tv',
    title: 'Enjoy on your TV',
    subtitle:
      'Watch on Smart TVs, PlayStation, Xbox, Chromecast, Apple TV, Blu-ray players, and more.',
    mediaLabel: 'Smart TV & Consoles',
    iconType: 'tv',
  },
  {
    id: 'download',
    title: 'Download your shows to watch offline',
    subtitle: 'Save your favorites easily and always have something to watch.',
    mediaLabel: 'Instant Offline Access',
    iconType: 'download',
  },
  {
    id: 'everywhere',
    title: 'Watch everywhere',
    subtitle: 'Stream unlimited movies and TV shows on your phone, tablet, laptop, and TV.',
    mediaLabel: 'Phones, Tablets & Laptops',
    iconType: 'everywhere',
  },
  {
    id: 'kids',
    title: 'Create profiles for kids',
    subtitle:
      'Send kids on adventures with their favorite characters in a space made just for them — free with your membership.',
    mediaLabel: 'Dedicated Kids Profiles',
    iconType: 'kids',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const LANDING_FAQS: FaqItem[] = [
  {
    question: 'What is Netflix?',
    answer:
      'Netflix is a streaming service that offers a wide variety of award-winning TV shows, movies, anime, documentaries, and more on thousands of internet-connected devices.',
  },
  {
    question: 'How much does Netflix cost?',
    answer:
      'Watch Netflix on your smartphone, tablet, Smart TV, laptop, or streaming device, all for one fixed monthly fee. Plans range from Basic to Premium. No extra costs, no contracts.',
  },
  {
    question: 'Where can I watch?',
    answer:
      'Watch anywhere, anytime. Sign in with your Netflix account to watch instantly on the web at netflix.com from your personal computer or on any internet-connected device that offers the Netflix app.',
  },
  {
    question: 'How do I cancel?',
    answer:
      'Netflix is flexible. There are no pesky contracts and no commitments. You can easily cancel your account online in two clicks. There are no cancellation fees – start or stop your account anytime.',
  },
  {
    question: 'What can I watch on Netflix?',
    answer:
      'Netflix has an extensive library of feature films, documentaries, TV shows, anime, award-winning Netflix originals, and more. Watch as much as you want, anytime you want.',
  },
  {
    question: 'Is Netflix good for kids?',
    answer:
      'The Netflix Kids experience is included in your membership to give parents control while kids enjoy family-friendly TV shows and movies in their own space.',
  },
];

export interface FooterLink {
  label: string;
  href: string;
}

export const LANDING_FOOTER_LINKS: FooterLink[] = [
  { label: 'FAQ', href: '#faq' },
  { label: 'Help Center', href: '#' },
  { label: 'Account', href: '#' },
  { label: 'Media Center', href: '#' },
  { label: 'Investor Relations', href: '#' },
  { label: 'Jobs', href: '#' },
  { label: 'Ways to Watch', href: '#' },
  { label: 'Terms of Use', href: '#' },
  { label: 'Privacy', href: '#' },
  { label: 'Cookie Preferences', href: '#' },
  { label: 'Corporate Information', href: '#' },
  { label: 'Contact Us', href: '#' },
];

export const LANDING_FOOTER = {
  CONTACT_PHONE: 'Questions? Call 1-844-505-2993',
  COPYRIGHT: APP_CONFIG.COPYRIGHT_NOTICE,
} as const;
