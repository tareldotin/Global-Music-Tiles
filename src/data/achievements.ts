import type { AchievementDefinition } from '../types/player';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-beat',
    title: 'First Beat',
    description: 'Complete your very first song in Global Music Tiles.',
    icon: 'Music2',
    rarity: 'common',
    check: (ctx) => ctx.profile.totalPlays >= 1,
  },
  {
    id: 'combo-25',
    title: 'Neon Surge',
    description: 'Reach a 25x Fever combo during a performance.',
    icon: 'Zap',
    rarity: 'common',
    check: (ctx) =>
      (ctx.lastRun?.maxCombo ?? 0) >= 25 ||
      Object.values(ctx.bests).some((b) => b.maxCombo >= 25),
  },
  {
    id: 'combo-100',
    title: 'Unstoppable Flow',
    description: 'Sustain a 100x combo streak in a single run.',
    icon: 'Flame',
    rarity: 'epic',
    check: (ctx) =>
      (ctx.lastRun?.maxCombo ?? 0) >= 100 ||
      Object.values(ctx.bests).some((b) => b.maxCombo >= 100),
  },
  {
    id: 's-rank',
    title: 'Precision Virtuoso',
    description: 'Achieve an S or S+ grade on any song.',
    icon: 'Award',
    rarity: 'rare',
    check: (ctx) =>
      ctx.lastRun?.grade === 'S' ||
      ctx.lastRun?.grade === 'S+' ||
      Object.values(ctx.bests).some((b) => b.bestGrade === 'S' || b.bestGrade === 'S+'),
  },
  {
    id: 'zero-miss',
    title: 'Full Combo Maestro',
    description: 'Complete a track cleanly with zero missed tiles.',
    icon: 'Sparkles',
    rarity: 'epic',
    check: (ctx) =>
      Boolean(ctx.lastRun && ctx.lastRun.completed && ctx.lastRun.counts.miss === 0),
  },
  {
    id: 'world-traveler-3',
    title: 'Passport Groove',
    description: 'Play music representing 3 different countries.',
    icon: 'Globe2',
    rarity: 'common',
    check: (ctx) => ctx.profile.countriesPlayed.length >= 3,
  },
  {
    id: 'world-traveler-6',
    title: 'Global Citizen',
    description: 'Play music representing 6 different countries.',
    icon: 'Compass',
    rarity: 'legendary',
    check: (ctx) => ctx.profile.countriesPlayed.length >= 6,
  },
  {
    id: 'polyglot-rhythm',
    title: 'Polyglot Ear',
    description: 'Explore tracks across 4 distinct language categories.',
    icon: 'Languages',
    rarity: 'rare',
    check: (ctx) => ctx.profile.languagesPlayed.length >= 4,
  },
  {
    id: 'daily-victor',
    title: 'Daily Contender',
    description: 'Beat the Daily Challenge target score and accuracy.',
    icon: 'CalendarCheck2',
    rarity: 'rare',
    check: (ctx) => ctx.dailyCompletedCount >= 1,
  },
  {
    id: 'diy-creator',
    title: 'My Sound, My Stage',
    description: 'Import your own authorized local audio track.',
    icon: 'FileAudio2',
    rarity: 'rare',
    check: (ctx) => ctx.userTrackCount >= 1,
  },
];
