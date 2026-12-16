import type { MediaItem } from '../data';

let audioCtx: AudioContext | null = null;

/** Легке механічне клацання шестерні проєктора (без зовнішніх аудіофайлів) */
export function playProjectorTick(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.035);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // Ігноруємо обмеження браузера на автозвук
  }
}

/** Короткий пітч без спойлерів на 15 секунд для компанії або чату */
export function buildFifteenSecondPitch(
  item: MediaItem,
  lang: 'uk' | 'en'
): string {
  const title = lang === 'uk' ? item.titleUk : item.title;
  const why = lang === 'uk' ? item.whyWatchUk : item.whyWatchEn;
  const runtimeLabel =
    item.type === 'movie'
      ? `${item.runtimeMinutes} ${lang === 'uk' ? 'хв' : 'min'}`
      : `${item.seasons ?? 1} ${lang === 'uk' ? 'сез.' : 'seas.'}`;

  if (lang === 'uk') {
    return `🎬 Пітч за 15 сек: «${title}» (${item.year}, ★ ${item.rating.toFixed(1)}, ${runtimeLabel}). ${why} Без спойлерів — ідеально, якщо хочеться не прогадати з вечором.`;
  }
  return `🎬 15s Pitch: “${title}” (${item.year}, ★ ${item.rating.toFixed(1)}, ${runtimeLabel}). ${why} Spoiler-free pick for tonight.`;
}

/** Завантаження резервної копії стану у локальний .json файл */
export function downloadJsonBackup(data: unknown, filename = 'cinepick-backup.json'): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}