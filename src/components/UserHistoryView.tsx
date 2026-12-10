import { BookOpen, Clock, Trash2 } from 'lucide-react';
import { AppLanguage, Book, ReadingHistoryLog, ReadingProgress } from '../types/library';
import { formatDateTimeId } from '../utils/formatters';
import { BookCover } from './BookCover';

interface UserHistoryViewProps {
  language?: AppLanguage;
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  historyLogs: ReadingHistoryLog[];
  onReadBook: (book: Book, chapterIndex?: number) => void;
  onClearHistory: () => void;
  onBrowseCatalog: () => void;
}

export function UserHistoryView({
  language = 'id',
  books,
  progressMap,
  historyLogs,
  onReadBook,
  onClearHistory,
  onBrowseCatalog,
}: UserHistoryViewProps) {
  const isEn = language === 'en';
  const progressEntries = Object.values(progressMap).sort((a, b) =>
    b.lastReadAt.localeCompare(a.lastReadAt)
  );

  const totalChaptersFinished = progressEntries.reduce(
    (sum, p) => sum + p.completedChapters.length,
    0
  );

  const totalMinutesRead = historyLogs.reduce(
    (sum, entry) => sum + entry.durationMinutes,
    0
  );

  const getBook = (bookId: string) => books.find((b) => b.id === bookId);

  return (
    <div className="space-y-8">
      {/* Reading Activity Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Titles Opened' : 'Judul Pernah Dibuka'}
          </p>
          <p className="font-serif text-3xl font-semibold text-[#2D2226] tabular-nums mt-1">
            {progressEntries.length}{' '}
            {isEn ? (progressEntries.length === 1 ? 'Book' : 'Books') : 'Buku'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1">
            {isEn
              ? 'Auto-saved in the online reader'
              : 'Tersimpan otomatis di ruang baca'}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Chapters Completed' : 'Bab Diselesaikan'}
          </p>
          <p className="font-serif text-3xl font-semibold text-[#2D2226] tabular-nums mt-1">
            {totalChaptersFinished}{' '}
            {isEn
              ? totalChaptersFinished === 1
                ? 'Chapter'
                : 'Chapters'
              : 'Bab'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1">
            {isEn
              ? 'Cumulative reading progress'
              : 'Akumulasi penyelesaian bacaan'}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-5">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Estimated Reading Time' : 'Estimasi Waktu Baca'}
          </p>
          <p className="font-serif text-3xl font-semibold text-[#B5536E] tabular-nums mt-1">
            {totalMinutesRead}{' '}
            {isEn ? (totalMinutesRead === 1 ? 'Min' : 'Mins') : 'Menit'}
          </p>
          <p className="text-xs text-[#6E5A62] mt-1">
            {isEn ? 'Total recorded session time' : 'Total durasi sesi tercatat'}
          </p>
        </div>
      </div>

      {/* Continue Reading Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
            {isEn ? 'Recent Reading Progress' : 'Progres Bacaan Terakhir'}
          </h2>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="text-sm font-medium text-[#B5536E] hover:underline cursor-pointer whitespace-nowrap"
          >
            {isEn ? 'Explore Collection' : 'Jelajahi Koleksi'}
          </button>
        </div>

        {progressEntries.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-8 text-center">
            <p className="font-serif text-xl font-medium text-[#2D2226] mb-1">
              {isEn
                ? 'No reading progress recorded yet'
                : 'Belum ada progres bacaan tercatat'}
            </p>
            <p className="text-sm text-[#6E5A62] mb-5">
              {isEn
                ? 'Open any book from the catalog to start tracking your reading history.'
                : 'Buka salah satu buku dari katalog untuk mulai mencatat jejak bacaan Anda.'}
            </p>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer"
            >
              {isEn ? 'Choose Your First Book' : 'Pilih Buku Pertama'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {progressEntries.map((prog) => {
              const book = getBook(prog.bookId);
              if (!book) return null;
              const pct = Math.round(
                (prog.completedChapters.length / book.chapters.length) * 100
              );
              const currentChapter =
                book.chapters[prog.chapterIndex] ?? book.chapters[0];

              return (
                <div
                  key={book.id}
                  className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-4 flex items-center gap-4"
                >
                  <div className="w-16 shrink-0">
                    <BookCover book={book} size="sm" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8C767F] mb-0.5 tabular-nums">
                      <span>{currentChapter.number}</span>
                      <span>
                        {pct}% {isEn ? 'done' : 'selesai'}
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#2D2226] truncate">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#6E5A62] truncate mb-2.5">
                      {currentChapter.title}
                    </p>
                    <div className="h-1.5 w-full bg-[#F4E4E9] rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full bg-[#B5536E]"
                        style={{ width: `${Math.max(pct, 12)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#8C767F] tabular-nums">
                        {formatDateTimeId(prog.lastReadAt, language)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onReadBook(book, prog.chapterIndex)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B5536E] hover:underline cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Resume' : 'Lanjutkan'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Detailed Reading Timeline */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
            {isEn ? 'Reading Session Log' : 'Log Historis Sesi Membaca'}
          </h2>
          {historyLogs.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Clear Log' : 'Bersihkan Log'}</span>
            </button>
          )}
        </div>

        {historyLogs.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-6 text-sm text-[#6E5A62]">
            {isEn
              ? 'No saved reading sessions yet.'
              : 'Belum ada catatan sesi membaca yang tersimpan.'}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl divide-y divide-[#F4E6EB]">
            {historyLogs.map((log) => {
              const book = getBook(log.bookId);
              if (!book) return null;
              const chapIndex = Math.max(
                0,
                book.chapters.findIndex((c) => c.number === log.chapterNumber)
              );
              return (
                <div
                  key={log.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDF9FA]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF2F4] border border-[#EEDCE2] text-[#B5536E] flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#2D2226] truncate">
                        {book.title}{' '}
                        <span className="font-normal text-[#6E5A62]">
                          — {log.chapterNumber}: {log.chapterTitle}
                        </span>
                      </p>
                      <p className="text-xs text-[#8C767F] mt-0.5 tabular-nums">
                        {isEn ? 'Opened on' : 'Dibuka pada'}{' '}
                        {formatDateTimeId(log.readAt, language)} ·{' '}
                        {isEn ? 'Est.' : 'Estimasi'} {log.durationMinutes}{' '}
                        {isEn ? 'min' : 'menit'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReadBook(book, chapIndex)}
                    className="self-start sm:self-center px-3.5 py-1.5 text-xs font-semibold text-[#783447] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {isEn ? 'Open Chapter' : 'Buka Bab'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
