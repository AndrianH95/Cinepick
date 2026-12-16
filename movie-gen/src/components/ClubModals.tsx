import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Heart,
  Info,
  Link2,
  MessageSquareHeart,
  Play,
  Shuffle,
  Swords,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { hasValidPosterAndTrailer } from '../data';
import type { MediaItem } from '../data';
import { buildShareableRoomUrl } from '../services/cinemaService';

interface EveningMenu {
  title: string;
  snack: string;
  drink: string;
  lighting: string;
  vibeNote: string;
}

interface ClubModalsProps {
  t: (uk: string, en: string) => string;
  getTitle: (item: MediaItem) => string;
  getSynopsis: (item: MediaItem) => string;
  getWhyWatch: (item: MediaItem) => string;
  cardBg: string;
  mutedSectionBg: string;
  borderHairline: string;
  subtleText: string;
  rouletteControlClass: string;
  primaryCtaClass: string;
  secondaryBtnClass: string;
  catalog: MediaItem[];
  pickedItem: MediaItem;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  openDetail: (item: MediaItem, tab?: 'overview' | 'atmosphere' | 'similar') => void;
  onSelectPick: (item: MediaItem) => void;
  copyText: (text: string, label?: string) => void;
  duelOpen: boolean;
  setDuelOpen: (open: boolean) => void;
  duelPair: [MediaItem, MediaItem];
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  currentMenu: EveningMenu;
  onNextMenu: () => void;
  roomOpen: boolean;
  setRoomOpen: (open: boolean) => void;
  roomVotes: Record<string, 'yes' | 'maybe' | 'no'>;
  setRoomVotes: React.Dispatch<React.SetStateAction<Record<string, 'yes' | 'maybe' | 'no'>>>;
  roomWinner: MediaItem;
  ioModalOpen: boolean;
  setIoModalOpen: (open: boolean) => void;
  ioText: string;
  setIoText: (val: string) => void;
  onApplyImport: () => void;
  trailerOpen: boolean;
  setTrailerOpen: (open: boolean) => void;
  trailerEmbedUrl: string | null;
}

export function ClubModals({
  t,
  getTitle,
  getSynopsis,
  getWhyWatch,
  cardBg,
  mutedSectionBg,
  borderHairline,
  subtleText,
  rouletteControlClass,
  primaryCtaClass,
  secondaryBtnClass,
  catalog,
  pickedItem,
  favorites,
  toggleFavorite,
  openDetail,
  onSelectPick,
  copyText,
  duelOpen,
  setDuelOpen,
  duelPair,
  menuOpen,
  setMenuOpen,
  currentMenu,
  onNextMenu,
  roomOpen,
  setRoomOpen,
  roomVotes,
  setRoomVotes,
  roomWinner,
  ioModalOpen,
  setIoModalOpen,
  ioText,
  setIoText,
  onApplyImport,
  trailerOpen,
  setTrailerOpen,
  trailerEmbedUrl,
}: ClubModalsProps) {
  const verifiedCatalog = catalog.filter(hasValidPosterAndTrailer);
  const roomCandidates = verifiedCatalog.slice(0, 8);

  return (
    <>
      <AnimatePresence>
        {duelOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setDuelOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-3xl rounded-2xl border p-6 shadow-2xl ${cardBg}`}
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-amber-500" />
                  <h3 className="text-lg font-bold">{t('Дуель 1:1', '1:1 Movie Duel')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDuelOpen(false)}
                  className={`cursor-pointer rounded-lg p-1.5 ${rouletteControlClass}`}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {duelPair.map((candidate) => (
                  <div
                    key={candidate.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${borderHairline} ${mutedSectionBg}`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-500">
                          ★ {candidate.rating.toFixed(1)} · {candidate.year}
                        </span>
                        <span className={subtleText}>{candidate.runtimeMinutes}m</span>
                      </div>
                      <h4 className="text-base font-bold">{getTitle(candidate)}</h4>
                      <p className={`mt-1.5 text-xs italic ${subtleText}`}>
                        “{getWhyWatch(candidate)}”
                      </p>
                      <p className={`mt-2 line-clamp-3 text-xs ${subtleText}`}>
                        {getSynopsis(candidate)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectPick(candidate);
                        setDuelOpen(false);
                      }}
                      className={`mt-4 w-full ${primaryCtaClass}`}
                    >
                      <Check className="h-4 w-4" />
                      {t('Обрати переможця', 'Pick winner')}
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${cardBg}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Utensils className="h-5 w-5 text-amber-500" />
                  <h3 className="text-lg font-bold">{t('Вечірнє меню', 'Evening Menu')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className={`cursor-pointer rounded-lg p-1.5 ${rouletteControlClass}`}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className={`space-y-3 rounded-xl border p-4 ${borderHairline} ${mutedSectionBg}`}>
                <p className="text-base font-bold text-amber-500">{currentMenu.title}</p>
                <p className="text-sm">
                  <span className="font-semibold">{t('Снеки:', 'Snack:')} </span>
                  {currentMenu.snack}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">{t('Напій:', 'Drink:')} </span>
                  {currentMenu.drink}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">{t('Світло:', 'Lighting:')} </span>
                  {currentMenu.lighting}
                </p>
                <p className={`text-xs italic ${subtleText}`}>{currentMenu.vibeNote}</p>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={onNextMenu} className={secondaryBtnClass}>
                  <Shuffle className="h-4 w-4" />
                  {t('Інший сет', 'Next set')}
                </button>
                <button type="button" onClick={() => setMenuOpen(false)} className={primaryCtaClass}>
                  {t('Готово', 'Done')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {roomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setRoomOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${cardBg}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquareHeart className="h-5 w-5 text-amber-500" />
                  <h3 className="text-lg font-bold">
                    {t('Кімната вибору', 'Watch Room Voting')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRoomOpen(false)}
                  className={`cursor-pointer rounded-lg p-1.5 ${rouletteControlClass}`}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className={`mb-4 text-xs ${subtleText}`}>
                {t(
                  'Проголосуйте за кандидати — система визначить найкращий вибір і сформує посилання для друзів.',
                  'Vote on candidates to pick the top title and share a room link.'
                )}
              </p>

              <div className="space-y-2.5">
                {roomCandidates.map((item) => {
                  const vote = roomVotes[item.id];
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${borderHairline} ${mutedSectionBg}`}
                    >
                      <div>
                        <p className="text-sm font-semibold">{getTitle(item)}</p>
                        <p className={`text-xs ${subtleText}`}>
                          ★ {item.rating.toFixed(1)} · {item.year}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['yes', 'maybe', 'no'] as const).map((v) => {
                          const label =
                            v === 'yes'
                              ? t('Так', 'Yes')
                              : v === 'maybe'
                              ? t('Можливо', 'Maybe')
                              : t('Ні', 'No');
                          const active = vote === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() =>
                                setRoomVotes((prev) => {
                                  const next = { ...prev };
                                  if (active) {
                                    delete next[item.id];
                                  } else {
                                    next[item.id] = v;
                                  }
                                  return next;
                                })
                              }
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                active
                                  ? 'border-amber-500 bg-amber-500 text-zinc-950'
                                  : rouletteControlClass
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {roomWinner && (
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 p-3.5 ${mutedSectionBg}`}
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">
                      {t('Лідер голосування', 'Top voted pick')}
                    </span>
                    <p className="text-sm font-bold">{getTitle(roomWinner)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPick(roomWinner);
                        setRoomOpen(false);
                      }}
                      className={primaryCtaClass}
                    >
                      {t('Обрати', 'Select')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          buildShareableRoomUrl(roomVotes),
                          t('Посилання кімнати скопійовано', 'Room link copied')
                        )
                      }
                      className={secondaryBtnClass}
                    >
                      <Link2 className="h-4 w-4" />
                      {t('Посилання', 'Share link')}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ioModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setIoModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-xl rounded-2xl border p-6 shadow-2xl ${cardBg}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-bold">
                  {t('Експорт / Імпорт списків (JSON)', 'Export / Import Watchlist (JSON)')}
                </h3>
                <button
                  type="button"
                  onClick={() => setIoModalOpen(false)}
                  className={`cursor-pointer rounded-lg p-1.5 ${rouletteControlClass}`}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={9}
                value={ioText}
                onChange={(e) => setIoText(e.target.value)}
                className={`w-full rounded-xl border p-3 font-mono text-xs outline-none ${rouletteControlClass}`}
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => copyText(ioText, t('JSON скопійовано', 'JSON copied'))}
                  className={secondaryBtnClass}
                >
                  <Copy className="h-4 w-4" />
                  {t('Копіювати', 'Copy')}
                </button>
                <button type="button" onClick={onApplyImport} className={primaryCtaClass}>
                  <Upload className="h-4 w-4" />
                  {t('Імпортувати', 'Import')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {trailerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setTrailerOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-3xl overflow-hidden rounded-2xl border shadow-2xl ${cardBg}`}
            >
              <div className={`flex items-center justify-between border-b px-5 py-4 ${borderHairline}`}>
                <div className="flex items-center gap-2.5">
                  <Play className="h-4 w-4 text-amber-500" />
                  <h3 className="font-bold">
                    {getTitle(pickedItem)} — {t('Трейлер', 'Trailer')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTrailerOpen(false)}
                  className={`cursor-pointer rounded-lg p-1.5 ${rouletteControlClass}`}
                  aria-label={t('Закрити трейлер', 'Close trailer')}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="aspect-video w-full bg-black">
                {trailerEmbedUrl ? (
                  <iframe
                    src={trailerEmbedUrl}
                    title={`${getTitle(pickedItem)} trailer`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                    <p className="text-sm text-zinc-300">
                      {t('Відкрийте трейлер на зовнішньому ресурсі:', 'Open trailer externally:')}
                    </p>
                    <a
                      href={pickedItem.trailerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={primaryCtaClass}
                    >
                      {t('Перейти до трейлера', 'Watch trailer')}
                    </a>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <p className={`text-xs ${subtleText}`}>{getWhyWatch(pickedItem)}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(pickedItem.id)}
                    className={secondaryBtnClass}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(pickedItem.id) ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                    {favorites.includes(pickedItem.id)
                      ? t('В обраному', 'Saved')
                      : t('В обране', 'Save')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrailerOpen(false);
                      openDetail(pickedItem, 'overview');
                    }}
                    className={primaryCtaClass}
                  >
                    <Info className="h-4 w-4" />
                    {t('Детальніше', 'Details')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}