import { mkdir, writeFile } from 'node:fs/promises';
import {
  env,
  connectDatabase,
  disconnectDatabase,
  type ContentType,
  type Genre,
  type MaturityRating,
} from '../config/index.ts';
import { logger } from '../utils/index.ts';
import { createContentSchema } from '../modules/content/content.dto.ts';
import { contentRepository } from '../modules/content/content.repository.ts';

type SeedRow = [
  title: string,
  type: ContentType,
  genres: Genre[],
  releaseYear: number,
  maturityRating: MaturityRating,
  duration: number | null,
  description: string,
];

// prettier-ignore
const ROWS: SeedRow[] = [
  ['The Salt Cartographer', 'movie', ['drama', 'thriller'], 2023, 'teen', 118, 'A mapmaker finds a coastline that should not exist.'],
  ['Night Bus to Vellum', 'movie', ['thriller'], 2022, 'adult', 101, 'The last bus of the night skips every stop but one.'],
  ['Copper Orchard', 'series', ['drama'], 2024, 'teen', null, 'Three siblings fight to keep a failing farm.'],
  ['Low Tide Protocol', 'movie', ['action', 'sci-fi'], 2025, 'teen', 126, 'A salvage crew wakes something under the harbour.'],
  ['Glasshouse Nine', 'series', ['sci-fi', 'thriller'], 2024, 'adult', null, 'Nine strangers live in a dome that is slowly shrinking.'],
  ['Marmalade Siege', 'movie', ['comedy'], 2021, 'kids', 92, 'A village defends its jam festival from developers.'],
  ['Static Between Stars', 'movie', ['sci-fi', 'drama'], 2023, 'teen', 134, 'A radio operator answers a call from her own ship.'],
  ['The Ninth Lantern', 'series', ['animation', 'action'], 2022, 'kids', null, 'A young courier relights a city one lantern at a time.'],
  ['Borrowed Weather', 'movie', ['drama'], 2020, 'teen', 109, 'A retired forecaster predicts one last storm.'],
  ['Kettle and Crow', 'series', ['comedy', 'animation'], 2025, 'kids', null, 'A grumpy teapot and a crow run a detective agency.'],
  ['Hollow Road Motel', 'movie', ['horror'], 2024, 'adult', 97, 'Every room has a guest who checked in decades ago.'],
  ['The Quiet Heist', 'movie', ['action', 'thriller'], 2022, 'teen', 112, 'A crew must rob a vault without making a sound.'],
  ['Saffron Line', 'series', ['drama', 'comedy'], 2023, 'teen', null, 'A night train kitchen serves more than dinner.'],
  ['Deep Field Diaries', 'series', ['documentary'], 2021, 'kids', null, 'Researchers follow life in the coldest places.'],
  ['Iron Meadow', 'movie', ['action', 'drama'], 2025, 'adult', 131, 'A soldier returns to a town that wants him gone.'],
  ['Pocket Comet', 'movie', ['animation', 'sci-fi'], 2024, 'kids', 88, 'A girl keeps a tiny comet in a jar.'],
  ['The Lighthouse Ledger', 'series', ['thriller'], 2020, 'adult', null, 'An accountant decodes a keeper’s secret debts.'],
  ['Second Helping', 'movie', ['comedy'], 2023, 'teen', 99, 'Rival caterers are booked for the same wedding.'],
  ['Beneath the Seed Vault', 'movie', ['horror', 'sci-fi'], 2025, 'adult', 104, 'Something in storage has started to grow.'],
  ['Map of Small Sounds', 'series', ['documentary'], 2024, 'kids', null, 'How animals talk when we are not listening.'],
  ['Velvet Signal', 'movie', ['thriller', 'drama'], 2021, 'adult', 115, 'A singer hides coded messages in her set list.'],
  ['Rooftop Rangers', 'series', ['animation', 'comedy'], 2023, 'kids', null, 'City pigeons train for the rescue of the century.'],
  ['Ashfall Station', 'series', ['action', 'sci-fi'], 2022, 'teen', null, 'The last crew on a volcanic moon waits for pickup.'],
  ['The Gravel Choir', 'movie', ['documentary'], 2022, 'teen', 86, 'Quarry workers form an unlikely singing group.'],
  ['Cold Porch Light', 'movie', ['horror', 'thriller'], 2023, 'adult', 95, 'The light switches on for visitors nobody can see.'],
  ['Tandem', 'movie', ['comedy', 'drama'], 2025, 'teen', 103, 'Two strangers share one bicycle across a country.'],
  ['Orbit of Honey', 'series', ['documentary', 'animation'], 2025, 'kids', null, 'A year inside one busy beehive.'],
  ['Mirrorwater', 'series', ['horror', 'drama'], 2024, 'adult', null, 'A reservoir town sees reflections that move first.'],
  ['Unfinished Tower', 'movie', ['action'], 2024, 'teen', 108, 'A climber must finish what the builders abandoned.'],
  ['The Draft Folder', 'movie', ['drama'], 2025, 'teen', 100, 'Unsent letters start to get replies.'],
];

const UNPUBLISHED = new Set(['Unfinished Tower', 'The Draft Folder']);

const POSTER_DIR = new URL('../../../client/public/posters/', import.meta.url);

const toSlug = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const drawSvg = (title: string, hue: number, width: number, height: number): string => {
  const lines = width < height ? title.split(' ') : [title];
  const fontSize = width < height ? 34 : 72;
  const text = lines
    .map((line, i) => `<tspan x="24" dy="${i === 0 ? 0 : fontSize * 1.15}">${line}</tspan>`)
    .join('');
  const top = height - 40 - (lines.length - 1) * fontSize * 1.15;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs><linearGradient id="g" x2="1" y2="1">
    <stop stop-color="hsl(${hue} 60% 35%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360} 55% 10%)"/>
  </linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <text y="${top}" fill="#fff" font-family="sans-serif" font-weight="700" font-size="${fontSize}">${text}</text>
</svg>
`;
};

const seed = async (): Promise<void> => {
  await mkdir(POSTER_DIR, { recursive: true });

  for (const [index, row] of ROWS.entries()) {
    const [title, type, genres, releaseYear, maturityRating, duration, description] = row;
    const slug = toSlug(title);
    const hue = (index * 47) % 360;

    await writeFile(new URL(`${slug}.svg`, POSTER_DIR), drawSvg(title, hue, 300, 450));
    await writeFile(new URL(`${slug}-banner.svg`, POSTER_DIR), drawSvg(title, hue, 1600, 600));

    const content = createContentSchema.parse({
      title,
      description,
      type,
      genres,
      releaseYear,
      maturityRating,
      ...(duration !== null && { duration }),
      thumbnailUrl: `/posters/${slug}.svg`,
      bannerUrl: `/posters/${slug}-banner.svg`,
      isPublished: !UNPUBLISHED.has(title),
    });

    // A spread of view counts, so Trending differs from New Releases
    await contentRepository.upsertByTitle({ ...content, viewCount: ((index * 137) % 1000) + 50 });
  }

  logger.info(`Seeded ${ROWS.length} titles.`);
};

if (env.NODE_ENV === 'production') {
  throw new Error('The seed script must not run in production');
}

await connectDatabase();
try {
  await seed();
} finally {
  await disconnectDatabase();
}
