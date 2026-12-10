import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  Type,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  Book,
  ReaderFontFamily,
  ReaderFontSize,
  ReaderSettings,
  ReaderTheme,
} from '../types/library';

interface BookReaderProps {
  language?: AppLanguage;
  book: Book;
  chapterIndex: number;
  isBookmarked: boolean;
  settings: ReaderSettings;
  completedChapters: string[];
  onClose: () => void;
  onChangeChapter: (index: number) => void;
  onMarkChapterComplete: (chapterId: string) => void;
  onToggleBookmark: () => void;
  onUpdateSettings: (next: ReaderSettings) => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  {
    bg: string;
    surface: string;
    border: string;
    text: string;
    muted: string;
    accentBtn: string;
    labelId: string;
    labelEn: string;
    swatch: string;
  }
> = {
  hangat: {
    bg: 'bg-[#FDF7F8]',
    surface: 'bg-[#F6E9ED]',
    border: 'border-[#EEDCE2]',
    text: 'text-[#2D2226]',
    muted: 'text-[#6E5A62]',
    accentBtn: 'bg-[#B5536E] text-[#FFFFFF] hover:bg-[#9E435C]',
    labelId: 'Blush',
    labelEn: 'Warm',
    swatch: '#FDF7F8',
  },
  terang: {
    bg: 'bg-[#FFFFFF]',
    surface: 'bg-[#FAF5F7]',
    border: 'border-[#EDE2E6]',
    text: 'text-[#261E21]',
    muted: 'text-[#6D5C62]',
    accentBtn: 'bg-[#B5536E] text-[#FFFFFF] hover:bg-[#9E435C]',
    labelId: 'Putih',
    labelEn: 'Light',
    swatch: '#FFFFFF',
  },
  malam: {
    bg: 'bg-[#211A1D]',
    surface: 'bg-[#2B2226]',
    border: 'border-[#3E3137]',
    text: 'text-[#F3EAED]',
    muted: 'text-[#B9A4AC]',
    accentBtn: 'bg-[#C86D85] text-[#FFFFFF] hover:bg-[#B5536E]',
    labelId: 'Malam',
    labelEn: 'Night',
    swatch: '#211A1D',
  },
};

const FONT_SIZE_CLASS: Record<ReaderFontSize, string> = {
  kecil: 'text-[16px] leading-[1.8]',
  sedang: 'text-[18px] sm:text-[19px] leading-[1.85]',
  besar: 'text-[21px] sm:text-[22px] leading-[1.9]',
};

export function BookReader({
  language = 'id',
  book,
  chapterIndex,
  isBookmarked,
  settings,
  completedChapters,
  onClose,
  onChangeChapter,
  onMarkChapterComplete,
  onToggleBookmark,
  onUpdateSettings,
}: BookReaderProps) {
  const isEn = language === 'en';
  const [tocOpen, setTocOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const chapter = book.chapters[chapterIndex] ?? book.chapters[0];
  const theme = THEME_STYLES[settings.theme];
  const isLastChapter = chapterIndex >= book.chapters.length - 1;
  const isFirstChapter = chapterIndex <= 0;
  const isCurrentCompleted = completedChapters.includes(chapter.id);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [chapterIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (tocOpen) setTocOpen(false);
        else if (appearanceOpen) setAppearanceOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tocOpen, appearanceOpen, onClose]);

  const progressPercent = Math.round(
    ((chapterIndex + 1) / book.chapters.length) * 100
  );

  const handleNextChapter = () => {
    onMarkChapterComplete(chapter.id);
    if (!isLastChapter) {
      onChangeChapter(chapterIndex + 1);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${theme.bg} ${theme.text} transition-colors duration-200`}
      role="dialog"
      aria-modal="true"
      aria-label={`${isEn ? 'Reading Room' : 'Ruang Baca'}: ${book.title}`}
    >
      {/* Top Reader Bar */}
      <header
        className={`shrink-0 border-b ${theme.border} ${theme.bg} relative z-30`}
      >
        <div className="h-0.5 w-full bg-black/5">
          <div
            className="h-full bg-[#B5536E] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl ${theme.muted} hover:opacity-100 hover:bg-black/5 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isEn ? 'Back to Library' : 'Kembali ke Perpustakaan'}
            </span>
            <span className="sm:hidden">{isEn ? 'Back' : 'Kembali'}</span>
          </button>

          <div className="text-center min-w-0 px-2">
            <p className="font-serif text-base sm:text-lg font-semibold truncate">
              {book.title}
            </p>
            <p className={`text-xs truncate ${theme.muted}`}>
              {chapter.number} · {chapter.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAppearanceOpen((prev) => !prev);
                setTocOpen(false);
              }}
              aria-label={
                isEn ? 'Reader display settings' : 'Pengaturan tampilan baca'
              }
              aria-expanded={appearanceOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border ${theme.border} hover:bg-black/5 transition-colors cursor-pointer`}
            >
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isEn ? 'Display' : 'Tampilan'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTocOpen((prev) => !prev);
                setAppearanceOpen(false);
              }}
              aria-label={isEn ? 'Open table of contents' : 'Buka daftar isi'}
              aria-expanded={tocOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border ${theme.border} hover:bg-black/5 transition-colors cursor-pointer`}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isEn ? 'Contents' : 'Daftar Isi'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={
                isBookmarked
                  ? isEn
                    ? 'Remove from shelf'
                    : 'Hapus dari rak'
                  : isEn
                    ? 'Save to shelf'
                    : 'Simpan ke rak'
              }
              className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border ${theme.border} hover:bg-black/5 transition-colors cursor-pointer`}
            >
              <Bookmark
                className={`w-4 h-4 ${
                  isBookmarked ? 'fill-[#B5536E] text-[#B5536E]' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Appearance Settings Popover */}
        {appearanceOpen && (
          <div
            className={`absolute right-4 sm:right-6 top-full mt-2 w-72 sm:w-80 p-5 rounded-2xl border ${theme.border} ${theme.bg} shadow-xl z-40`}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold tracking-wider uppercase">
                {isEn ? 'Reading Comfort' : 'Kenyamanan Membaca'}
              </p>
              <button
                type="button"
                onClick={() => setAppearanceOpen(false)}
                aria-label={
                  isEn
                    ? 'Close display settings'
                    : 'Tutup pengaturan tampilan'
                }
                className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-4">
              <p className={`text-xs mb-2 ${theme.muted}`}>
                {isEn ? 'Paper Theme' : 'Tema Kertas'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['hangat', 'terang', 'malam'] as ReaderTheme[]).map((t) => {
                  const active = settings.theme === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, theme: t })
                      }
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[#B5536E] ring-1 ring-[#B5536E]'
                          : `${theme.border}`
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/15"
                        style={{ backgroundColor: THEME_STYLES[t].swatch }}
                      />
                      <span className="truncate w-full text-center">
                        {isEn ? THEME_STYLES[t].labelEn : THEME_STYLES[t].labelId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4">
              <p className={`text-xs mb-2 ${theme.muted}`}>
                {isEn ? 'Font Size' : 'Ukuran Huruf'}
              </p>
              <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${theme.surface}`}>
                {(
                  [
                    { id: 'kecil', label: isEn ? 'Small' : 'Kecil' },
                    { id: 'sedang', label: isEn ? 'Medium' : 'Sedang' },
                    { id: 'besar', label: isEn ? 'Large' : 'Besar' },
                  ] as { id: ReaderFontSize; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, fontSize: item.id })
                    }
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      settings.fontSize === item.id
                        ? 'bg-[#B5536E] text-[#FFFFFF]'
                        : ''
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className={`text-xs mb-2 ${theme.muted}`}>
                {isEn ? 'Font Style' : 'Jenis Huruf'}
              </p>
              <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${theme.surface}`}>
                {(
                  [
                    {
                      id: 'serif',
                      label: isEn ? 'Classic Serif' : 'Serif Klasik',
                    },
                    {
                      id: 'sans',
                      label: isEn ? 'Clean Sans' : 'Sans Bersih',
                    },
                  ] as { id: ReaderFontFamily; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, fontFamily: item.id })
                    }
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      settings.fontFamily === item.id
                        ? 'bg-[#B5536E] text-[#FFFFFF]'
                        : ''
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <div className="relative flex-1 flex overflow-hidden">
        {tocOpen && (
          <aside
            className={`w-80 max-w-full shrink-0 border-r ${theme.border} ${theme.surface} overflow-y-auto p-6 z-20`}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-xl font-semibold">
                {isEn ? 'Table of Contents' : 'Daftar Isi'}
              </h2>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                aria-label={
                  isEn ? 'Close table of contents' : 'Tutup daftar isi'
                }
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {book.chapters.map((item, idx) => {
                const active = idx === chapterIndex;
                const done = completedChapters.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeChapter(idx);
                      setTocOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B5536E] text-[#FFFFFF]'
                        : 'hover:bg-black/5'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] opacity-80 mb-0.5 tabular-nums">
                      <span>{item.number}</span>
                      <span>
                        {done
                          ? isEn
                            ? 'Done'
                            : 'Selesai'
                          : `${item.readingTimeMinutes} ${isEn ? 'min' : 'mnt'}`}
                      </span>
                    </div>
                    <p className="text-sm font-medium leading-snug">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        <main
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-5 sm:px-8 py-12 sm:py-16"
        >
          <article className="max-w-2xl mx-auto">
            <header className={`pb-8 mb-8 border-b ${theme.border}`}>
              <p className={`font-mono text-xs tracking-widest uppercase mb-3 tabular-nums ${theme.muted}`}>
                {chapter.number} ·{' '}
                {isEn
                  ? `Est. ${chapter.readingTimeMinutes} min read`
                  : `Estimasi ${chapter.readingTimeMinutes} menit baca`}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-medium leading-tight editorial-balance">
                {chapter.title}
              </h1>
              <p className={`text-sm mt-3 ${theme.muted}`}>
                {book.title} — {book.author}
              </p>
            </header>

            <div
              className={`space-y-6 ${FONT_SIZE_CLASS[settings.fontSize]} ${
                settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans'
              }`}
            >
              {chapter.paragraphs.map((paragraph, pIdx) => (
                <p
                  key={pIdx}
                  className={
                    pIdx === 0
                      ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none'
                      : ''
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

            {chapter.editorNote && (
              <aside
                className={`mt-10 pt-5 border-t ${theme.border} text-xs italic ${theme.muted}`}
              >
                {chapter.editorNote}
              </aside>
            )}

            <footer
              className={`mt-14 pt-8 border-t ${theme.border} flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4`}
            >
              <button
                type="button"
                disabled={isFirstChapter}
                onClick={() => onChangeChapter(chapterIndex - 1)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border ${theme.border} transition-colors ${
                  isFirstChapter
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:bg-black/5 cursor-pointer'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{isEn ? 'Previous Chapter' : 'Bab Sebelumnya'}</span>
              </button>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onMarkChapterComplete(chapter.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-xl border ${theme.border} transition-colors cursor-pointer ${
                    isCurrentCompleted ? 'opacity-80' : 'hover:bg-black/5'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 text-[#B5536E]" />
                  <span>
                    {isCurrentCompleted
                      ? isEn
                        ? 'Marked Complete'
                        : 'Bab Ditandai Selesai'
                      : isEn
                        ? 'Mark Complete'
                        : 'Tandai Selesai'}
                  </span>
                </button>

                {!isLastChapter ? (
                  <button
                    type="button"
                    onClick={handleNextChapter}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${theme.accentBtn}`}
                  >
                    <span>{isEn ? 'Next Chapter' : 'Bab Selanjutnya'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkChapterComplete(chapter.id);
                      onClose();
                    }}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${theme.accentBtn}`}
                  >
                    <span>
                      {isEn ? 'Finish Reading Book' : 'Selesai Membaca Buku'}
                    </span>
                  </button>
                )}
              </div>
            </footer>
          </article>
        </main>
      </div>
    </div>
  );
}
