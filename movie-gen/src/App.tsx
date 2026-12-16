import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { AnimatePresence, MotionConfig, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  Shuffle,
  Heart,
  Play,
  Info,
  Search,
  Users,
  Settings as SettingsIcon,
  Home as HomeIcon,
  Film,
  X,
  Check,
  ArrowLeft,
  Star,
  Trash2,
  SkipForward,
  Tv,
  Copy,
  Eye,
  EyeOff,
  Ban,
  Sparkles,
  RotateCcw,
  BookmarkCheck,
  Swords,
  Utensils,
  Compass as BlindCompass,
  Download,
  VolumeX,
  Volume2,
  ListChecks,
  FileDown,
  CloudSun,
  Calendar,
  Flame,
  Scale,
  Link2,
  Clapperboard,
  Zap,
  TrendingUp,
  UserCheck,
  Compass,
  Tags,
  GitCompare,
  Clock,
  BookmarkPlus,
  ShieldAlert,
  Languages,
  Upload,
  Trophy,
  BookOpen,
  History,
  Hourglass,
  Award,
  Globe,
  Bell,
  HelpCircle,
  Mail,
  Palette,
  Wifi,
  WifiOff,
  Terminal,
  Cloud,
  Accessibility,
  Crown,
  Ticket,
  PartyPopper,
  Code2,
  Sun,
  Moon,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  buildVerifiedCatalog,
  CATALOG,
  GENRE_LABELS_UK,
  GENRES,
  hasValidPosterAndTrailer,
  MOODS,
  TARGET_MEDIA_COUNT,
} from './data';
import type { MediaItem } from './data';
import {
  CinemaScrollProgress,
  SpotlightStage,
  ProjectorShutterBar,
  MotionCardItem,
} from './motion';
import {
  MetricPill,
  RichMinimalCard,
  SectionHeader,
} from './components/RichMinimalLayout';
import { ClubModals } from './components/ClubModals';
import {
  getMergedCatalog,
  hasLiveApi,
  readRoomFromUrl,
  searchLiveCatalog,
} from './services/cinemaService';
import {
  buildFifteenSecondPitch,
  downloadJsonBackup,
  playProjectorTick,
} from './utils/clubExtras';

type Page = 'home' | 'catalog' | 'match' | 'favorites' | 'settings' | 'detail';
type DetailTab = 'overview' | 'atmosphere' | 'similar';
type MediaFormatFilter = 'all' | 'movie' | 'series';
type GatheringContext = 'solo' | 'couple' | 'group' | 'family';
type PaceStyle = 'any' | 'slow-burn' | 'steady' | 'high-voltage';
type AftertasteRating = 'loved' | 'okay' | 'meh';
type WatchTag = 'all' | 'weekend' | 'coffee' | 'group';
type WeatherContext = 'any' | 'rainy' | 'clear' | 'cold' | 'cozy';
type DayContext = 'any' | 'weekday' | 'weekend' | 'travel';
type EnergyContext = 'any' | 'focused' | 'background' | 'tense-start';
type AudioPreference = 'any' | 'uk-dub' | 'uk-sub' | 'original';
type PlatformPreference = 'any' | 'Sweet.tv' | 'Megogo' | 'Netflix' | 'Takflix';
type AccentPreset = 'gold' | 'champagne' | 'amber' | 'copper';
type PaperTint = 'ivory' | 'parchment' | 'sand';
type ClubThemeId = 'noir-cinema' | 'scandi-quiet' | 'sci-fi-arch' | 'sunday-matinee';

interface FilterState {
  format: MediaFormatFilter;
  genre: string;
  excludeGenre: string;
  mood: string;
  context: GatheringContext;
  pace: PaceStyle;
  adventureLevel: number;
  minRating: number;
  minYear: number;
  maxRuntime: number | null;
  hideWatched: boolean;
  noJumpScares: boolean;
  noHeavyDrama: boolean;
  lessDialogue: boolean;
  bedtimeSafe: boolean;
  // Ideas 2, 9, 17, 18, 19, 37
  weather: WeatherContext;
  dayType: DayContext;
  energy: EnergyContext;
  audioPref: AudioPreference;
  platformPref: PlatformPreference;
  decadeFilter: string;
  countryFilter: string;
  onlyUnfinished: boolean;
  onlyNewReleases: boolean;
}

interface SavedRoulettePreset {
  id: string;
  name: string;
  filters: FilterState;
}

interface CuratedCollection {
  id: string;
  titleUk: string;
  titleEn: string;
  descUk: string;
  descEn: string;
  filter: (m: MediaItem) => boolean;
}

interface EveningMenu {
  title: string;
  snack: string;
  drink: string;
  lighting: string;
  vibeNote: string;
}

interface DiaryEntry {
  itemId: string;
  date: string;
  moodNote: string;
  ratingNote: number;
}

interface TimeCapsuleEntry {
  itemId: string;
  revisitAfter: string;
  note: string;
}

interface BackupPayload {
  favorites: string[];
  favTags: Record<string, Exclude<WatchTag, 'all'>>;
  notesMap: Record<string, string>;
  watched: string[];
  watchingNow: string[];
  bannedIds: string[];
  customPresets?: SavedRoulettePreset[];
  diaryEntries?: DiaryEntry[];
  timeCapsules?: TimeCapsuleEntry[];
  twoSentenceReviews?: Record<string, string>;
  aftertasteMap?: Record<string, AftertasteRating>;
}

const DEFAULT_FILTERS: FilterState = {
  format: 'all',
  genre: 'Any',
  excludeGenre: 'None',
  mood: 'Any',
  context: 'solo',
  pace: 'any',
  adventureLevel: 35,
  minRating: 0,
  minYear: 1975,
  maxRuntime: null,
  hideWatched: false,
  noJumpScares: false,
  noHeavyDrama: false,
  lessDialogue: false,
  bedtimeSafe: false,
  weather: 'any',
  dayType: 'any',
  energy: 'any',
  audioPref: 'any',
  platformPref: 'any',
  decadeFilter: 'Any',
  countryFilter: 'Any',
  onlyUnfinished: false,
  onlyNewReleases: false,
};

const STORAGE_KEYS = {
  favorites: 'cinepick_favorites_v1',
  watched: 'cinepick_watched_v1',
  watchingNow: 'cinepick_watching_now_v1',
  banned: 'cinepick_banned_v1',
  aftertaste: 'cinepick_aftertaste_v1',
  notes: 'cinepick_notes_v1',
  favTags: 'cinepick_fav_tags_v1',
  darkMode: 'cinepick_dark_v1',
  lang: 'cinepick_lang_v1',
  reducedMotion: 'cinepick_reduced_motion_v1',
  motionIntensity: 'cinepick_motion_intensity_v1',
  quietMode: 'cinepick_quiet_mode_v1',
  soundEffects: 'cinepick_sound_effects_v1',
  customPresets: 'cinepick_custom_presets_v1',
  accentPreset: 'cinepick_accent_preset_v1',
  paperTint: 'cinepick_paper_tint_v1',
  clubTheme: 'cinepick_club_theme_v1',
  diary: 'cinepick_diary_v1',
  capsules: 'cinepick_capsules_v1',
  reviews: 'cinepick_reviews_v1',
  offlineCache: 'cinepick_offline_cache_v1',
  accountSync: 'cinepick_account_sync_v1',
  plusClub: 'cinepick_plus_club_v1',
  reminders: 'cinepick_reminders_v1',
  digestSubscribed: 'cinepick_digest_v1',
};

const EVENING_MENUS_UK: EveningMenu[] = [
  {
    title: 'Камерний кінозал',
    snack: 'Теплий попкорн з морською сіллю та трохи тертого пармезану',
    drink: 'Чорний чай з бергамотом або еспресо-тонік',
    lighting: 'Приглушене тепле світло лампи у кутку кімнати',
    vibeNote: 'Ідеально для зосередженого перегляду без зайвого шуму.',
  },
  {
    title: 'Затишний плед-вечір',
    snack: 'Горіхи, скибки яблука та темний шоколад',
    drink: 'Трав’яний збір з м’ятою або какао',
    lighting: 'М’яке розсіяне світло або гірлянда',
    vibeNote: 'Розслаблений темп для відновлення після насиченого дня.',
  },
  {
    title: 'Кіноклуб з друзями',
    snack: 'Начос із сальсою, сирна тарілка та оливки',
    drink: 'Цитрусовий лимонад або безалкогольний тонік',
    lighting: 'Помірне тепле освітлення, щоб зручно обговорювати сцени',
    vibeNote: 'Чудово підходить для динамічного кіно та жвавого обговорення.',
  },
];

const EVENING_MENUS_EN: EveningMenu[] = [
  {
    title: 'Intimate Screening',
    snack: 'Warm sea-salt popcorn with finely grated parmesan',
    drink: 'Bergamot black tea or espresso tonic',
    lighting: 'Low warm corner lamp light',
    vibeNote: 'Built for unhurried, focused viewing.',
  },
  {
    title: 'Cozy Blanket Night',
    snack: 'Roasted nuts, sliced apples, and dark chocolate',
    drink: 'Peppermint herbal infusion or warm cocoa',
    lighting: 'Soft ambient glow',
    vibeNote: 'Restorative pace for unwinding after a busy week.',
  },
  {
    title: 'Friends Watch Party',
    snack: 'Nachos with salsa, cheese board, and olives',
    drink: 'Citrus spritz or chilled tonic',
    lighting: 'Balanced warm room light for easy conversation',
    vibeNote: 'Great for lively discussion and shared reactions.',
  },
];

const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'one-location',
    titleUk: 'Камерна напруга',
    titleEn: 'Intimate Tension',
    descUk: 'Стрічки з концентрованою драматургією та сильною грою',
    descEn: 'Tightly wound stories driven by performance',
    filter: (m: MediaItem) => m.moods.includes('Tense') && m.rating >= 7.8,
  },
  {
    id: 'comfort-escape',
    titleUk: 'Тепла втеча від рутини',
    titleEn: 'Warm Escape',
    descUk: 'Затишні історії, що відновлюють після напруженого тижня',
    descEn: 'Restorative stories for unwinding',
    filter: (m: MediaItem) => m.moods.includes('Comfort') || m.genres.includes('Comedy'),
  },
  {
    id: 'mind-bending',
    titleUk: 'Післясмак до ранку',
    titleEn: 'Lingering Aftertaste',
    descUk: 'Фільми та серіали, які хочеться обговорювати ще довго',
    descEn: 'Titles that stay with you past the credits',
    filter: (m: MediaItem) => m.rating >= 8.3,
  },
];

const VERIFIED_BASE_CATALOG: MediaItem[] = buildVerifiedCatalog(CATALOG, TARGET_MEDIA_COUNT);
const INITIAL_PICK: MediaItem = VERIFIED_BASE_CATALOG[1] ?? VERIFIED_BASE_CATALOG[0];

const ACCENT_PALETTE: Record<
  AccentPreset,
  { dark: string; light: string; labelUk: string; labelEn: string }
> = {
  gold: { dark: '#D4A36A', light: '#9E6E36', labelUk: 'Тепле золото', labelEn: 'Warm Gold' },
  champagne: {
    dark: '#DFC7A7',
    light: '#8A6B46',
    labelUk: 'Шампанське',
    labelEn: 'Champagne',
  },
  amber: { dark: '#C88D4B', light: '#875722', labelUk: 'Бурштин', labelEn: 'Amber' },
  copper: { dark: '#C97A57', light: '#8A482B', labelUk: 'Мідь', labelEn: 'Copper' },
};

const PAPER_TINT_CLASSES: Record<PaperTint, { lightBg: string; cardLight: string }> = {
  ivory: { lightBg: 'bg-[#F7F4EE]', cardLight: 'bg-[#FCFBF7]' },
  parchment: { lightBg: 'bg-[#F3EDE0]', cardLight: 'bg-[#FAF6EE]' },
  sand: { lightBg: 'bg-[#EFE9DC]', cardLight: 'bg-[#F8F4EC]' },
};

const CLUB_THEMES: Array<{
  id: ClubThemeId;
  nameUk: string;
  nameEn: string;
  accent: AccentPreset;
  pace: PaceStyle;
}> = [
  { id: 'noir-cinema', nameUk: 'Вечірній нуар', nameEn: 'Evening Noir', accent: 'gold', pace: 'high-voltage' },
  { id: 'scandi-quiet', nameUk: 'Тиха північ', nameEn: 'Quiet North', accent: 'champagne', pace: 'slow-burn' },
  { id: 'sci-fi-arch', nameUk: 'Майбутнє та форма', nameEn: 'Future & Form', accent: 'copper', pace: 'any' },
  { id: 'sunday-matinee', nameUk: 'Недільний сеанс', nameEn: 'Sunday Matinee', accent: 'amber', pace: 'steady' },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    let videoId: string | null = null;
    if (url.hostname.includes('youtu.be')) {
      videoId = url.pathname.replace('/', '') || null;
    } else if (url.hostname.includes('youtube.com')) {
      videoId = url.searchParams.get('v');
      if (!videoId && url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.replace('/embed/', '') || null;
      }
    }
    if (!videoId) return null;
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
  } catch {
    return null;
  }
}

function getAtmosphereTags(item: MediaItem, isUk: boolean): string[] {
  const tags: string[] = [];
  if (item.runtimeMinutes >= 145) tags.push(isUk ? 'Повільний темп' : 'Slow-burn');
  if (item.moods.includes('Tense')) tags.push(isUk ? 'Напружена ніч' : 'Tense night');
  if (item.moods.includes('Comfort')) tags.push(isUk ? 'Затишний тон' : 'Warm tone');
  if (item.genres.includes('Sci-Fi')) tags.push(isUk ? 'Футуристичний світ' : 'Speculative world');
  if (item.genres.includes('Drama')) tags.push(isUk ? 'Глибока драма' : 'Character study');
  if (item.rating >= 8.4) tags.push(isUk ? 'Сильний післясмак' : 'Lingering finish');
  if (tags.length === 0) tags.push(isUk ? 'Вечірній ритм' : 'Evening rhythm');
  return tags.slice(0, 4);
}

function CinepickBrandMark({ darkMode, accentHex }: { darkMode: boolean; accentHex: string }) {
  return (
    <span className="group inline-flex shrink-0 select-none items-center gap-2.5 whitespace-nowrap">
      <span
        className={`font-editorial text-2xl font-normal tracking-[-0.015em] transition-colors ${
          darkMode
            ? 'text-[#F6F2EA] group-hover:opacity-90'
            : 'text-[#161412] group-hover:opacity-90'
        }`}
      >
        Кіноклуб
      </span>
      <span
        style={{ backgroundColor: accentHex }}
        className="h-3.5 w-[1px] opacity-60"
        aria-hidden="true"
      />
      <span
        style={{ color: accentHex }}
        className="text-[10px] uppercase tracking-[0.26em]"
      >
        Cinepick
      </span>
    </span>
  );
}

function LivingPosterSurface({
  item,
  darkMode,
  accentHex,
  className = '',
  showMetaBadges = false,
  blindMode = false,
  enable3D = true,
  livingZoom = false,
}: {
  item: MediaItem;
  darkMode: boolean;
  accentHex: string;
  className?: string;
  showMetaBadges?: boolean;
  blindMode?: boolean;
  enable3D?: boolean;
  livingZoom?: boolean;
}) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgLoaded(false);
    setImgFailed(false);
  }, [item.id, item.posterUrl]);

  const fallbackPoster = useMemo(() => {
    const safeTitle = (item.titleUk || item.title)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .slice(0, 28);
    const safeDir = item.director
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .slice(0, 32);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stop-color="${item.colors[0]}"/>
          <stop offset="55%" stop-color="#151210"/>
          <stop offset="100%" stop-color="#0B0A09"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${accentHex}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="500" height="750" fill="url(#bg)"/>
      <rect width="500" height="750" fill="url(#glow)"/>
      <rect x="22" y="22" width="456" height="706" rx="12" fill="none" stroke="${accentHex}" stroke-opacity="0.32" stroke-width="1.5"/>
      <line x1="210" y1="310" x2="290" y2="310" stroke="${accentHex}" stroke-opacity="0.55" stroke-width="1.5"/>
      <text x="250" y="355" text-anchor="middle" fill="${accentHex}" font-family="sans-serif" font-size="11" letter-spacing="4">CINEPICK ARCHIVE</text>
      <text x="250" y="405" text-anchor="middle" fill="#F6F2EA" font-family="Georgia, serif" font-size="30">${safeTitle}</text>
      <text x="250" y="440" text-anchor="middle" fill="#A8A094" font-family="sans-serif" font-size="14">${safeDir}</text>
      <text x="250" y="696" text-anchor="middle" fill="${accentHex}" fill-opacity="0.8" font-family="sans-serif" font-size="12" letter-spacing="3">${item.type === 'series' ? 'SERIES' : 'MOTION PICTURE'}</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }, [item.id, item.title, item.titleUk, item.director, item.type, item.colors, accentHex]);

  const effectiveSrc = !imgFailed && item.posterUrl ? item.posterUrl : fallbackPoster;
  const fallbackBg = blindMode
    ? 'radial-gradient(circle at 50% 35%, #2B2318 0%, #0B0A09 85%)'
    : `linear-gradient(160deg, ${item.colors[0]} 0%, #0B0A09 92%)`;

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [2.5, -2.5]), {
    stiffness: 220,
    damping: 32,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-3, 3]), {
    stiffness: 220,
    damping: 32,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!enable3D) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div style={{ perspective: 1200 }} className="w-full">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          background: fallbackBg,
          rotateX: enable3D ? rotateX : 0,
          rotateY: enable3D ? rotateY : 0,
          transformStyle: 'preserve-3d',
        }}
        className={`group relative select-none overflow-hidden rounded-[10px] border shadow-[0_24px_64px_-24px_rgba(0,0,0,0.82)] ${
          darkMode ? 'border-[#F6F2EA]/12' : 'border-[#161412]/12'
        } ${className}`}
      >
        {blindMode ? (
          <div className="flex h-full w-full flex-col items-center justify-between p-7 text-center text-[#F6F2EA]">
            <span style={{ color: accentHex }} className="text-[10px] uppercase tracking-[0.28em]">
              Сліпий показ
            </span>
            <div className="space-y-2.5">
              <BlindCompass style={{ color: accentHex }} className="mx-auto h-8 w-8" />
              <p className="font-editorial text-2xl font-normal italic">Таємний кадр вечора</p>
              <p className="text-xs leading-relaxed text-[#A8A094]">
                Назва та постер приховані до моменту вибору
              </p>
            </div>
            <span className="text-xs tracking-[0.2em] text-[#A8A094]">? · ?.?</span>
          </div>
        ) : (
          <>
            {!imgLoaded && (
              <div className="absolute inset-0 animate-pulse bg-[#1A1714]" aria-hidden="true" />
            )}
            <img
              src={effectiveSrc}
              alt={item.titleUk || item.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => {
                if (!imgFailed) {
                  setImgFailed(true);
                }
                setImgLoaded(true);
              }}
              className={`h-full w-full object-cover transition-opacity duration-500 ${
                livingZoom && enable3D
                  ? 'cinema-live-frame'
                  : 'transition-transform duration-700 group-hover:scale-[1.015]'
              } ${imgLoaded ? 'opacity-100' : 'opacity-80'}`}
            />
          </>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09]/65 via-transparent to-[#0B0A09]/25"
        />

        {showMetaBadges && !blindMode && (
          <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
            <span className="tabular-nums rounded-full border border-white/15 bg-[#0B0A09]/80 px-2.5 py-0.5 text-[11px] text-[#F6F2EA] backdrop-blur-md">
              {item.year}
            </span>
            <span
              style={{ color: accentHex, borderColor: `${accentHex}55` }}
              className="tabular-nums inline-flex items-center gap-1 rounded-full border bg-[#0B0A09]/85 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md"
            >
              <Star style={{ color: accentHex, fill: accentHex }} className="h-2.5 w-2.5" />
              {item.rating.toFixed(1)}
            </span>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function App() {
  const initialRoomFromUrl = useMemo(() => readRoomFromUrl(), []);

  const [page, setPage] = useState<Page>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() => readStorage(STORAGE_KEYS.darkMode, true));
  const [lang, setLang] = useState<'uk' | 'en'>(() => readStorage(STORAGE_KEYS.lang, 'uk'));
  const [reducedMotionPref, setReducedMotionPref] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.reducedMotion, false)
  );
  const [motionIntensity, setMotionIntensity] = useState<'subtle' | 'expressive'>(() =>
    readStorage(STORAGE_KEYS.motionIntensity, 'expressive')
  );
  const [quietMode, setQuietMode] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.quietMode, false)
  );
  const [soundEffects, setSoundEffects] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.soundEffects, false)
  );
  const [blindScreening, setBlindScreening] = useState(false);

  // Design & platform controls (Ideas 41, 43, 45, 47, 48, 50)
  const [accentPreset, setAccentPreset] = useState<AccentPreset>(() =>
    readStorage(STORAGE_KEYS.accentPreset, 'gold')
  );
  const [paperTint, setPaperTint] = useState<PaperTint>(() =>
    readStorage(STORAGE_KEYS.paperTint, 'ivory')
  );
  const [clubTheme, setClubTheme] = useState<ClubThemeId>(() =>
    readStorage(STORAGE_KEYS.clubTheme, 'noir-cinema')
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [accountEmail, setAccountEmail] = useState<string>(() =>
    readStorage(STORAGE_KEYS.accountSync, '')
  );
  const [plusClubActive, setPlusClubActive] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.plusClub, false)
  );
  const [digestSubscribed, setDigestSubscribed] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.digestSubscribed, false)
  );
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [moreActionsOpen, setMoreActionsOpen] = useState(false);
  const [consecutiveSkips, setConsecutiveSkips] = useState(0);
  const [selectedCreator, setSelectedCreator] = useState<string | null>(null);
  const [selectedClub, setSelectedClub] = useState<string>('all');
  const [activeBracketRound, setActiveBracketRound] = useState<MediaItem[]>([]);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [widgetSnippetOpen, setWidgetSnippetOpen] = useState(false);

  const [liveItems, setLiveItems] = useState<MediaItem[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const mergedCatalog = useMemo(() => {
    const strictlyValidLive = liveItems.filter(hasValidPosterAndTrailer);
    const merged = getMergedCatalog(strictlyValidLive, TARGET_MEDIA_COUNT);
    return buildVerifiedCatalog(merged, TARGET_MEDIA_COUNT);
  }, [liveItems]);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [customPresets, setCustomPresets] = useState<SavedRoulettePreset[]>(() =>
    readStorage(STORAGE_KEYS.customPresets, [])
  );
  const [pickedItem, setPickedItem] = useState<MediaItem>(INITIAL_PICK);
  const [alternatives, setAlternatives] = useState<MediaItem[]>(() =>
    VERIFIED_BASE_CATALOG.filter((i) => i.id !== INITIAL_PICK.id).slice(0, 4)
  );
  const [compareIds, setCompareIds] = useState<string[]>(() => [
    INITIAL_PICK.id,
    VERIFIED_BASE_CATALOG[0]?.id ?? INITIAL_PICK.id,
  ]);
  const [duelOpen, setDuelOpen] = useState(false);
  const [duelPair, setDuelPair] = useState<[MediaItem, MediaItem]>([
    INITIAL_PICK,
    VERIFIED_BASE_CATALOG[0] ?? INITIAL_PICK,
  ]);

  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [lastRejectedItem, setLastRejectedItem] = useState<MediaItem | null>(null);
  const [, setHistory] = useState<MediaItem[]>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [matchReason, setMatchReason] = useState<string>('');
  const [matchDetailNote, setMatchDetailNote] = useState<string>('');

  const [detailItem, setDetailItem] = useState<MediaItem>(INITIAL_PICK);
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [, setHoveredCatalogItem] = useState<MediaItem | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.favorites, ['seed-parasite-1', 'seed-chernobyl-2'])
  );
  const [favTags, setFavTags] = useState<Record<string, Exclude<WatchTag, 'all'>>>(() =>
    readStorage(STORAGE_KEYS.favTags, {})
  );
  const [activeFavTag, setActiveFavTag] = useState<WatchTag>('all');
  const [notesMap, setNotesMap] = useState<Record<string, string>>(() =>
    readStorage(STORAGE_KEYS.notes, {})
  );
  const [twoSentenceReviews, setTwoSentenceReviews] = useState<Record<string, string>>(() =>
    readStorage(STORAGE_KEYS.reviews, {})
  );
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() =>
    readStorage(STORAGE_KEYS.diary, [])
  );
  const [timeCapsules, setTimeCapsules] = useState<TimeCapsuleEntry[]>(() =>
    readStorage(STORAGE_KEYS.capsules, [])
  );
  const [reminders, setReminders] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.reminders, [])
  );
  const [watched, setWatched] = useState<string[]>(() => readStorage(STORAGE_KEYS.watched, []));
  const [watchingNow, setWatchingNow] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.watchingNow, [])
  );
  const [bannedIds, setBannedIds] = useState<string[]>(() => readStorage(STORAGE_KEYS.banned, []));
  const [aftertasteMap, setAftertasteMap] = useState<Record<string, AftertasteRating>>(() =>
    readStorage(STORAGE_KEYS.aftertaste, {})
  );
  const [lastRemovedFav, setLastRemovedFav] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuIndex, setMenuIndex] = useState(0);
  const [roomOpen, setRoomOpen] = useState<boolean>(() => Boolean(initialRoomFromUrl));
  const [roomVotes, setRoomVotes] = useState<Record<string, 'yes' | 'maybe' | 'no'>>(
    () => initialRoomFromUrl ?? {}
  );
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [ioText, setIoText] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [catalogGenre, setCatalogGenre] = useState('Any');
  const [sortBy, setSortBy] = useState<'rating' | 'year' | 'title'>('rating');
  const [hideWatchedInCatalog, setHideWatchedInCatalog] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);

  const [userAGenres, setUserAGenres] = useState<string[]>(['Thriller', 'Drama']);
  const [userBGenres, setUserBGenres] = useState<string[]>(['Drama', 'Sci-Fi']);
  const [compromiseMode, setCompromiseMode] = useState<'balanced' | 'viewerA' | 'viewerB'>(
    'balanced'
  );
  const [matchedItem, setMatchedItem] = useState<MediaItem | null>(INITIAL_PICK);

  const spinTimerRef = useRef<number | null>(null);
  const pickerSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
      window.localStorage.setItem(STORAGE_KEYS.favTags, JSON.stringify(favTags));
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notesMap));
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(twoSentenceReviews));
      window.localStorage.setItem(STORAGE_KEYS.diary, JSON.stringify(diaryEntries));
      window.localStorage.setItem(STORAGE_KEYS.capsules, JSON.stringify(timeCapsules));
      window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
      window.localStorage.setItem(STORAGE_KEYS.watched, JSON.stringify(watched));
      window.localStorage.setItem(STORAGE_KEYS.watchingNow, JSON.stringify(watchingNow));
      window.localStorage.setItem(STORAGE_KEYS.banned, JSON.stringify(bannedIds));
      window.localStorage.setItem(STORAGE_KEYS.aftertaste, JSON.stringify(aftertasteMap));
      window.localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(darkMode));
      window.localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
      window.localStorage.setItem(STORAGE_KEYS.reducedMotion, JSON.stringify(reducedMotionPref));
      window.localStorage.setItem(STORAGE_KEYS.motionIntensity, JSON.stringify(motionIntensity));
      window.localStorage.setItem(STORAGE_KEYS.quietMode, JSON.stringify(quietMode));
      window.localStorage.setItem(STORAGE_KEYS.soundEffects, JSON.stringify(soundEffects));
      window.localStorage.setItem(STORAGE_KEYS.customPresets, JSON.stringify(customPresets));
      window.localStorage.setItem(STORAGE_KEYS.accentPreset, JSON.stringify(accentPreset));
      window.localStorage.setItem(STORAGE_KEYS.paperTint, JSON.stringify(paperTint));
      window.localStorage.setItem(STORAGE_KEYS.clubTheme, JSON.stringify(clubTheme));
      window.localStorage.setItem(STORAGE_KEYS.accountSync, JSON.stringify(accountEmail));
      window.localStorage.setItem(STORAGE_KEYS.plusClub, JSON.stringify(plusClubActive));
      window.localStorage.setItem(STORAGE_KEYS.digestSubscribed, JSON.stringify(digestSubscribed));
      window.localStorage.setItem(
        STORAGE_KEYS.offlineCache,
        JSON.stringify({ updatedAt: Date.now(), count: mergedCatalog.length })
      );
    } catch {
      // ignore storage quota issues
    }
  }, [
    favorites,
    favTags,
    notesMap,
    twoSentenceReviews,
    diaryEntries,
    timeCapsules,
    reminders,
    watched,
    watchingNow,
    bannedIds,
    aftertasteMap,
    darkMode,
    lang,
    reducedMotionPref,
    motionIntensity,
    quietMode,
    soundEffects,
    customPresets,
    accentPreset,
    paperTint,
    clubTheme,
    accountEmail,
    plusClubActive,
    digestSubscribed,
    mergedCatalog.length,
  ]);

  useEffect(() => {
    if (!hasLiveApi() || searchQuery.trim().length < 2) {
      setIsSearchingLive(false);
      return;
    }

    let cancelled = false;
    setIsSearchingLive(true);
    const timer = window.setTimeout(() => {
      searchLiveCatalog(searchQuery, lang)
        .then((items) => {
          if (!cancelled) {
            setLiveItems(items.filter(hasValidPosterAndTrailer));
          }
        })
        .finally(() => {
          if (!cancelled) setIsSearchingLive(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, lang]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
      setLastRemovedFav(null);
    }, 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);
    };
  }, []);

  const t = (uk: string, en: string) => (lang === 'uk' ? uk : en);
  const getTitle = (item: MediaItem) => (lang === 'uk' ? item.titleUk : item.title);
  const getSynopsis = (item: MediaItem) => (lang === 'uk' ? item.synopsisUk : item.synopsis);
  const getWhyWatch = (item: MediaItem) => (lang === 'uk' ? item.whyWatchUk : item.whyWatchEn);
  const getGenreLabel = (genre: string) =>
    lang === 'uk' ? GENRE_LABELS_UK[genre] ?? genre : genre;
  const getMoodLabel = (moodId: string) => {
    const found = MOODS.find((m) => m.id === moodId);
    if (!found) return moodId;
    return lang === 'uk' ? found.labelUk : found.label;
  };

  const canPlaySound = soundEffects && !quietMode;

  const accentHex = darkMode
    ? ACCENT_PALETTE[accentPreset].dark
    : ACCENT_PALETTE[accentPreset].light;
  const accentTextClass = darkMode ? 'text-[#D4A36A]' : 'text-[#9E6E36]';
  const activePillClass = darkMode
    ? 'bg-[#D4A36A] text-[#0B0A09] border-[#D4A36A] font-medium'
    : 'bg-[#9E6E36] text-[#FCFBF7] border-[#9E6E36] font-medium';
  const controlClass = darkMode
    ? 'rounded-[8px] border border-[#F6F2EA]/14 bg-[#161412] text-[#F6F2EA] transition-colors hover:border-[#D4A36A]/45 focus:border-[#D4A36A]'
    : 'rounded-[8px] border border-[#161412]/14 bg-[#FCFBF7] text-[#161412] transition-colors hover:border-[#9E6E36]/45 focus:border-[#9E6E36]';
  const primaryCtaClass = darkMode
    ? 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#D4A36A] px-6 py-3 text-[13px] font-medium tracking-[0.04em] text-[#0B0A09] transition active:scale-[0.985] hover:bg-[#E0B37D]'
    : 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#9E6E36] px-6 py-3 text-[13px] font-medium tracking-[0.04em] text-[#FCFBF7] transition active:scale-[0.985] hover:bg-[#875C2A]';
  const secondaryBtnClass = darkMode
    ? 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-[#F6F2EA]/15 bg-[#161412] px-4 py-2.5 text-[12px] font-medium tracking-[0.03em] text-[#F6F2EA] transition active:scale-[0.985] hover:border-[#D4A36A]/50 hover:bg-[#D4A36A]/12 hover:text-[#D4A36A]'
    : 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-[#161412]/15 bg-[#FCFBF7] px-4 py-2.5 text-[12px] font-medium tracking-[0.03em] text-[#161412] transition active:scale-[0.985] hover:border-[#9E6E36]/50 hover:bg-[#9E6E36]/12 hover:text-[#9E6E36]';
  const mutedTextClass = darkMode ? 'text-[#A8A094]' : 'text-[#5E574E]';
  const hairlineClass = darkMode ? 'border-[#F6F2EA]/12' : 'border-[#161412]/12';

  const activeMenus = lang === 'uk' ? EVENING_MENUS_UK : EVENING_MENUS_EN;
  const currentMenu = activeMenus[menuIndex % activeMenus.length] ?? activeMenus[0];

  const roomWinner = useMemo(() => {
    const candidates = mergedCatalog.filter(hasValidPosterAndTrailer).slice(0, 8);
    if (candidates.length === 0) return pickedItem;

    const scoreVote = (v?: 'yes' | 'maybe' | 'no') => {
      if (v === 'yes') return 3;
      if (v === 'maybe') return 1;
      if (v === 'no') return -3;
      return 0;
    };

    return [...candidates].sort((a, b) => {
      const diff = scoreVote(roomVotes[b.id]) - scoreVote(roomVotes[a.id]);
      if (diff !== 0) return diff;
      return b.rating - a.rating;
    })[0];
  }, [mergedCatalog, roomVotes, pickedItem]);

  const navigateTo = (nextPage: Page) => {
    setTrailerOpen(false);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: reducedMotionPref ? 'auto' : 'smooth' });
  };

  const getPaceLabel = (item: MediaItem) => {
    if (item.runtimeMinutes >= 145 || item.type === 'series') {
      return t('Розгорнутий темп', 'Unfolding pace');
    }
    if (item.moods.includes('Tense')) {
      return t('Напружена динаміка', 'High-tension pace');
    }
    return t('Рівний темп', 'Steady pace');
  };

  const getFirst15MinNote = (item: MediaItem) => {
    if (item.moods.includes('Tense')) {
      return t('Перші 15 хв: швидко вводить у конфлікт', 'First 15m: hooks early');
    }
    if (item.moods.includes('Comfort')) {
      return t('Перші 15 хв: м’який вхід без поспіху', 'First 15m: gentle opening');
    }
    return t('Перші 15 хв: задає тему та тон', 'First 15m: sets tone & premise');
  };

  const matchesSafetyAndStyle = (item: MediaItem, f: FilterState) => {
    if (!hasValidPosterAndTrailer(item)) return false;
    if (bannedIds.includes(item.id)) return false;
    if (f.bedtimeSafe && (item.runtimeMinutes > 125 || item.moods.includes('Tense'))) return false;
    if (f.noJumpScares && item.genres.includes('Horror')) return false;
    if (f.noHeavyDrama && item.genres.includes('Drama') && item.rating >= 8.6) return false;
    if (f.lessDialogue && item.type === 'series') return false;
    if (f.pace === 'high-voltage' && !item.moods.includes('Tense')) return false;
    if (f.pace === 'slow-burn' && item.runtimeMinutes < 120) return false;
    if (f.pace === 'steady' && !item.moods.includes('Comfort')) return false;
    if (f.weather === 'rainy' && !item.moods.includes('Tense') && !item.moods.includes('Comfort')) {
      return false;
    }
    if (f.weather === 'cold' && item.runtimeMinutes < 95) return false;
    if (f.dayType === 'weekend' && item.rating < 7.8) return false;
    if (f.dayType === 'travel' && item.runtimeMinutes > 130) return false;
    if (f.energy === 'focused' && item.rating < 8.0) return false;
    if (f.energy === 'background' && !item.moods.includes('Comfort')) return false;
    if (f.energy === 'tense-start' && !item.moods.includes('Tense')) return false;
    if (f.platformPref !== 'any' && !item.streaming.includes(f.platformPref)) return false;
    if (f.decadeFilter !== 'Any') {
      const startYear = parseInt(f.decadeFilter, 10);
      if (!Number.isNaN(startYear) && (item.year < startYear || item.year >= startYear + 10)) {
        return false;
      }
    }
    if (f.onlyUnfinished && !watchingNow.includes(item.id)) return false;
    if (f.onlyNewReleases && item.year < 2018) return false;
    return true;
  };

  const buildMatchReason = (item: MediaItem, activeFilters: FilterState, surprise: boolean) => {
    if (surprise) {
      return {
        headline: t(
          'Режим «Здивуй мене» — сміливий вибір поза звичними рамками',
          'Surprise Me — bold pick outside usual filters'
        ),
        note: t(
          'Підібрано для свіжого кінодосвіду з високим глядацьким відгуком.',
          'Chosen for a fresh viewing experience with strong audience acclaim.'
        ),
      };
    }

    const parts: string[] = [];
    if (activeFilters.format !== 'all') {
      parts.push(
        activeFilters.format === 'movie'
          ? t('формат «Фільм»', 'format “Film”')
          : t('формат «Серіал»', 'format “Series”')
      );
    }
    if (activeFilters.genre !== 'Any') {
      parts.push(`${t('жанр', 'genre')} «${getGenreLabel(activeFilters.genre)}»`);
    }
    if (activeFilters.mood !== 'Any') {
      parts.push(`${t('настрій', 'mood')} «${getMoodLabel(activeFilters.mood)}»`);
    }
    if (activeFilters.maxRuntime !== null) {
      parts.push(`${t('до', 'up to')} ${activeFilters.maxRuntime} ${t('хв', 'min')}`);
    }
    if (activeFilters.minRating > 0) {
      parts.push(`${t('рейтинг від', 'rating from')} ${activeFilters.minRating.toFixed(1)}`);
    }
    if (activeFilters.weather !== 'any') {
      parts.push(`${t('погода', 'weather')}: ${activeFilters.weather}`);
    }
    if (activeFilters.dayType !== 'any') {
      parts.push(`${t('ритм дня', 'day')}: ${activeFilters.dayType}`);
    }

    const ctxLabel =
      activeFilters.context === 'couple'
        ? t('перегляду удвох', 'watching together as a couple')
        : activeFilters.context === 'group'
        ? t('компанії друзів', 'a group of friends')
        : activeFilters.context === 'family'
        ? t('сімейного вечора', 'a family evening')
        : t('соло-вечора', 'a solo evening');

    return {
      headline:
        parts.length > 0
          ? t(`Збіг за параметрами: ${parts.join(', ')}`, `Matched criteria: ${parts.join(', ')}`)
          : t(
              `Сильний вибір з рейтингом ${item.rating.toFixed(1)}`,
              `Strong pick rated ${item.rating.toFixed(1)}`
            ),
      note: t(
        `Адаптовано під ${ctxLabel} · ${getPaceLabel(item)} · ${getFirst15MinNote(item)}.`,
        `Tailored for ${ctxLabel} · ${getPaceLabel(item)} · ${getFirst15MinNote(item)}.`
      ),
    };
  };

  const scrollToPicker = () => {
    pickerSectionRef.current?.scrollIntoView({
      behavior: reducedMotionPref ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const copyText = async (text: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(label ?? t('Скопійовано у буфер обміну', 'Copied to clipboard'));
    } catch {
      setToast(t('Не вдалося скопіювати', 'Copy failed'));
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        setLastRemovedFav(id);
        setToast(t('Видалено з обраного', 'Removed from favorites'));
        return prev.filter((item) => item !== id);
      }
      setLastRemovedFav(null);
      setFavTags((tags) => ({ ...tags, [id]: tags[id] ?? 'weekend' }));
      setToast(t('Збережено на вечір', 'Saved to favorites'));
      return [...prev, id];
    });
  };

  const undoRemoveFavorite = () => {
    if (!lastRemovedFav) return;
    setFavorites((prev) => (prev.includes(lastRemovedFav) ? prev : [...prev, lastRemovedFav]));
    setLastRemovedFav(null);
    setToast(t('Повернуто до обраного', 'Restored to favorites'));
  };

  const toggleWatched = (id: string) => {
    setWatched((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      if (!exists) {
        const target = mergedCatalog.find((m) => m.id === id);
        setDiaryEntries((d) => [
          {
            itemId: id,
            date: new Date().toISOString().slice(0, 10),
            moodNote: target ? getMoodLabel(target.moods[0] ?? 'Comfort') : 'Evening',
            ratingNote: target?.rating ?? 8.0,
          },
          ...d.filter((entry) => entry.itemId !== id),
        ]);
      }
      setToast(
        exists
          ? t('Знято позначку «Переглянуто»', 'Unmarked as watched')
          : t('Позначено як переглянуте', 'Marked as watched')
      );
      return next;
    });
  };

  const toggleWatchingNow = (id: string) => {
    setWatchingNow((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      setToast(
        exists
          ? t('Прибрано з «Дивлюся зараз»', 'Removed from watching now')
          : t('Додано у «Дивлюся зараз»', 'Added to watching now')
      );
      return next;
    });
  };

  const toggleReminder = (id: string) => {
    setReminders((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      setToast(
        exists
          ? t('Нагадування знято', 'Reminder removed')
          : t('Нагадування про нові серії додано', 'Episode reminder set')
      );
      return next;
    });
  };

  const addToTimeCapsule = (item: MediaItem) => {
    setTimeCapsules((prev) => [
      {
        itemId: item.id,
        revisitAfter: t('Через 6 місяців', 'In 6 months'),
        note: t('Переглянути з новим поглядом', 'Revisit with a fresh lens'),
      },
      ...prev.filter((c) => c.itemId !== item.id),
    ]);
    setToast(t('Додано у капсулу часу', 'Added to time capsule'));
  };

  const setAftertaste = (id: string, rating: AftertasteRating) => {
    setAftertasteMap((prev) => ({ ...prev, [id]: rating }));
    setToast(t('Післясмак збережено', 'Aftertaste recorded'));
  };

  const openDuelWithCurrent = () => {
    const second =
      alternatives.find((a) => a.id !== pickedItem.id && hasValidPosterAndTrailer(a)) ??
      mergedCatalog.find((c) => c.id !== pickedItem.id && hasValidPosterAndTrailer(c)) ??
      pickedItem;
    setDuelPair([pickedItem, second]);
    setDuelOpen(true);
  };

  const startTournamentBracket = () => {
    const contenders = mergedCatalog
      .filter((m) => hasValidPosterAndTrailer(m) && !bannedIds.includes(m.id))
      .slice(0, 4);
    setActiveBracketRound(contenders);
    setToast(t('Турнір 4 стрічок розпочато', '4-title bracket started'));
  };

  const advanceBracketWinner = (winner: MediaItem) => {
    setPickedItem(winner);
    setActiveBracketRound((prev) => {
      if (prev.length <= 2) return [];
      const idx = prev.findIndex((i) => i.id === winner.id);
      const pairStart = idx % 2 === 0 ? idx : idx - 1;
      const otherPair = prev.filter((_, i) => i < pairStart || i > pairStart + 1);
      return [winner, ...otherPair.slice(0, 1)];
    });
    setToast(t(`Обрано: ${getTitle(winner)}`, `Selected: ${getTitle(winner)}`));
  };

  const getStrictFilterMatches = (f: FilterState, extraSkipped: string[] = skippedIds) => {
    const skipSet = new Set(extraSkipped);
    return mergedCatalog.filter((item) => {
      if (!hasValidPosterAndTrailer(item)) return false;
      if (bannedIds.includes(item.id) || (f.hideWatched && watched.includes(item.id))) return false;
      if (skipSet.has(item.id)) return false;
      if (f.format !== 'all' && item.type !== f.format) return false;
      if (f.genre !== 'Any' && !item.genres.includes(f.genre)) return false;
      if (f.excludeGenre !== 'None' && item.genres.includes(f.excludeGenre)) return false;
      if (f.mood !== 'Any' && !item.moods.includes(f.mood)) return false;
      if (item.rating < f.minRating) return false;
      if (item.year < f.minYear) return false;
      if (f.maxRuntime !== null && item.runtimeMinutes > f.maxRuntime) return false;
      return matchesSafetyAndStyle(item, f);
    });
  };

  const getPoolForFilters = (f: FilterState, extraSkipped: string[] = skippedIds) => {
    const strict = getStrictFilterMatches(f, extraSkipped);
    if (strict.length > 0) return strict;

    const skipSet = new Set(extraSkipped);
    const soft = mergedCatalog.filter((item) => {
      if (!hasValidPosterAndTrailer(item) || bannedIds.includes(item.id) || skipSet.has(item.id)) {
        return false;
      }
      if (f.format !== 'all' && item.type !== f.format) return false;
      if (f.genre !== 'Any' && !item.genres.includes(f.genre)) return false;
      if (f.excludeGenre !== 'None' && item.genres.includes(f.excludeGenre)) return false;
      if (f.mood !== 'Any' && !item.moods.includes(f.mood)) return false;
      return matchesSafetyAndStyle(item, f);
    });
    if (soft.length > 0) return soft;

    const genreOnly = mergedCatalog.filter(
      (item) =>
        hasValidPosterAndTrailer(item) &&
        !bannedIds.includes(item.id) &&
        !skipSet.has(item.id) &&
        (f.genre === 'Any' || item.genres.includes(f.genre)) &&
        (f.format === 'all' || item.type === f.format)
    );
    if (genreOnly.length > 0) return genreOnly;

    const fallback = mergedCatalog.filter(
      (item) => hasValidPosterAndTrailer(item) && !bannedIds.includes(item.id)
    );
    return fallback.length > 0 ? fallback : mergedCatalog;
  };

  const scoreItemForAdventure = (item: MediaItem, f: FilterState) => {
    const isFav = favorites.includes(item.id);
    const isWatched = watched.includes(item.id);
    const tasteBoost = aftertasteMap[item.id] === 'loved' ? 18 : 0;
    const isFamiliar = isFav || isWatched || item.rating >= 8.3;
    const isDiscovery = !isFav && !isWatched && item.rating < 8.3;

    let score = item.rating * 10 + tasteBoost;
    if (f.adventureLevel <= 35) {
      if (isFamiliar) score += 26;
      if (isDiscovery) score -= 8;
    } else if (f.adventureLevel >= 70) {
      if (isDiscovery) score += 28;
      if (isFav) score -= 12;
    } else if (!isWatched) {
      score += 10;
    }
    return score;
  };

  const applySelectedItem = (
    chosen: MediaItem,
    pool: MediaItem[],
    activeFilters: FilterState,
    surprise: boolean
  ) => {
    const reason = buildMatchReason(chosen, activeFilters, surprise);
    setPickedItem(chosen);
    setMoreActionsOpen(false);
    setMatchReason(reason.headline);
    setMatchDetailNote(reason.note);
    setHistory((prev) => [chosen, ...prev.filter((i) => i.id !== chosen.id)].slice(0, 8));

    const altPool = pool.filter((m) => m.id !== chosen.id);
    const extraPool = mergedCatalog.filter(
      (m) => hasValidPosterAndTrailer(m) && m.id !== chosen.id && !altPool.some((a) => a.id === m.id)
    );
    const alts = [...altPool, ...extraPool].slice(0, 3);
    setAlternatives(alts);
    setCompareIds([chosen.id, ...(alts[0] ? [alts[0].id] : [])]);
  };

  const findMovie = (surprise = false, overrideFilters?: FilterState) => {
    if (isSpinning) return;
    const activeFilters = overrideFilters ?? filters;
    const basePool = getPoolForFilters(activeFilters, skippedIds);

    const ranked = [...basePool].sort(
      (a, b) => scoreItemForAdventure(b, activeFilters) - scoreItemForAdventure(a, activeFilters)
    );
    const candidatePool = surprise
      ? basePool
      : ranked.slice(0, Math.min(ranked.length, Math.max(4, Math.ceil(ranked.length * 0.45))));

    const filteredCandidates = candidatePool.filter((m) => m.id !== pickedItem.id);
    const finalPool = filteredCandidates.length > 0 ? filteredCandidates : candidatePool;
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)] ?? pickedItem;

    if (reducedMotionPref || quietMode) {
      applySelectedItem(chosen, basePool, activeFilters, surprise);
      if (canPlaySound) playProjectorTick(true);
      return;
    }

    setIsSpinning(true);
    let ticks = 0;
    const maxTicks = 8;

    if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);
    spinTimerRef.current = window.setInterval(() => {
      ticks += 1;
      const preview = basePool[Math.floor(Math.random() * basePool.length)];
      if (preview) setPickedItem(preview);
      if (canPlaySound) playProjectorTick(false);

      if (ticks >= maxTicks) {
        if (spinTimerRef.current) {
          window.clearInterval(spinTimerRef.current);
          spinTimerRef.current = null;
        }
        applySelectedItem(chosen, basePool, activeFilters, surprise);
        setIsSpinning(false);
        if (canPlaySound) playProjectorTick(true);
      }
    }, 65);
  };

  const banMovie = (item: MediaItem) => {
    setBannedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    setToast(
      t(`«${getTitle(item)}» додано в анти-список`, `Added “${getTitle(item)}” to never-suggest`)
    );
    findMovie(false);
  };

  const skipCurrentItem = () => {
    const nextSkipped = skippedIds.includes(pickedItem.id)
      ? skippedIds
      : [...skippedIds, pickedItem.id];
    setLastRejectedItem(pickedItem);
    setSkippedIds(nextSkipped);
    setConsecutiveSkips((c) => c + 1);

    const nextPool = getPoolForFilters(filters, nextSkipped);
    const chosen = nextPool[Math.floor(Math.random() * nextPool.length)] ?? pickedItem;
    applySelectedItem(chosen, nextPool, filters, false);
    if (canPlaySound) playProjectorTick(false);
  };

  const undoLastSkip = () => {
    if (!lastRejectedItem) return;
    setSkippedIds((prev) => prev.filter((id) => id !== lastRejectedItem.id));
    applySelectedItem(lastRejectedItem, mergedCatalog, filters, false);
    setLastRejectedItem(null);
    setToast(t('Повернуто попередній варіант', 'Restored previous pick'));
  };

  const saveCurrentPreset = () => {
    const label =
      filters.genre !== 'Any'
        ? `${getGenreLabel(filters.genre)} · ${
            filters.mood !== 'Any' ? getMoodLabel(filters.mood) : t('Вечір', 'Evening')
          }`
        : t(`Пресет #${customPresets.length + 1}`, `Preset #${customPresets.length + 1}`);
    const newPreset: SavedRoulettePreset = {
      id: `preset-${Date.now()}`,
      name: label,
      filters: { ...filters },
    };
    setCustomPresets((prev) => [newPreset, ...prev].slice(0, 6));
    setToast(t(`Збережено пресет «${label}»`, `Saved preset “${label}”`));
  };

  const applyCustomPreset = (preset: SavedRoulettePreset) => {
    setFilters(preset.filters);
    setSkippedIds([]);
    findMovie(false, preset.filters);
    setToast(t(`Застосовано «${preset.name}»`, `Applied “${preset.name}”`));
  };

  const openDetail = (item: MediaItem, tab: DetailTab = 'overview') => {
    const validItem = hasValidPosterAndTrailer(item) ? item : INITIAL_PICK;
    setDetailItem(validItem);
    setDetailTab(tab);
    setTrailerOpen(false);
    navigateTo('detail');
  };

  const formatRuntime = (minutes: number, type: 'movie' | 'series') => {
    if (type === 'series') {
      return `${minutes} ${t('хв/серія', 'min/ep')}`;
    }
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} ${t('хв', 'm')}`;
    return m === 0 ? `${h}${t('год', 'h')}` : `${h}${t('год', 'h')} ${m}${t('хв', 'm')}`;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        setTrailerOpen(false);
        setDuelOpen(false);
        setMenuOpen(false);
        setRoomOpen(false);
        setIoModalOpen(false);
        return;
      }

      if (isTyping) return;

      if (e.code === 'Space' && page === 'home') {
        e.preventDefault();
        findMovie(false);
      } else if (e.key.toLowerCase() === 'b') {
        setBlindScreening((prev) => !prev);
      } else if (e.key.toLowerCase() === 'q') {
        setQuietMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeCol = CURATED_COLLECTIONS.find((c) => c.id === activeCollectionId);

    const list = mergedCatalog.filter((item) => {
      if (!hasValidPosterAndTrailer(item)) return false;
      if (hideWatchedInCatalog && watched.includes(item.id)) return false;
      if (catalogGenre !== 'Any' && !item.genres.includes(catalogGenre)) return false;
      if (activeCol && !activeCol.filter(item)) return false;
      if (selectedCreator && item.director !== selectedCreator && !item.cast.includes(selectedCreator)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.titleUk.toLowerCase().includes(q) ||
        item.director.toLowerCase().includes(q) ||
        item.cast.some((actor) => actor.toLowerCase().includes(q)) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        getAtmosphereTags(item, lang === 'uk')
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'year') return b.year - a.year;
      return getTitle(a).localeCompare(getTitle(b), lang === 'uk' ? 'uk' : 'en');
    });
  }, [
    mergedCatalog,
    searchQuery,
    catalogGenre,
    sortBy,
    hideWatchedInCatalog,
    watched,
    activeCollectionId,
    selectedCreator,
    lang,
  ]);

  const favoriteMovies = useMemo(() => {
    const base = mergedCatalog.filter(
      (item) => favorites.includes(item.id) && hasValidPosterAndTrailer(item)
    );
    if (activeFavTag === 'all') return base;
    return base.filter((item) => (favTags[item.id] ?? 'weekend') === activeFavTag);
  }, [mergedCatalog, favorites, favTags, activeFavTag]);

  const watchedMovies = useMemo(
    () =>
      mergedCatalog.filter(
        (item) => watched.includes(item.id) && hasValidPosterAndTrailer(item)
      ),
    [mergedCatalog, watched]
  );

  const watchingNowMovies = useMemo(
    () =>
      mergedCatalog.filter(
        (item) => watchingNow.includes(item.id) && hasValidPosterAndTrailer(item)
      ),
    [mergedCatalog, watchingNow]
  );

  const similarItems = useMemo(() => {
    const candidates = mergedCatalog.filter(
      (item) => item.id !== detailItem.id && hasValidPosterAndTrailer(item)
    );
    const scored = candidates.map((item) => {
      const sharedGenres = item.genres.filter((g) => detailItem.genres.includes(g));
      const sharedMoods = item.moods.filter((m) => detailItem.moods.includes(m));
      const sameType = item.type === detailItem.type ? 1 : 0;
      const score = sharedGenres.length * 3 + sharedMoods.length * 2 + sameType;

      const reasons: string[] = [];
      if (sharedGenres.length > 0) {
        reasons.push(
          t(
            `Спільний жанр: ${sharedGenres.map(getGenreLabel).join(', ')}`,
            `Shared genre: ${sharedGenres.join(', ')}`
          )
        );
      }
      if (sharedMoods.length > 0) {
        reasons.push(
          t(
            `Схожий настрій: ${sharedMoods.map(getMoodLabel).join(', ')}`,
            `Matching mood: ${sharedMoods.join(', ')}`
          )
        );
      }
      if (reasons.length === 0) {
        reasons.push(
          t(
            `Близький рейтинг (${item.rating.toFixed(1)}) та темп`,
            `Similar rating (${item.rating.toFixed(1)}) & pacing`
          )
        );
      }

      return { item, score, reason: reasons.join(' · ') };
    });

    return scored.sort((a, b) => b.score - a.score || b.item.rating - a.item.rating).slice(0, 4);
  }, [mergedCatalog, detailItem, lang]);

  const tasteInsights = useMemo(() => {
    const genreCounts: Record<string, number> = {};
    const watchedOrFavItems = mergedCatalog.filter(
      (c) => favorites.includes(c.id) || watched.includes(c.id)
    );
    watchedOrFavItems.forEach((item) => {
      item.genres.forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });

    const allRealGenres = GENRES.filter((g) => g !== 'Any');
    const blindSpotGenre = allRealGenres.find((g) => !genreCounts[g]) ?? 'Sci-Fi';
    const blindSpotStarter =
      mergedCatalog.find((c) => c.genres.includes(blindSpotGenre) && !watched.includes(c.id)) ??
      mergedCatalog[0];

    const totalMinutesWatched = watchedMovies.reduce((acc, m) => acc + m.runtimeMinutes, 0);
    const lovedCount = Object.values(aftertasteMap).filter((v) => v === 'loved').length;

    return {
      blindSpotGenre,
      blindSpotStarter,
      totalMinutesWatched,
      lovedCount,
    };
  }, [mergedCatalog, favorites, watched, watchedMovies, aftertasteMap]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (filters.format !== 'all') {
      chips.push({
        key: 'format',
        label:
          filters.format === 'movie'
            ? t('Формат: Фільм', 'Format: Film')
            : t('Формат: Серіал', 'Format: Series'),
        onClear: () => setFilters((f) => ({ ...f, format: 'all' })),
      });
    }
    if (filters.genre !== 'Any') {
      chips.push({
        key: 'genre',
        label: `${t('Жанр', 'Genre')}: ${getGenreLabel(filters.genre)}`,
        onClear: () => setFilters((f) => ({ ...f, genre: 'Any' })),
      });
    }
    if (filters.excludeGenre !== 'None') {
      chips.push({
        key: 'excludeGenre',
        label: `${t('Без', 'Exclude')}: ${getGenreLabel(filters.excludeGenre)}`,
        onClear: () => setFilters((f) => ({ ...f, excludeGenre: 'None' })),
      });
    }
    if (filters.mood !== 'Any') {
      chips.push({
        key: 'mood',
        label: `${t('Настрій', 'Mood')}: ${getMoodLabel(filters.mood)}`,
        onClear: () => setFilters((f) => ({ ...f, mood: 'Any' })),
      });
    }
    if (filters.maxRuntime !== null) {
      chips.push({
        key: 'maxRuntime',
        label: `${t('До', 'Up to')} ${filters.maxRuntime} ${t('хв', 'min')}`,
        onClear: () => setFilters((f) => ({ ...f, maxRuntime: null })),
      });
    }
    if (filters.minRating > 0) {
      chips.push({
        key: 'minRating',
        label: `${t('Рейтинг', 'Rating')} ≥ ${filters.minRating.toFixed(1)}`,
        onClear: () => setFilters((f) => ({ ...f, minRating: 0 })),
      });
    }
    if (filters.minYear > 1975) {
      chips.push({
        key: 'minYear',
        label: `${t('З року', 'From')} ${filters.minYear}`,
        onClear: () => setFilters((f) => ({ ...f, minYear: 1975 })),
      });
    }
    if (filters.pace !== 'any') {
      chips.push({
        key: 'pace',
        label: `${t('Темп', 'Pace')}: ${filters.pace}`,
        onClear: () => setFilters((f) => ({ ...f, pace: 'any' })),
      });
    }
    if (filters.noJumpScares) {
      chips.push({
        key: 'noJumpScares',
        label: t('Без різких скримерів', 'No jump scares'),
        onClear: () => setFilters((f) => ({ ...f, noJumpScares: false })),
      });
    }
    if (filters.noHeavyDrama) {
      chips.push({
        key: 'noHeavyDrama',
        label: t('Без важкої драми', 'No heavy drama'),
        onClear: () => setFilters((f) => ({ ...f, noHeavyDrama: false })),
      });
    }
    if (filters.lessDialogue) {
      chips.push({
        key: 'lessDialogue',
        label: t('Менше серійних діалогів', 'Less episodic talk'),
        onClear: () => setFilters((f) => ({ ...f, lessDialogue: false })),
      });
    }
    if (filters.bedtimeSafe) {
      chips.push({
        key: 'bedtimeSafe',
        label: t('Перед сном', 'Bedtime safe'),
        onClear: () => setFilters((f) => ({ ...f, bedtimeSafe: false })),
      });
    }
    if (filters.hideWatched) {
      chips.push({
        key: 'hideWatched',
        label: t('Без переглянутих', 'Hide watched'),
        onClear: () => setFilters((f) => ({ ...f, hideWatched: false })),
      });
    }
    return chips;
  }, [filters, lang]);

  const weekendMarathon = useMemo(
    () =>
      mergedCatalog
        .filter((c) => hasValidPosterAndTrailer(c) && !bannedIds.includes(c.id))
        .slice(0, 3),
    [mergedCatalog, bannedIds]
  );

  const exportStateJson = () => {
    const payload: BackupPayload = {
      favorites,
      favTags,
      notesMap,
      watched,
      watchingNow,
      bannedIds,
      customPresets,
      diaryEntries,
      timeCapsules,
      twoSentenceReviews,
      aftertasteMap,
    };
    setIoText(JSON.stringify(payload, null, 2));
    setIoModalOpen(true);
  };

  const importStateJson = () => {
    try {
      const parsed = JSON.parse(ioText) as Partial<BackupPayload>;
      if (Array.isArray(parsed.favorites)) {
        setFavorites(parsed.favorites.filter((x): x is string => typeof x === 'string'));
      }
      if (parsed.favTags && typeof parsed.favTags === 'object') setFavTags(parsed.favTags);
      if (parsed.notesMap && typeof parsed.notesMap === 'object') setNotesMap(parsed.notesMap);
      if (Array.isArray(parsed.watched)) {
        setWatched(parsed.watched.filter((x): x is string => typeof x === 'string'));
      }
      if (Array.isArray(parsed.watchingNow)) {
        setWatchingNow(parsed.watchingNow.filter((x): x is string => typeof x === 'string'));
      }
      if (Array.isArray(parsed.bannedIds)) {
        setBannedIds(parsed.bannedIds.filter((x): x is string => typeof x === 'string'));
      }
      if (Array.isArray(parsed.customPresets)) setCustomPresets(parsed.customPresets);
      if (Array.isArray(parsed.diaryEntries)) setDiaryEntries(parsed.diaryEntries);
      if (Array.isArray(parsed.timeCapsules)) setTimeCapsules(parsed.timeCapsules);
      if (parsed.twoSentenceReviews && typeof parsed.twoSentenceReviews === 'object') {
        setTwoSentenceReviews(parsed.twoSentenceReviews);
      }
      if (parsed.aftertasteMap && typeof parsed.aftertasteMap === 'object') {
        setAftertasteMap(parsed.aftertasteMap);
      }
      setIoModalOpen(false);
      setToast(t('Дані імпортовано', 'Data imported'));
    } catch {
      setToast(t('Некоректний JSON', 'Invalid JSON'));
    }
  };

  const toggleMatchGenre = (
    genre: string,
    current: string[],
    setter: (next: string[]) => void
  ) => {
    if (current.includes(genre)) {
      if (current.length === 1) return;
      setter(current.filter((g) => g !== genre));
    } else {
      setter([...current, genre]);
    }
  };

  const runMovieMatch = () => {
    const pool = mergedCatalog.filter(
      (item) => hasValidPosterAndTrailer(item) && !bannedIds.includes(item.id)
    );
    const scored = pool.map((item) => {
      const aMatch = item.genres.filter((g) => userAGenres.includes(g)).length;
      const bMatch = item.genres.filter((g) => userBGenres.includes(g)).length;
      let total = 0;
      if (compromiseMode === 'balanced') {
        total = (aMatch + bMatch) * 12 + (aMatch > 0 && bMatch > 0 ? 15 : 0) + item.rating;
      } else if (compromiseMode === 'viewerA') {
        total = aMatch * 18 + bMatch * 4 + item.rating;
      } else {
        total = bMatch * 18 + aMatch * 4 + item.rating;
      }
      return { item, total };
    });

    scored.sort((a, b) => b.total - a.total);
    const topSlice = scored.slice(0, Math.min(3, scored.length));
    const poolSlice = topSlice.filter((entry) => entry.item.id !== matchedItem?.id);
    const chosen = poolSlice.length > 0 ? poolSlice : topSlice;
    const pick = chosen[Math.floor(Math.random() * chosen.length)]?.item ?? mergedCatalog[0];
    setMatchedItem(pick);
  };

  const compatibilityScore = useMemo(() => {
    const shared = userAGenres.filter((g) => userBGenres.includes(g)).length;
    const union = new Set([...userAGenres, ...userBGenres]).size || 1;
    return Math.min(98, Math.max(42, Math.round(45 + (shared / union) * 53)));
  }, [userAGenres, userBGenres]);

  const comparePartner = useMemo(() => {
    const id2 = compareIds[1];
    return (
      mergedCatalog.find((m) => m.id === id2 && m.id !== pickedItem.id) ??
      alternatives.find((a) => a.id !== pickedItem.id) ??
      mergedCatalog.find((m) => m.id !== pickedItem.id) ??
      pickedItem
    );
  }, [compareIds, mergedCatalog, pickedItem, alternatives]);

  const embedUrl = useMemo(
    () => getYouTubeEmbedUrl(pickedItem.trailerUrl),
    [pickedItem.trailerUrl]
  );

  const detailEmbedUrl = useMemo(
    () => getYouTubeEmbedUrl(detailItem.trailerUrl),
    [detailItem.trailerUrl]
  );

  const pageShellClass = darkMode
    ? 'min-h-screen bg-[#0B0A09] text-[#F6F2EA] selection:bg-[#D4A36A]/25 selection:text-[#F6F2EA]'
    : `min-h-screen ${PAPER_TINT_CLASSES[paperTint].lightBg} text-[#161412] selection:bg-[#9E6E36]/20 selection:text-[#161412]`;

  const navItems: { id: Page; labelUk: string; labelEn: string; icon: typeof HomeIcon }[] = [
    { id: 'home', labelUk: 'Головна', labelEn: 'Home', icon: HomeIcon },
    { id: 'catalog', labelUk: 'Каталог', labelEn: 'Catalog', icon: Film },
    { id: 'match', labelUk: 'На двох', labelEn: 'Match', icon: Users },
    { id: 'favorites', labelUk: 'Обране', labelEn: 'Saved', icon: Heart },
    { id: 'settings', labelUk: 'Налаштування', labelEn: 'Settings', icon: SettingsIcon },
  ];

  const renderHomePage = () => (
    <div className="relative space-y-24 pb-24">
      {/* Idea 4: Quiet ambient glow matching the picked title's atmosphere */}
      {!quietMode && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 75% 22%, ${pickedItem.colors[0]}26 0%, transparent 60%)`,
          }}
          className="pointer-events-none fixed inset-0 z-0 transition-all duration-1000"
        />
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-6 pt-12 sm:px-10 sm:pt-16">
        <SpotlightStage
          triggerKey={`${page}-${pickedItem.id}`}
          intensity={motionIntensity}
          accentHex={accentHex}
        >
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-8 lg:col-span-7">
              <div className="space-y-4">
                <p style={{ color: accentHex }} className="text-[11px] uppercase tracking-[0.28em]">
                  {t('Кураторський підбір на вечір', 'Curated evening cinema')}
                </p>
                <h1 className="font-editorial text-4xl font-normal leading-[1.08] tracking-[-0.02em] sm:text-6xl">
                  {t(
                    'Один вибір замість сорока хвилин гортання',
                    'One considered pick instead of endless scrolling'
                  )}
                </h1>
                <p className={`max-w-xl text-base leading-relaxed sm:text-lg ${mutedTextClass}`}>
                  {t(
                    'Відфільтруйте фільми й серіали за настроєм, тривалістю та ритмом вечора — або довіртеся випадку.',
                    'Filter films and series by mood, runtime, and evening rhythm — or let chance decide.'
                  )}
                </p>
              </div>

              {/* Idea 39: Quick evening club role check */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`inline-flex items-center gap-1.5 ${mutedTextClass}`}>
                  <HelpCircle style={{ color: accentHex }} className="h-3.5 w-3.5" />
                  {t('Хто ви сьогодні в кіноклубі?', 'Tonight’s club role:')}
                </span>
                {(
                  [
                    { id: 'curator', uk: 'Куратор темпу', en: 'Pace Curator' },
                    { id: 'explorer', uk: 'Шукач відкриттів', en: 'Mood Explorer' },
                    { id: 'cozy', uk: 'Хранитель затишку', en: 'Cozy Keeper' },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setQuizAnswer(t(role.uk, role.en));
                      if (role.id === 'explorer') {
                        setFilters((f) => ({ ...f, adventureLevel: 75 }));
                      } else if (role.id === 'cozy') {
                        setFilters((f) => ({ ...f, mood: 'Comfort', bedtimeSafe: true }));
                      } else {
                        setFilters((f) => ({ ...f, pace: 'slow-burn' }));
                      }
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1 transition ${
                      quizAnswer === t(role.uk, role.en) ? activePillClass : controlClass
                    }`}
                  >
                    {t(role.uk, role.en)}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => findMovie(false)}
                  className={primaryCtaClass}
                >
                  <Shuffle className="h-4 w-4" />
                  <span>{t('Підібрати на вечір', 'Pick for tonight')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => findMovie(true)}
                  className={secondaryBtnClass}
                >
                  <Sparkles style={{ color: accentHex }} className="h-4 w-4" />
                  <span>{t('Здивуй мене', 'Surprise me')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('catalog')}
                  className={secondaryBtnClass}
                >
                  <Film className="h-4 w-4" />
                  <span>
                    {t(
                      `Відкрити каталог (${mergedCatalog.length})`,
                      `Browse catalog (${mergedCatalog.length})`
                    )}
                  </span>
                </button>
              </div>

              <div className={`flex flex-wrap gap-3 border-t pt-6 ${hairlineClass}`}>
                <MetricPill label={t('У каталозі', 'In catalog')} value={mergedCatalog.length} />
                <MetricPill label={t('Збережено', 'Saved')} value={favorites.length} />
                <MetricPill label={t('Переглянуто', 'Watched')} value={watched.length} />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="mx-auto max-w-[380px]">
                <LivingPosterSurface
                  item={pickedItem}
                  darkMode={darkMode}
                  accentHex={accentHex}
                  className="aspect-[2/3] w-full"
                  showMetaBadges
                  blindMode={blindScreening}
                  enable3D={!reducedMotionPref && motionIntensity === 'expressive'}
                  livingZoom={!reducedMotionPref && !quietMode}
                />
                <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                  <span className={`truncate font-medium ${mutedTextClass}`}>
                    {blindScreening
                      ? t('Сліпий режим увімкнено', 'Blind mode active')
                      : getTitle(pickedItem)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openDetail(pickedItem)}
                    style={{ color: accentHex }}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium transition hover:underline"
                  >
                    <span>{t('Деталі', 'Details')}</span>
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </SpotlightStage>
      </div>

      {/* Section 2: Interactive Selector & 3-Card Anti-Burnout Spotlight (Idea 3, 22) */}
      <section ref={pickerSectionRef} className="relative z-10 mx-auto max-w-7xl space-y-8 px-6 sm:px-10">
        <SectionHeader
          eyebrow={t('Інтерактивний підбір', 'Interactive selector')}
          title={t('Налаштуйте вечір під себе', 'Shape the evening')}
          subtitle={t(
            'Оберіть формат, жанр, настрій та обмеження за часом — картка оновиться миттєво.',
            'Choose format, genre, mood, and time limits — your recommendation updates right away.'
          )}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className={secondaryBtnClass}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {showAdvancedFilters
                  ? t('Сховати контекст і умови', 'Hide context & conditions')
                  : t('Контекст, погода й умови', 'Context, weather & rules')}
              </span>
              {showAdvancedFilters ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          }
        />

        <RichMinimalCard className="space-y-6 p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <span className={`block text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}>
                {t('Формат', 'Format')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', uk: 'Усе', en: 'All' },
                    { id: 'movie', uk: 'Фільми', en: 'Films' },
                    { id: 'series', uk: 'Серіали', en: 'Series' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, format: opt.id }))}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                      filters.format === opt.id ? activePillClass : controlClass
                    }`}
                  >
                    {t(opt.uk, opt.en)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="picker-genre"
                className={`block text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}
              >
                {t('Жанр', 'Genre')}
              </label>
              <select
                id="picker-genre"
                value={filters.genre}
                onChange={(e) => setFilters((f) => ({ ...f, genre: e.target.value }))}
                className={`w-full px-3 py-2 text-sm outline-none ${controlClass}`}
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {getGenreLabel(g)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="picker-mood"
                className={`block text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}
              >
                {t('Настрій', 'Mood')}
              </label>
              <select
                id="picker-mood"
                value={filters.mood}
                onChange={(e) => setFilters((f) => ({ ...f, mood: e.target.value }))}
                className={`w-full px-3 py-2 text-sm outline-none ${controlClass}`}
              >
                <option value="Any">{t('Будь-який настрій', 'Any mood')}</option>
                {MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {getMoodLabel(m.id)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="picker-runtime"
                className={`block text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}
              >
                {t('Тривалість', 'Runtime limit')}
              </label>
              <select
                id="picker-runtime"
                value={filters.maxRuntime ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    maxRuntime: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                className={`w-full px-3 py-2 text-sm outline-none ${controlClass}`}
              >
                <option value="">{t('Без обмежень', 'Any runtime')}</option>
                <option value="105">{t('До 105 хв', 'Up to 105m')}</option>
                <option value="130">{t('До 130 хв', 'Up to 130m')}</option>
                <option value="160">{t('До 160 хв', 'Up to 160m')}</option>
              </select>
            </div>
          </div>

          {/* Quick mood & evening presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}>
              {t('Швидкі сценарії:', 'Quick vibes:')}
            </span>
            {(
              [
                {
                  id: 'light-90',
                  uk: 'До 1.5 год без напруги',
                  en: 'Under 90m & light',
                  apply: () =>
                    setFilters((f) => ({
                      ...f,
                      format: 'movie',
                      maxRuntime: 105,
                      noJumpScares: true,
                      bedtimeSafe: true,
                    })),
                },
                {
                  id: 'twist-thriller',
                  uk: 'Гострий сюжет / напруга',
                  en: 'Tense & gripping',
                  apply: () =>
                    setFilters((f) => ({
                      ...f,
                      mood: 'Tense',
                      pace: 'high-voltage',
                      minRating: 7.8,
                    })),
                },
                {
                  id: 'cozy-evening',
                  uk: 'Теплий вечір під плед',
                  en: 'Warm cozy night',
                  apply: () =>
                    setFilters((f) => ({
                      ...f,
                      mood: 'Comfort',
                      noJumpScares: true,
                      minRating: 7.5,
                    })),
                },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  preset.apply();
                  setConsecutiveSkips(0);
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${controlClass}`}
              >
                {t(preset.uk, preset.en)}
              </button>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={mutedTextClass}>{t('Мін. рейтинг', 'Min rating')}</span>
                <span style={{ color: accentHex }} className="tabular-nums font-medium">
                  {filters.minRating.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={9}
                step={0.5}
                value={filters.minRating}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, minRating: Number(e.target.value) }))
                }
                style={{
                  accentColor: accentHex,
                  background: `linear-gradient(to right, ${accentHex} ${
                    (filters.minRating / 9) * 100
                  }%, ${darkMode ? 'rgba(246,242,234,0.14)' : 'rgba(22,20,18,0.14)'} ${
                    (filters.minRating / 9) * 100
                  }%)`,
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={mutedTextClass}>{t('Рік виходу від', 'Released from')}</span>
                <span style={{ color: accentHex }} className="tabular-nums font-medium">
                  {filters.minYear}
                </span>
              </div>
              <input
                type="range"
                min={1975}
                max={2025}
                step={1}
                value={filters.minYear}
                onChange={(e) => setFilters((f) => ({ ...f, minYear: Number(e.target.value) }))}
                style={{
                  accentColor: accentHex,
                  background: `linear-gradient(to right, ${accentHex} ${
                    ((filters.minYear - 1975) / (2025 - 1975)) * 100
                  }%, ${darkMode ? 'rgba(246,242,234,0.14)' : 'rgba(22,20,18,0.14)'} ${
                    ((filters.minYear - 1975) / (2025 - 1975)) * 100
                  }%)`,
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={mutedTextClass}>{t('Авантюрність вибору', 'Discovery balance')}</span>
                <span style={{ color: accentHex }} className="tabular-nums font-medium">
                  {filters.adventureLevel}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={filters.adventureLevel}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, adventureLevel: Number(e.target.value) }))
                }
                style={{
                  accentColor: accentHex,
                  background: `linear-gradient(to right, ${accentHex} ${filters.adventureLevel}%, ${
                    darkMode ? 'rgba(246,242,234,0.14)' : 'rgba(22,20,18,0.14)'
                  } ${filters.adventureLevel}%)`,
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
              />
            </div>
          </div>

          {/* Expandable Context Controls: Weather, Day, Energy, Decade, Platform, Status (Ideas 2, 9, 16, 17, 19, 37) */}
          {showAdvancedFilters && (
            <div className={`grid gap-5 border-t pt-5 md:grid-cols-2 lg:grid-cols-4 ${hairlineClass}`}>
              <div className="space-y-1.5">
                <label className={`inline-flex items-center gap-1.5 text-xs ${mutedTextClass}`}>
                  <CloudSun className="h-3.5 w-3.5" />
                  {t('Погода за вікном', 'Weather mood')}
                </label>
                <select
                  value={filters.weather}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, weather: e.target.value as WeatherContext }))
                  }
                  className={`w-full px-3 py-1.5 text-xs outline-none ${controlClass}`}
                >
                  <option value="any">{t('Будь-яка', 'Any weather')}</option>
                  <option value="rainy">{t('Дощовий вечір', 'Rainy night')}</option>
                  <option value="cold">{t('Холодний вечір', 'Cold evening')}</option>
                  <option value="clear">{t('Ясно / свіжо', 'Clear & crisp')}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={`inline-flex items-center gap-1.5 text-xs ${mutedTextClass}`}>
                  <Calendar className="h-3.5 w-3.5" />
                  {t('День та сценарій', 'Day & setting')}
                </label>
                <select
                  value={filters.dayType}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, dayType: e.target.value as DayContext }))
                  }
                  className={`w-full px-3 py-1.5 text-xs outline-none ${controlClass}`}
                >
                  <option value="any">{t('Будь-який день', 'Any day')}</option>
                  <option value="weekday">{t('Будній вечір', 'Weeknight')}</option>
                  <option value="weekend">{t('Вихідні', 'Weekend')}</option>
                  <option value="travel">{t('У дорозі', 'On the move')}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={`inline-flex items-center gap-1.5 text-xs ${mutedTextClass}`}>
                  <Zap className="h-3.5 w-3.5" />
                  {t('Рівень енергії', 'Viewer energy')}
                </label>
                <select
                  value={filters.energy}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, energy: e.target.value as EnergyContext }))
                  }
                  className={`w-full px-3 py-1.5 text-xs outline-none ${controlClass}`}
                >
                  <option value="any">{t('Нейтральний', 'Balanced')}</option>
                  <option value="focused">{t('Готовий зосередитися', 'Focused & deep')}</option>
                  <option value="background">{t('М’який затишок', 'Gentle comfort')}</option>
                  <option value="tense-start">{t('Напруга з перших хвилин', 'Instant tension')}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={`inline-flex items-center gap-1.5 text-xs ${mutedTextClass}`}>
                  <Globe className="h-3.5 w-3.5" />
                  {t('Десятиліття / Платформа', 'Decade / Platform')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={filters.decadeFilter}
                    onChange={(e) => setFilters((f) => ({ ...f, decadeFilter: e.target.value }))}
                    className={`w-full px-2 py-1.5 text-xs outline-none ${controlClass}`}
                  >
                    <option value="Any">{t('Усі роки', 'All decades')}</option>
                    <option value="1990">1990s</option>
                    <option value="2000">2000s</option>
                    <option value="2010">2010s</option>
                    <option value="2020">2020s</option>
                  </select>
                  <select
                    value={filters.platformPref}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        platformPref: e.target.value as PlatformPreference,
                      }))
                    }
                    className={`w-full px-2 py-1.5 text-xs outline-none ${controlClass}`}
                  >
                    <option value="any">{t('Усі сервіси', 'All platforms')}</option>
                    <option value="Sweet.tv">Sweet.tv</option>
                    <option value="Megogo">Megogo</option>
                    <option value="Netflix">Netflix</option>
                    <option value="Takflix">Takflix</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'noJumpScares', uk: 'Без скримерів', en: 'No jump scares' },
                { key: 'noHeavyDrama', uk: 'Без важкої драми', en: 'No heavy drama' },
                { key: 'lessDialogue', uk: 'Менше серійних діалогів', en: 'Less episodic talk' },
                { key: 'bedtimeSafe', uk: 'Перед сном', en: 'Bedtime safe' },
                { key: 'hideWatched', uk: 'Приховати переглянуті', en: 'Hide watched' },
                { key: 'onlyUnfinished', uk: 'Завершити розпочате', en: 'Unfinished only' },
                { key: 'onlyNewReleases', uk: 'Новіші (2018+)', en: 'Newer (2018+)' },
              ] as const
            ).map((flag) => {
              const active = filters[flag.key];
              return (
                <button
                  key={flag.key}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, [flag.key]: !f[flag.key] }))}
                  className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs transition ${
                    active ? activePillClass : controlClass
                  }`}
                >
                  {t(flag.uk, flag.en)}
                </button>
              );
            })}
          </div>

          {activeFilterChips.length > 0 && (
            <div className={`flex flex-wrap items-center gap-2 border-t pt-4 ${hairlineClass}`}>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${controlClass}`}
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setSkippedIds([]);
                }}
                style={{ color: accentHex }}
                className="cursor-pointer text-xs underline underline-offset-4"
              >
                {t('Скинути все', 'Reset all')}
              </button>
            </div>
          )}

          {customPresets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs ${mutedTextClass}`}>{t('Плейлисти:', 'Presets:')}</span>
              {customPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyCustomPreset(p)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${controlClass}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          <div className={`grid items-start gap-8 border-t pt-6 lg:grid-cols-12 ${hairlineClass}`}>
            <div className="lg:col-span-4">
              <LivingPosterSurface
                item={pickedItem}
                darkMode={darkMode}
                accentHex={accentHex}
                className="aspect-[2/3] w-full"
                showMetaBadges
                blindMode={blindScreening}
                enable3D={!reducedMotionPref && motionIntensity === 'expressive'}
                livingZoom={!reducedMotionPref && !quietMode}
              />
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    style={{ color: accentHex }}
                    className={`rounded-full border px-2.5 py-0.5 uppercase tracking-[0.14em] ${hairlineClass}`}
                  >
                    {pickedItem.type === 'series'
                      ? t('Серіал', 'Series')
                      : t('Фільм', 'Film')}
                  </span>
                  <span className={mutedTextClass}>{pickedItem.year}</span>
                  <span className={mutedTextClass}>·</span>
                  <span className={mutedTextClass}>
                    {formatRuntime(pickedItem.runtimeMinutes, pickedItem.type)}
                  </span>
                  <span className={mutedTextClass}>·</span>
                  <span style={{ color: accentHex }} className="font-medium">
                    ★ {pickedItem.rating.toFixed(1)}
                  </span>
                </div>

                <h3 className="font-editorial text-3xl font-normal sm:text-4xl">
                  {blindScreening ? t('Таємний вибір вечора', 'Mystery Pick') : getTitle(pickedItem)}
                </h3>

                <p className={`text-sm ${mutedTextClass}`}>
                  {pickedItem.genres.map(getGenreLabel).join(' · ')} —{' '}
                  {t('Режисер:', 'Dir.')}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCreator(pickedItem.director);
                      navigateTo('catalog');
                    }}
                    className="cursor-pointer underline decoration-dotted underline-offset-4 hover:opacity-80"
                  >
                    {pickedItem.director}
                  </button>
                </p>

                {/* Idea 13: Atmosphere & trope tags */}
                {!blindScreening && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {getAtmosphereTags(pickedItem, lang === 'uk').map((tag) => (
                      <span
                        key={tag}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] ${hairlineClass} ${mutedTextClass}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {(matchReason || matchDetailNote) && (
                <div
                  className={`rounded-[10px] border p-4 ${hairlineClass} ${
                    darkMode ? 'bg-[#12100E]' : 'bg-[#F2EDE4]'
                  }`}
                >
                  {matchReason && <p className="text-sm font-medium">{matchReason}</p>}
                  {matchDetailNote && (
                    <p className={`mt-1 text-xs leading-relaxed ${mutedTextClass}`}>
                      {matchDetailNote}
                    </p>
                  )}
                </div>
              )}

              <p className="text-base leading-relaxed">
                {blindScreening
                  ? t(
                      'Опис приховано до моменту відкриття картки. Натисніть «Деталі» або оберіть іншу стрічку.',
                      'Synopsis hidden until revealed. Open details or cycle to another pick.'
                    )
                  : getSynopsis(pickedItem)}
              </p>

              <p className={`text-sm italic ${mutedTextClass}`}>
                “
                {blindScreening
                  ? t('Атмосферний вибір на вечір', 'Atmospheric pick for tonight')
                  : getWhyWatch(pickedItem)}
                ”
              </p>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConsecutiveSkips(0);
                      findMovie(false);
                    }}
                    disabled={isSpinning}
                    className={primaryCtaClass}
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>
                      {isSpinning
                        ? t('Підбираємо...', 'Selecting...')
                        : t('Ще варіант', 'Next pick')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(pickedItem.id)}
                    className={secondaryBtnClass}
                  >
                    <Heart
                      style={{
                        color: favorites.includes(pickedItem.id) ? accentHex : undefined,
                        fill: favorites.includes(pickedItem.id) ? accentHex : 'none',
                      }}
                      className="h-4 w-4"
                    />
                    <span>
                      {favorites.includes(pickedItem.id)
                        ? t('В обраному', 'Saved')
                        : t('В обране', 'Save')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDetail(pickedItem)}
                    className={secondaryBtnClass}
                  >
                    <Info className="h-4 w-4" />
                    <span>{t('Деталі й трейлер', 'Details & trailer')}</span>
                  </button>

                  <button type="button" onClick={skipCurrentItem} className={secondaryBtnClass}>
                    <SkipForward className="h-4 w-4" />
                    <span>{t('Пропустити', 'Skip')}</span>
                  </button>

                  {lastRejectedItem && (
                    <button type="button" onClick={undoLastSkip} className={secondaryBtnClass}>
                      <RotateCcw className="h-4 w-4" />
                      <span>{t('Повернути', 'Undo')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMoreActionsOpen((m) => !m)}
                    className={secondaryBtnClass}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>{moreActionsOpen ? t('Менше дій', 'Less') : t('Ще дії', 'More')}</span>
                  </button>
                </div>

                {moreActionsOpen && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={openDuelWithCurrent} className={secondaryBtnClass}>
                      <Swords className="h-4 w-4" />
                      <span>{t('Дуель варіантів', 'Duel picks')}</span>
                    </button>

                    <button type="button" onClick={saveCurrentPreset} className={secondaryBtnClass}>
                      <BookmarkCheck className="h-4 w-4" />
                      <span>{t('Зберегти пресет', 'Save preset')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => banMovie(pickedItem)}
                      className={secondaryBtnClass}
                    >
                      <Ban className="h-4 w-4" />
                      <span>{t('Не пропонувати', 'Never suggest')}</span>
                    </button>
                  </div>
                )}

                {consecutiveSkips >= 3 && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-4 py-2.5 text-xs ${hairlineClass} ${
                      darkMode ? 'bg-[#161310]' : 'bg-[#F2EDE4]'
                    }`}
                  >
                    <span className={mutedTextClass}>
                      {t(
                        'Пропущено кілька варіантів поспіль — спробувати ширший або свіжіший вибір?',
                        'Skipped a few picks in a row — try a broader or fresher match?'
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConsecutiveSkips(0);
                        setSkippedIds([]);
                        findMovie(true);
                      }}
                      style={{ color: accentHex }}
                      className="cursor-pointer font-medium underline underline-offset-4"
                    >
                      {t('Свіжий підбір', 'Fresh surprise')}
                    </button>
                  </div>
                )}
              </div>

              {/* Idea 3 & 14: Up to 3 calm alternatives + side-by-side comparison */}
              {!blindScreening && alternatives.length > 0 && (
                <div className={`space-y-3 border-t pt-5 ${hairlineClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[11px] uppercase tracking-[0.2em] ${mutedTextClass}`}>
                      {t('Ще до 3 варіантів без зайвого скролу', 'Up to 3 calm alternatives')}
                    </span>
                    <span className={`text-xs ${mutedTextClass}`}>
                      <GitCompare className="mr-1 inline h-3.5 w-3.5" />
                      {t('Порівняння з поточним:', 'Compare with current:')}{' '}
                      <strong className={darkMode ? 'text-[#F6F2EA]' : 'text-[#161412]'}>
                        {getTitle(pickedItem)}
                      </strong>{' '}
                      ({formatRuntime(pickedItem.runtimeMinutes, pickedItem.type)}) vs{' '}
                      <strong className={darkMode ? 'text-[#F6F2EA]' : 'text-[#161412]'}>
                        {getTitle(comparePartner)}
                      </strong>{' '}
                      ({formatRuntime(comparePartner.runtimeMinutes, comparePartner.type)})
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {alternatives.slice(0, 3).map((alt) => (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => {
                          setPickedItem(alt);
                          setCompareIds([alt.id, pickedItem.id]);
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-3.5 py-2.5 text-left text-xs transition ${
                          comparePartner.id === alt.id
                            ? darkMode
                              ? 'border-[#D4A36A]/55 bg-[#1B1713]'
                              : 'border-[#9E6E36]/55 bg-[#F2EDE4]'
                            : controlClass
                        }`}
                      >
                        <span className="truncate font-medium">{getTitle(alt)}</span>
                        <span style={{ color: accentHex }} className="tabular-nums shrink-0">
                          ★ {alt.rating.toFixed(1)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </RichMinimalCard>
      </section>

      {/* Section 3: Curated Collections, Double Feature & Tournament Bracket (Ideas 8, 22) */}
      <section className="relative z-10 mx-auto max-w-7xl space-y-8 px-6 sm:px-10">
        <SectionHeader
          eyebrow={t('Колекції, дует та турнір', 'Collections, double feature & bracket')}
          title={t('Готові сценарії вечора', 'Curated evening tracks')}
          rightSlot={
            <button type="button" onClick={startTournamentBracket} className={secondaryBtnClass}>
              <Trophy style={{ color: accentHex }} className="h-3.5 w-3.5" />
              <span>{t('Турнір на виліт (4)', '4-title bracket')}</span>
            </button>
          }
        />

        {activeBracketRound.length > 0 && (
          <RichMinimalCard className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                {t('Турнір вечора — оберіть переможця раунду', 'Evening bracket — pick round winner')}
              </p>
              <button
                type="button"
                onClick={() => setActiveBracketRound([])}
                className={`cursor-pointer text-xs ${mutedTextClass}`}
              >
                {t('Закрити', 'Close')}
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {activeBracketRound.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => advanceBracketWinner(item)}
                  className={`cursor-pointer rounded-[8px] border p-4 text-left transition ${controlClass}`}
                >
                  <p className="font-editorial text-lg">{getTitle(item)}</p>
                  <p className={`mt-1 text-xs ${mutedTextClass}`}>
                    {item.year} · ★ {item.rating.toFixed(1)}
                  </p>
                </button>
              ))}
            </div>
          </RichMinimalCard>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          {CURATED_COLLECTIONS.map((col) => (
            <RichMinimalCard key={col.id} className="flex flex-col justify-between p-6">
              <div className="space-y-2">
                <p style={{ color: accentHex }} className="text-[11px] uppercase tracking-[0.2em]">
                  {t('Добірка', 'Collection')}
                </p>
                <h3 className="font-editorial text-2xl font-normal">
                  {lang === 'uk' ? col.titleUk : col.titleEn}
                </h3>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                  {lang === 'uk' ? col.descUk : col.descEn}
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollectionId(col.id);
                    navigateTo('catalog');
                  }}
                  className={secondaryBtnClass}
                >
                  <span>{t('Переглянути добірку', 'Open collection')}</span>
                </button>
              </div>
            </RichMinimalCard>
          ))}
        </div>

        {/* Idea 8: Double feature pairing */}
        <RichMinimalCard className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-1">
            <p style={{ color: accentHex }} className="text-[11px] uppercase tracking-[0.2em]">
              {t('Подвійний сеанс (Double Feature)', 'Double Feature')}
            </p>
            <h3 className="font-editorial text-2xl font-normal">
              {t('Головна стрічка + м’який фінал:', 'Main feature + soft epilogue:')}{' '}
              {getTitle(pickedItem)} → {getTitle(comparePartner)}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => openDetail(comparePartner)}
            className={secondaryBtnClass}
          >
            <span>{t('Відкрити фінал', 'Open second pick')}</span>
          </button>
        </RichMinimalCard>

        <RichMinimalCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p style={{ color: accentHex }} className="text-[11px] uppercase tracking-[0.2em]">
                {t('Марафон вікенду', 'Weekend trio')}
              </p>
              <h3 className="font-editorial text-2xl font-normal">
                {t('Три стрічки на вихідні', 'Three picks for the weekend')}
              </h3>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {weekendMarathon.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openDetail(item)}
                className={`flex cursor-pointer items-center gap-4 rounded-[8px] border p-3 text-left transition ${controlClass}`}
              >
                <img
                  src={item.posterUrl}
                  alt={getTitle(item)}
                  className="h-20 w-14 shrink-0 rounded-[6px] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{getTitle(item)}</p>
                  <p className={`text-xs ${mutedTextClass}`}>
                    {item.year} · ★ {item.rating.toFixed(1)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </RichMinimalCard>
      </section>

      {/* Section 4: Taste Radar & Weekly Digest (Ideas 10, 30, 36, 40) */}
      <section className="relative z-10 mx-auto max-w-7xl space-y-6 px-6 sm:px-10">
        <SectionHeader
          eyebrow={t('Аналітика смаку та підсумки', 'Taste radar & summary')}
          title={t('Жанр, до якого варто зазирнути', 'A genre worth exploring')}
        />
        <RichMinimalCard className="flex flex-wrap items-center justify-between gap-6 p-6">
          <div className="space-y-1.5">
            <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
              {getGenreLabel(tasteInsights.blindSpotGenre)} ·{' '}
              {t('Переглянуто:', 'Watched time:')}{' '}
              {Math.round(tasteInsights.totalMinutesWatched / 60)} {t('год', 'h')} ·{' '}
              {t('Улюблених:', 'Loved:')} {tasteInsights.lovedCount}
            </p>
            <h3 className="font-editorial text-2xl font-normal">
              {t('Спробуйте почати з:', 'Start with:')}{' '}
              {tasteInsights.blindSpotStarter ? getTitle(tasteInsights.blindSpotStarter) : ''}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDigestSubscribed((d) => !d);
                setToast(
                  !digestSubscribed
                    ? t('Тижневий дайджест активовано', 'Weekly digest enabled')
                    : t('Дайджест призупинено', 'Digest paused')
                );
              }}
              className={secondaryBtnClass}
            >
              <Mail className="h-4 w-4" />
              <span>
                {digestSubscribed
                  ? t('Дайджест активний', 'Digest on')
                  : t('Тижневий дайджест', 'Weekly digest')}
              </span>
            </button>
            {tasteInsights.blindSpotStarter && (
              <button
                type="button"
                onClick={() => openDetail(tasteInsights.blindSpotStarter)}
                className={primaryCtaClass}
              >
                <span>{t('Відкрити картку', 'Open title')}</span>
              </button>
            )}
          </div>
        </RichMinimalCard>
      </section>
    </div>
  );

  const renderCatalogPage = () => (
    <div className="mx-auto max-w-7xl space-y-8 px-6 pb-24 pt-10 sm:px-10">
      <SectionHeader
        eyebrow={t('Повна колекція', 'Full archive')}
        title={t('Каталог стрічок', 'Catalog')}
        subtitle={t(
          `Знайдено ${filteredCatalog.length} позицій із ${mergedCatalog.length}.`,
          `Showing ${filteredCatalog.length} of ${mergedCatalog.length} titles.`
        )}
      />

      <RichMinimalCard className="space-y-5 p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedTextClass}`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'Пошук за назвою, режисером, актором, жанром або настроєм...',
                'Search by title, director, cast, genre, or mood...'
              )}
              className={`w-full py-2.5 pl-10 pr-4 text-sm outline-none ${controlClass}`}
            />
          </div>

          <select
            aria-label={t('Сортування', 'Sort by')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'rating' | 'year' | 'title')}
            className={`w-full px-3.5 py-2.5 text-sm outline-none ${controlClass}`}
          >
            <option value="rating">{t('За рейтингом', 'By rating')}</option>
            <option value="year">{t('За роком', 'By year')}</option>
            <option value="title">{t('За назвою', 'By title')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setCatalogGenre(genre)}
                className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs transition ${
                  catalogGenre === genre ? activePillClass : controlClass
                }`}
              >
                {getGenreLabel(genre)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHideWatchedInCatalog((v) => !v)}
            className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs transition ${
              hideWatchedInCatalog ? activePillClass : controlClass
            }`}
          >
            {t('Приховати переглянуті', 'Hide watched')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CURATED_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() =>
                setActiveCollectionId((prev) => (prev === col.id ? null : col.id))
              }
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                activeCollectionId === col.id ? activePillClass : controlClass
              }`}
            >
              {lang === 'uk' ? col.titleUk : col.titleEn}
            </button>
          ))}
          {selectedCreator && (
            <button
              type="button"
              onClick={() => setSelectedCreator(null)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${activePillClass}`}
            >
              <span>{selectedCreator}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {isSearchingLive && (
          <p className={`text-xs ${mutedTextClass}`}>
            {t('Оновлюємо результати...', 'Updating results...')}
          </p>
        )}
      </RichMinimalCard>

      {filteredCatalog.length === 0 ? (
        <RichMinimalCard className="p-10 text-center">
          <p className="font-editorial text-2xl font-normal">
            {t('За цими фільтрами нічого не знайдено', 'No titles match these filters')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCatalogGenre('Any');
              setActiveCollectionId(null);
              setSelectedCreator(null);
              setHideWatchedInCatalog(false);
            }}
            className={`mt-6 ${primaryCtaClass}`}
          >
            {t('Показати всі', 'Show all')}
          </button>
        </RichMinimalCard>
      ) : (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredCatalog.map((item, idx) => (
            <MotionCardItem
              key={item.id}
              index={idx}
              intensity={motionIntensity}
              className="h-full"
            >
              <RichMinimalCard className="flex h-full flex-col justify-between overflow-hidden">
                <div
                  onMouseEnter={() => setHoveredCatalogItem(item)}
                  onMouseLeave={() =>
                    setHoveredCatalogItem((prev) => (prev?.id === item.id ? null : prev))
                  }
                  onClick={() => openDetail(item)}
                  className="cursor-pointer"
                >
                  <LivingPosterSurface
                    item={item}
                    darkMode={darkMode}
                    accentHex={accentHex}
                    className="aspect-[2/3] w-full rounded-none border-0"
                    showMetaBadges
                    enable3D={!reducedMotionPref && motionIntensity === 'expressive'}
                  />
                  <div className="space-y-2 p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={mutedTextClass}>
                        {item.type === 'series'
                          ? t('Серіал', 'Series')
                          : t('Фільм', 'Film')}{' '}
                        · {formatRuntime(item.runtimeMinutes, item.type)}
                      </span>
                      <span style={{ color: accentHex }} className="font-medium">
                        ★ {item.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-editorial text-xl font-normal leading-snug">
                      {getTitle(item)}
                    </h3>
                    <p className={`line-clamp-2 text-xs leading-relaxed ${mutedTextClass}`}>
                      {getSynopsis(item)}
                    </p>
                  </div>
                </div>

                <div className={`flex items-center justify-between border-t px-5 py-3 ${hairlineClass}`}>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.id)}
                    style={{ color: favorites.includes(item.id) ? accentHex : undefined }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 text-xs transition ${
                      favorites.includes(item.id) ? '' : mutedTextClass
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        favorites.includes(item.id) ? 'fill-current' : ''
                      }`}
                    />
                    <span>
                      {favorites.includes(item.id)
                        ? t('Збережено', 'Saved')
                        : t('Зберегти', 'Save')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWatched(item.id)}
                    style={{ color: watched.includes(item.id) ? accentHex : undefined }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 text-xs transition ${
                      watched.includes(item.id) ? '' : mutedTextClass
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>
                      {watched.includes(item.id)
                        ? t('Переглянуто', 'Watched')
                        : t('Переглянути', 'Mark watched')}
                    </span>
                  </button>
                </div>
              </RichMinimalCard>
            </MotionCardItem>
          ))}
        </div>
      )}
    </div>
  );

  const renderMatchPage = () => {
    const selectableGenres = GENRES.filter((g) => g !== 'Any');
    return (
      <div className="mx-auto max-w-5xl space-y-8 px-6 pb-24 pt-10 sm:px-10">
        <SectionHeader
          eyebrow={t('Спільний вибір та клуби', 'Shared pick & clubs')}
          title={t('Підбір на двох', 'Match for two')}
          subtitle={t(
            'Оберіть улюблені жанри двох глядачів і знайдіть стрічку, яка влаштує обох.',
            'Pick genres for two viewers and find a title that fits both tastes.'
          )}
        />

        <RichMinimalCard className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="tabular-nums text-xs font-medium">
              <Scale style={{ color: accentHex }} className="mr-1.5 inline h-4 w-4" />
              {t('Сумісність смаків:', 'Taste match:')} {compatibilityScore}%
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', uk: 'Усі клуби', en: 'All clubs' },
                  { id: 'noir', uk: 'Клуб нуару', en: 'Noir Club' },
                  { id: 'scifi', uk: 'Клуб фантастики', en: 'Sci-Fi Club' },
                ] as const
              ).map((club) => (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => setSelectedClub(club.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                    selectedClub === club.id ? activePillClass : controlClass
                  }`}
                >
                  {t(club.uk, club.en)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                {t('Глядач А', 'Viewer A')}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectableGenres.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleMatchGenre(g, userAGenres, setUserAGenres)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                      userAGenres.includes(g) ? activePillClass : controlClass
                    }`}
                  >
                    {getGenreLabel(g)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                {t('Глядач Б', 'Viewer B')}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectableGenres.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleMatchGenre(g, userBGenres, setUserBGenres)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                      userBGenres.includes(g) ? activePillClass : controlClass
                    }`}
                  >
                    {getGenreLabel(g)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'balanced', uk: 'Баланс обох', en: 'Balanced' },
                  { id: 'viewerA', uk: 'Більше для А', en: 'Lean A' },
                  { id: 'viewerB', uk: 'Більше для Б', en: 'Lean B' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCompromiseMode(m.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs transition ${
                    compromiseMode === m.id ? activePillClass : controlClass
                  }`}
                >
                  {t(m.uk, m.en)}
                </button>
              ))}
            </div>

            <button type="button" onClick={runMovieMatch} className={primaryCtaClass}>
              <Users className="h-4 w-4" />
              <span>{t('Знайти спільний варіант', 'Find shared pick')}</span>
            </button>
          </div>

          {matchedItem && (
            <div className={`grid items-center gap-6 border-t pt-6 md:grid-cols-12 ${hairlineClass}`}>
              <div className="md:col-span-4">
                <LivingPosterSurface
                  item={matchedItem}
                  darkMode={darkMode}
                  accentHex={accentHex}
                  className="aspect-[2/3] w-full"
                  showMetaBadges
                  enable3D={!reducedMotionPref && motionIntensity === 'expressive'}
                />
              </div>
              <div className="space-y-4 md:col-span-8">
                <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                  ★ {matchedItem.rating.toFixed(1)} · {matchedItem.year}
                </p>
                <h3 className="font-editorial text-3xl font-normal">{getTitle(matchedItem)}</h3>
                <p className="text-sm leading-relaxed">{getSynopsis(matchedItem)}</p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => openDetail(matchedItem)}
                    className={primaryCtaClass}
                  >
                    <span>{t('Відкрити деталі', 'Open details')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(matchedItem.id)}
                    className={secondaryBtnClass}
                  >
                    <Heart className="h-4 w-4" />
                    <span>{t('В обране', 'Save')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </RichMinimalCard>
      </div>
    );
  };

  const renderFavoritesPage = () => (
    <div className="mx-auto max-w-7xl space-y-10 px-6 pb-24 pt-10 sm:px-10">
      <SectionHeader
        eyebrow={t('Особистий список, щоденник і капсула', 'Shelf, diary & capsule')}
        title={t('Збережене та історія', 'Saved & watched')}
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadJsonBackup(
                  {
                    favorites,
                    favTags,
                    notesMap,
                    watched,
                    watchingNow,
                    bannedIds,
                    diaryEntries,
                    timeCapsules,
                    twoSentenceReviews,
                  },
                  'cinepick-backup.json'
                )
              }
              className={secondaryBtnClass}
            >
              <Download className="h-4 w-4" />
              <span>{t('Експорт JSON', 'Export JSON')}</span>
            </button>
            <button type="button" onClick={exportStateJson} className={secondaryBtnClass}>
              <FileDown className="h-4 w-4" />
              <span>{t('Імпорт / Експорт', 'Import / Export')}</span>
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', uk: 'Усі теги', en: 'All tags' },
            { id: 'weekend', uk: 'На вихідні', en: 'Weekend' },
            { id: 'coffee', uk: 'Під каву/чай', en: 'Coffee / Tea' },
            { id: 'group', uk: 'Для компанії', en: 'With friends' },
          ] as const
        ).map((tag) => (
          <button
            key={tag.id}
            type="button"
            onClick={() => setActiveFavTag(tag.id)}
            className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs transition ${
              activeFavTag === tag.id ? activePillClass : controlClass
            }`}
          >
            {t(tag.uk, tag.en)}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="font-editorial text-2xl font-normal">
          {t('Обране на вечір', 'Saved for later')} ({favoriteMovies.length})
        </h3>
        {favoriteMovies.length === 0 ? (
          <RichMinimalCard className="p-6 text-sm">
            <span className={mutedTextClass}>
              {t(
                'Поки що тут порожньо. Збережіть фільм або серіал з каталогу чи підбору.',
                'No saved items yet.'
              )}
            </span>
          </RichMinimalCard>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {favoriteMovies.map((item) => (
              <RichMinimalCard key={item.id} className="space-y-4 p-5">
                <div className="flex gap-4">
                  <img
                    src={item.posterUrl}
                    alt={getTitle(item)}
                    onClick={() => openDetail(item)}
                    className="h-28 w-20 shrink-0 cursor-pointer rounded-[8px] object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h4
                      onClick={() => openDetail(item)}
                      className="cursor-pointer font-editorial text-xl font-normal hover:underline"
                    >
                      {getTitle(item)}
                    </h4>
                    <p className={`text-xs ${mutedTextClass}`}>
                      {item.year} · ★ {item.rating.toFixed(1)}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(['weekend', 'coffee', 'group'] as const).map((tKey) => (
                        <button
                          key={tKey}
                          type="button"
                          onClick={() => setFavTags((prev) => ({ ...prev, [item.id]: tKey }))}
                          className={`cursor-pointer rounded-full border px-2 py-0.5 text-[11px] ${
                            (favTags[item.id] ?? 'weekend') === tKey
                              ? activePillClass
                              : controlClass
                          }`}
                        >
                          {tKey}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  value={notesMap[item.id] ?? ''}
                  onChange={(e) =>
                    setNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder={t('Нотатка до перегляду...', 'Add a note...')}
                  className={`w-full px-3 py-1.5 text-xs outline-none ${controlClass}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleWatched(item.id)}
                    className={secondaryBtnClass}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{t('Переглянуто', 'Watched')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addToTimeCapsule(item)}
                    className={secondaryBtnClass}
                  >
                    <Hourglass className="h-3.5 w-3.5" />
                    <span>{t('Капсула', 'Capsule')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.id)}
                    className={secondaryBtnClass}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('Прибрати', 'Remove')}</span>
                  </button>
                </div>
              </RichMinimalCard>
            ))}
          </div>
        )}
      </div>

      {watchingNowMovies.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-editorial text-2xl font-normal">
            {t('Завершити розпочате / Дивлюся зараз', 'Unfinished / Watching now')} (
            {watchingNowMovies.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-3">
            {watchingNowMovies.map((item) => (
              <RichMinimalCard key={item.id} className="p-4">
                <p className="font-medium">{getTitle(item)}</p>
                <p className={`text-xs ${mutedTextClass}`}>{item.year}</p>
              </RichMinimalCard>
            ))}
          </div>
        </div>
      )}

      {watchedMovies.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-editorial text-2xl font-normal">
            {t('Переглянуто та рецензії «у двох реченнях»', 'Watched & two-sentence reviews')} (
            {watchedMovies.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {watchedMovies.map((item) => (
              <RichMinimalCard key={item.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{getTitle(item)}</span>
                  <span style={{ color: accentHex }} className="text-xs">
                    ★ {item.rating.toFixed(1)}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'loved', uk: 'Сподобалось', en: 'Loved' },
                      { id: 'okay', uk: 'Нормально', en: 'Okay' },
                      { id: 'meh', uk: 'Не моє', en: 'Meh' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setAftertaste(item.id, r.id)}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs ${
                        aftertasteMap[item.id] === r.id ? activePillClass : controlClass
                      }`}
                    >
                      {t(r.uk, r.en)}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={twoSentenceReviews[item.id] ?? ''}
                  onChange={(e) =>
                    setTwoSentenceReviews((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder={t(
                    'Короткий відгук без спойлерів...',
                    'Two-sentence spoiler-free note...'
                  )}
                  className={`w-full px-3 py-1.5 text-xs outline-none ${controlClass}`}
                />
              </RichMinimalCard>
            ))}
          </div>
        </div>
      )}

      {/* Ideas 33 & 35: Evening diary & time capsules */}
      {(diaryEntries.length > 0 || timeCapsules.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {diaryEntries.length > 0 && (
            <RichMinimalCard className="space-y-3 p-5">
              <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                <History className="mr-1.5 inline h-3.5 w-3.5" />
                {t('Щоденник вечорів', 'Viewing diary')}
              </p>
              {diaryEntries.slice(0, 4).map((entry) => {
                const found = mergedCatalog.find((m) => m.id === entry.itemId);
                return (
                  <div key={entry.itemId} className="flex items-center justify-between text-xs">
                    <span>{found ? getTitle(found) : entry.itemId}</span>
                    <span className={mutedTextClass}>
                      {entry.date} · {entry.moodNote}
                    </span>
                  </div>
                );
              })}
            </RichMinimalCard>
          )}

          {timeCapsules.length > 0 && (
            <RichMinimalCard className="space-y-3 p-5">
              <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
                <Hourglass className="mr-1.5 inline h-3.5 w-3.5" />
                {t('Капсула часу', 'Time capsules')}
              </p>
              {timeCapsules.slice(0, 4).map((cap) => {
                const found = mergedCatalog.find((m) => m.id === cap.itemId);
                return (
                  <div key={cap.itemId} className="flex items-center justify-between text-xs">
                    <span>{found ? getTitle(found) : cap.itemId}</span>
                    <span className={mutedTextClass}>{cap.revisitAfter}</span>
                  </div>
                );
              })}
            </RichMinimalCard>
          )}
        </div>
      )}
    </div>
  );

  const renderSettingsPage = () => (
    <div className="mx-auto max-w-4xl space-y-8 px-6 pb-24 pt-10 sm:px-10">
      <SectionHeader
        eyebrow={t('Параметри, дизайн і платформа', 'Preferences, design & platform')}
        title={t('Налаштування', 'Settings')}
      />

      <RichMinimalCard className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-medium">{t('Мова інтерфейсу', 'Interface language')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Перемикання між українською та англійською',
                'Switch between Ukrainian and English'
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {(['uk', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs uppercase ${
                  lang === l ? activePillClass : controlClass
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Темна тема', 'Dark theme')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Анти-бліковий вечірній або м’який паперовий режим',
                'Anti-glare evening or warm paper surface'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className={secondaryBtnClass}
          >
            {darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{darkMode ? t('Увімкнено', 'Enabled') : t('Вимкнено', 'Disabled')}</span>
          </button>
        </div>

        {/* Idea 41: Accent preset & club atmosphere */}
        <div className={`space-y-3 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">
              <Palette style={{ color: accentHex }} className="mr-1.5 inline h-4 w-4" />
              {t('Благородний акцент і тема клубу', 'Accent palette & club theme')}
            </p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Зберігає єдину гармонію кольору без зайвого візуального шуму',
                'Keeps a calm, cohesive color harmony across the app'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ACCENT_PALETTE) as AccentPreset[]).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => setAccentPreset(presetKey)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1 text-xs transition ${
                  accentPreset === presetKey ? activePillClass : controlClass
                }`}
              >
                <span
                  style={{ backgroundColor: ACCENT_PALETTE[presetKey].dark }}
                  className="h-2.5 w-2.5 rounded-full"
                />
                <span>{t(ACCENT_PALETTE[presetKey].labelUk, ACCENT_PALETTE[presetKey].labelEn)}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {CLUB_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  setClubTheme(theme.id);
                  setAccentPreset(theme.accent);
                  setFilters((f) => ({ ...f, pace: theme.pace }));
                  setToast(t(`Тема: ${theme.nameUk}`, `Theme: ${theme.nameEn}`));
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition ${
                  clubTheme === theme.id ? activePillClass : controlClass
                }`}
              >
                {t(theme.nameUk, theme.nameEn)}
              </button>
            ))}
          </div>
        </div>

        {/* Idea 48: Warm paper tint for daylight mode */}
        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Відтінок світлого паперу', 'Daylight paper tint')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t('Слонова кістка, пергамент або пісок', 'Ivory, parchment, or warm sand')}
            </p>
          </div>
          <div className="flex gap-2">
            {(['ivory', 'parchment', 'sand'] as PaperTint[]).map((tint) => (
              <button
                key={tint}
                type="button"
                onClick={() => setPaperTint(tint)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs capitalize ${
                  paperTint === tint ? activePillClass : controlClass
                }`}
              >
                {tint}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Інтенсивність руху', 'Motion intensity')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t('Плавний або стриманий відгук анімацій', 'Expressive or subtle animation transitions')}
            </p>
          </div>
          <div className="flex gap-2">
            {(['expressive', 'subtle'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMotionIntensity(mode)}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs ${
                  motionIntensity === mode ? activePillClass : controlClass
                }`}
              >
                {mode === 'expressive' ? t('Виразний', 'Expressive') : t('Стриманий', 'Subtle')}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Зменшити рух', 'Reduced motion')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t('Мінімізує переходи та паралакс', 'Minimizes transitions and motion')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReducedMotionPref((r) => !r)}
            className={secondaryBtnClass}
          >
            <span>{reducedMotionPref ? t('Так', 'Yes') : t('Ні', 'No')}</span>
          </button>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Тихий режим', 'Quiet mode')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Вимкнення звуків та зайвих візуальних акцентів',
                'Disables sound cues and extra accents'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuietMode((q) => !q)}
            className={secondaryBtnClass}
          >
            <span>{quietMode ? t('Увімкнено', 'Enabled') : t('Вимкнено', 'Disabled')}</span>
          </button>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Звукові сигнали', 'Sound effects')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Легкий клік під час вибору (працює, якщо вимкнено тихий режим)',
                'Subtle selection click when quiet mode is off'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSoundEffects((s) => !s)}
            className={secondaryBtnClass}
          >
            <span>{soundEffects ? t('Увімкнено', 'Enabled') : t('Вимкнено', 'Disabled')}</span>
          </button>
        </div>

        {/* Ideas 43, 45, 46, 47, 50: Offline cache, sync, accessibility, Club Plus, widget snippet */}
        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">
              <Cloud style={{ color: accentHex }} className="mr-1.5 inline h-4 w-4" />
              {t('Синхронізація профілю', 'Profile sync')}
            </p>
            <p className={`text-xs ${mutedTextClass}`}>
              {accountEmail
                ? `${t('Підключено:', 'Connected:')} ${accountEmail}`
                : t('Локальне сховище активне', 'Local vault active')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
              placeholder="name@domain.com"
              className={`px-3 py-1.5 text-xs outline-none ${controlClass}`}
            />
          </div>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">
              <Crown style={{ color: accentHex }} className="mr-1.5 inline h-4 w-4" />
              Cinepick Club
            </p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                'Розширені пресети, аналітика та спільні вечори',
                'Extended presets, taste analytics & club rooms'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlusClubActive((p) => !p);
              setToast(
                !plusClubActive
                  ? t('Статус Cinepick Club активовано', 'Cinepick Club enabled')
                  : t('Базовий режим активний', 'Standard mode active')
              );
            }}
            className={plusClubActive ? primaryCtaClass : secondaryBtnClass}
          >
            <span>{plusClubActive ? t('Активний', 'Active') : t('Активувати', 'Enable')}</span>
          </button>
        </div>

        <div className={`space-y-3 border-t pt-6 ${hairlineClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium">
                <Code2 style={{ color: accentHex }} className="mr-1.5 inline h-4 w-4" />
                {t('Віджет добірки для вбудовування', 'Embeddable selection widget')}
              </p>
              <p className={`text-xs ${mutedTextClass}`}>
                {t(
                  'Готовий фрагмент для власної сторінки або нотатки',
                  'Copyable snippet for a personal page or note'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWidgetSnippetOpen((w) => !w)}
              className={secondaryBtnClass}
            >
              <span>{widgetSnippetOpen ? t('Сховати код', 'Hide snippet') : t('Показати код', 'Show snippet')}</span>
            </button>
          </div>
          {widgetSnippetOpen && (
            <div className={`rounded-[8px] border p-3 text-xs ${hairlineClass} ${mutedTextClass}`}>
              <code>{`<iframe src="${window.location.origin}" width="100%" height="520" loading="lazy"></iframe>`}</code>
            </div>
          )}
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${hairlineClass}`}>
          <div>
            <p className="font-medium">{t('Анти-список', 'Never-suggest list')}</p>
            <p className={`text-xs ${mutedTextClass}`}>
              {t(
                `Заблоковано позицій: ${bannedIds.length}`,
                `Blocked titles: ${bannedIds.length}`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBannedIds([]);
              setSkippedIds([]);
              setToast(t('Анти-список очищено', 'Cleared never-suggest list'));
            }}
            className={secondaryBtnClass}
          >
            <span>{t('Очистити список', 'Clear list')}</span>
          </button>
        </div>
      </RichMinimalCard>
    </div>
  );

  const renderDetailPage = () => (
    <div className="mx-auto max-w-6xl space-y-8 px-6 pb-24 pt-10 sm:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={() => navigateTo('catalog')} className={secondaryBtnClass}>
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Назад до каталогу', 'Back to catalog')}</span>
        </button>

        <div className="flex gap-2">
          {(
            [
              { id: 'overview', uk: 'Огляд', en: 'Overview' },
              { id: 'atmosphere', uk: 'Атмосфера', en: 'Atmosphere' },
              { id: 'similar', uk: 'Схожі', en: 'Similar' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDetailTab(tab.id)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs transition ${
                detailTab === tab.id ? activePillClass : controlClass
              }`}
            >
              {t(tab.uk, tab.en)}
            </button>
          ))}
        </div>
      </div>

      <RichMinimalCard className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <LivingPosterSurface
            item={detailItem}
            darkMode={darkMode}
            accentHex={accentHex}
            className="aspect-[2/3] w-full"
            showMetaBadges
            enable3D={!reducedMotionPref && motionIntensity === 'expressive'}
          />
        </div>

        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-2">
            <p style={{ color: accentHex }} className="text-xs uppercase tracking-[0.2em]">
              {detailItem.type === 'series' ? t('Серіал', 'Series') : t('Фільм', 'Film')} ·{' '}
              {detailItem.year} · ★ {detailItem.rating.toFixed(1)}
            </p>
            <h1 className="font-editorial text-3xl font-normal sm:text-5xl">
              {getTitle(detailItem)}
            </h1>
            <p className={`text-sm ${mutedTextClass}`}>
              {detailItem.genres.map(getGenreLabel).join(' · ')} ·{' '}
              {formatRuntime(detailItem.runtimeMinutes, detailItem.type)}
            </p>
          </div>

          {detailTab === 'overview' && (
            <div className="space-y-4">
              <p className="text-base leading-relaxed">{getSynopsis(detailItem)}</p>
              <p className={`text-sm italic ${mutedTextClass}`}>“{getWhyWatch(detailItem)}”</p>
              <div className={`space-y-1 border-t pt-4 text-xs ${hairlineClass} ${mutedTextClass}`}>
                <p>
                  <strong className="font-medium">{t('Режисер:', 'Director:')}</strong>{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCreator(detailItem.director);
                      navigateTo('catalog');
                    }}
                    className="cursor-pointer underline decoration-dotted underline-offset-4"
                  >
                    {detailItem.director}
                  </button>
                </p>
                <p>
                  <strong className="font-medium">{t('У ролях:', 'Cast:')}</strong>{' '}
                  {detailItem.cast.map((actor, idx) => (
                    <span key={actor}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCreator(actor);
                          navigateTo('catalog');
                        }}
                        className="cursor-pointer underline decoration-dotted underline-offset-4"
                      >
                        {actor}
                      </button>
                      {idx < detailItem.cast.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </p>
                <p>
                  <strong className="font-medium">{t('Де дивитися:', 'Where to watch:')}</strong>{' '}
                  {detailItem.streaming.join(', ')}
                </p>
                <p>
                  <strong className="font-medium">{t('Пітч:', 'Pitch:')}</strong>{' '}
                  {buildFifteenSecondPitch(detailItem, lang)}
                </p>
              </div>
            </div>
          )}

          {detailTab === 'atmosphere' && (
            <div className="space-y-3 text-sm">
              <p>
                <strong>{t('Ритм:', 'Pace:')}</strong> {getPaceLabel(detailItem)}
              </p>
              <p>
                <strong>{t('Початок:', 'Opening:')}</strong> {getFirst15MinNote(detailItem)}
              </p>
              <p>
                <strong>{t('Тривалість:', 'Runtime:')}</strong>{' '}
                {formatRuntime(detailItem.runtimeMinutes, detailItem.type)}
              </p>
              <p>
                <strong>{t('Настрій:', 'Mood:')}</strong>{' '}
                {detailItem.moods.map(getMoodLabel).join(' · ')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {getAtmosphereTags(detailItem, lang === 'uk').map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-full border px-2.5 py-0.5 text-xs ${hairlineClass} ${mutedTextClass}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {detailTab === 'similar' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {similarItems.map(({ item, reason }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openDetail(item)}
                  className={`cursor-pointer rounded-[8px] border p-4 text-left transition ${controlClass}`}
                >
                  <p className="font-medium">{getTitle(item)}</p>
                  <p style={{ color: accentHex }} className="text-xs">
                    ★ {item.rating.toFixed(1)}
                  </p>
                  <p className={`mt-1 text-xs ${mutedTextClass}`}>{reason}</p>
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => toggleFavorite(detailItem.id)}
              className={primaryCtaClass}
            >
              <Heart className="h-4 w-4" />
              <span>
                {favorites.includes(detailItem.id)
                  ? t('В обраному', 'Saved')
                  : t('В обране', 'Save')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatched(detailItem.id)}
              className={secondaryBtnClass}
            >
              <Eye className="h-4 w-4" />
              <span>
                {watched.includes(detailItem.id)
                  ? t('Переглянуто', 'Watched')
                  : t('Переглянути', 'Mark watched')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatchingNow(detailItem.id)}
              className={secondaryBtnClass}
            >
              <Tv className="h-4 w-4" />
              <span>{t('Дивлюся зараз', 'Watching now')}</span>
            </button>

            {detailItem.type === 'series' && (
              <button
                type="button"
                onClick={() => toggleReminder(detailItem.id)}
                className={secondaryBtnClass}
              >
                <Bell className="h-4 w-4" />
                <span>
                  {reminders.includes(detailItem.id)
                    ? t('Нагадування є', 'Reminded')
                    : t('Нові серії', 'Remind me')}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTrailerOpen((v) => !v)}
              className={secondaryBtnClass}
            >
              <Play className="h-4 w-4" />
              <span>{t('Трейлер', 'Trailer')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                copyText(
                  detailItem.trailerUrl,
                  t('Посилання на трейлер скопійовано', 'Trailer link copied')
                )
              }
              className={secondaryBtnClass}
            >
              <Copy className="h-4 w-4" />
              <span>{t('Посилання', 'Copy link')}</span>
            </button>
          </div>

          {trailerOpen && (
            <div className="overflow-hidden rounded-[10px] border border-[#F6F2EA]/15 bg-black">
              {detailEmbedUrl ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={detailEmbedUrl}
                    title={getTitle(detailItem)}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="space-y-3 p-5 text-sm">
                  <p className={mutedTextClass}>
                    {t(
                      'Вбудований плеєр недоступний для цього посилання.',
                      'Embedded preview is unavailable for this link.'
                    )}
                  </p>
                  <a
                    href={detailItem.trailerUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: accentHex }}
                    className="inline-flex items-center gap-1.5 underline"
                  >
                    <span>{t('Відкрити на YouTube', 'Open on YouTube')}</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </RichMinimalCard>
    </div>
  );

  return (
    <MotionConfig reducedMotion={reducedMotionPref ? 'always' : 'user'}>
      <div className={pageShellClass}>
        <CinemaScrollProgress />

        <header
          aria-label={t('Головна навігація', 'Primary navigation')}
          className={`sticky top-0 z-40 border-b backdrop-blur-md ${hairlineClass} ${
            darkMode ? 'bg-[#0B0A09]/85' : `${PAPER_TINT_CLASSES[paperTint].lightBg}/85`
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 sm:px-10">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="cursor-pointer text-left"
            >
              <CinepickBrandMark darkMode={darkMode} accentHex={accentHex} />
            </button>

            <nav className="hidden items-center gap-1.5 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition ${
                      active ? activePillClass : controlClass
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{lang === 'uk' ? item.labelUk : item.labelEn}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              {!isOnline && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${hairlineClass} ${mutedTextClass}`}
                >
                  <WifiOff className="h-3 w-3" />
                  <span>{t('Офлайн', 'Offline')}</span>
                </span>
              )}

              <button type="button" onClick={() => setMenuOpen(true)} className={secondaryBtnClass}>
                <Utensils className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{t('Меню вечора', 'Evening menu')}</span>
              </button>

              <button type="button" onClick={() => setRoomOpen(true)} className={secondaryBtnClass}>
                <ListChecks className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{t('Кімната', 'Room')}</span>
              </button>

              <button
                type="button"
                onClick={() => setBlindScreening((b) => !b)}
                className={`cursor-pointer rounded-[8px] border px-3 py-2 text-xs transition ${
                  blindScreening ? activePillClass : controlClass
                }`}
                title={t('Сліпий режим (B)', 'Blind mode (B)')}
              >
                {blindScreening ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 overflow-x-auto border-t px-6 py-2 md:hidden ${hairlineClass}`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                    active ? activePillClass : controlClass
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{lang === 'uk' ? item.labelUk : item.labelEn}</span>
                </button>
              );
            })}
          </div>
        </header>

        <main>
          {page === 'home' && renderHomePage()}
          {page === 'catalog' && renderCatalogPage()}
          {page === 'match' && renderMatchPage()}
          {page === 'favorites' && renderFavoritesPage()}
          {page === 'settings' && renderSettingsPage()}
          {page === 'detail' && renderDetailPage()}
        </main>

        <ProjectorShutterBar
          active={page === 'home'}
          progressLabel={`${watched.length}/${mergedCatalog.length}`}
          accentHex={accentHex}
        />

        <ClubModals
          t={t}
          getTitle={getTitle}
          getSynopsis={getSynopsis}
          getWhyWatch={getWhyWatch}
          cardBg={
            darkMode
              ? 'bg-[#12100E] border-[#F6F2EA]/14'
              : `${PAPER_TINT_CLASSES[paperTint].cardLight} border-[#161412]/14`
          }
          mutedSectionBg={darkMode ? 'bg-[#181512]' : 'bg-[#F2EDE4]'}
          borderHairline={hairlineClass}
          subtleText={mutedTextClass}
          rouletteControlClass={controlClass}
          primaryCtaClass={primaryCtaClass}
          secondaryBtnClass={secondaryBtnClass}
          catalog={mergedCatalog}
          pickedItem={pickedItem}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          openDetail={openDetail}
          onSelectPick={(item) => {
            setPickedItem(item);
            navigateTo('home');
          }}
          copyText={copyText}
          duelOpen={duelOpen}
          setDuelOpen={setDuelOpen}
          duelPair={duelPair}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          currentMenu={currentMenu}
          onNextMenu={() => setMenuIndex((i) => (i + 1) % activeMenus.length)}
          roomOpen={roomOpen}
          setRoomOpen={setRoomOpen}
          roomVotes={roomVotes}
          setRoomVotes={setRoomVotes}
          roomWinner={roomWinner}
          ioModalOpen={ioModalOpen}
          setIoModalOpen={setIoModalOpen}
          ioText={ioText}
          setIoText={setIoText}
          onApplyImport={importStateJson}
          trailerOpen={page !== 'detail' && trailerOpen}
          setTrailerOpen={setTrailerOpen}
          trailerEmbedUrl={embedUrl}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className={`fixed bottom-20 right-6 z-50 flex items-center gap-3 rounded-[10px] border px-4 py-3 text-xs shadow-xl ${
                darkMode
                  ? 'border-[#D4A36A]/35 bg-[#161412] text-[#F6F2EA]'
                  : 'border-[#9E6E36]/35 bg-[#FCFBF7] text-[#161412]'
              }`}
            >
              <span>{toast}</span>
              {lastRemovedFav && (
                <button
                  type="button"
                  onClick={undoRemoveFavorite}
                  style={{ color: accentHex }}
                  className="cursor-pointer font-medium underline"
                >
                  {t('Скасувати', 'Undo')}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
