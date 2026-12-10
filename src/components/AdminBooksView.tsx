import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookCopy,
  Crop,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BOOK_CATEGORIES } from '../data/books';
import { AppLanguage, Book, BookCategory } from '../types/library';
import { getCategoryLabel } from '../utils/i18n';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { CoverCropModal } from './CoverCropModal';

interface AdminBooksViewProps {
  language?: AppLanguage;
  books: Book[];
  addModalOpen: boolean;
  onOpenAddModal: () => void;
  onCloseAddModal: () => void;
  onAddBook: (book: Book) => void;
  onUpdateBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
}

const VALID_CATEGORIES = BOOK_CATEGORIES.filter(
  (c): c is Exclude<BookCategory, 'Semua'> => c !== 'Semua'
);

const COVER_COLOR_PRESETS = [
  { label: 'Pink Pastel', clothColor: '#F5E4EA', clothAccent: '#B5536E' },
  { label: 'Krem Gading', clothColor: '#F4EFE6', clothAccent: '#9A6344' },
  { label: 'Sage Lembut', clothColor: '#E7EFE9', clothAccent: '#487356' },
  { label: 'Lavender', clothColor: '#ECEAF5', clothAccent: '#635B96' },
  { label: 'Mawar Tua', clothColor: '#EED6DF', clothAccent: '#7D3148' },
];

export function AdminBooksView({
  language = 'id',
  books,
  addModalOpen,
  onOpenAddModal,
  onCloseAddModal,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
}: AdminBooksViewProps) {
  const isEn = language === 'en';
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<BookCategory>('Semua');
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] =
    useState<Exclude<BookCategory, 'Semua'>>('Esai & Budaya');
  const [bookLanguage, setBookLanguage] = useState('Bahasa Indonesia');
  const [publisher, setPublisher] = useState('Pustaka Nirmala Press');
  const [year, setYear] = useState(2026);
  const [pages, setPages] = useState(180);
  const [stock, setStock] = useState(4);
  const [isbn, setIsbn] = useState('978-623-8910-99-0');
  const [synopsis, setSynopsis] = useState('');
  const [featuredQuote, setFeaturedQuote] = useState('');
  const [chapterTitle, setChapterTitle] = useState('Pengantar Naskah');
  const [chapterContent, setChapterContent] = useState('');
  const [coverImage, setCoverImage] = useState<string>('');
  const [rawCoverSource, setRawCoverSource] = useState<string | null>(null);
  const [cropModalSrc, setCropModalSrc] = useState<string | null>(null);
  const [clothColor, setClothColor] = useState('#F5E4EA');
  const [clothAccent, setClothAccent] = useState('#B5536E');
  const [coverError, setCoverError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const filtered = books.filter((b) => {
    if (selectedCategory !== 'Semua' && b.category !== selectedCategory) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.catalogNumber.toLowerCase().includes(q) ||
      b.isbn.toLowerCase().includes(q)
    );
  });

  const totalStock = books.reduce((sum, b) => sum + b.stock, 0);
  const totalAvailable = books.reduce((sum, b) => sum + b.availableStock, 0);
  const totalBorrowed = Math.max(0, totalStock - totalAvailable);

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setTitle(book.title);
    setSubtitle(book.subtitle);
    setAuthor(book.author);
    setCategory(book.category);
    setBookLanguage(book.language);
    setPublisher(book.publisher);
    setYear(book.year);
    setPages(book.pages);
    setStock(book.stock);
    setIsbn(book.isbn);
    setSynopsis(book.synopsis);
    setFeaturedQuote(book.featuredQuote);
    setChapterTitle(book.chapters[0]?.title ?? 'Pengantar Naskah');
    setChapterContent(book.chapters[0]?.paragraphs.join('\n\n') ?? '');
    setCoverImage(book.coverImage ?? '');
    setRawCoverSource(book.coverImage ?? null);
    setCropModalSrc(null);
    setClothColor(book.clothColor);
    setClothAccent(book.clothAccent);
    setCoverError(null);
  };

  const resetForm = () => {
    setTitle('');
    setSubtitle('');
    setAuthor('');
    setCategory('Esai & Budaya');
    setBookLanguage('Bahasa Indonesia');
    setPublisher('Pustaka Nirmala Press');
    setYear(2026);
    setPages(180);
    setStock(4);
    setIsbn('978-623-8910-99-0');
    setSynopsis('');
    setFeaturedQuote('');
    setChapterTitle('Pengantar Naskah');
    setChapterContent('');
    setCoverImage('');
    setRawCoverSource(null);
    setCropModalSrc(null);
    setClothColor('#F5E4EA');
    setClothAccent('#B5536E');
    setCoverError(null);
  };

  const handleCoverFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setRawCoverSource(dataUrl);
      setCropModalSrc(dataUrl);
    } catch (err) {
      setCoverError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah gambar cover koleksi.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveNewBook = (e: React.FormEvent) => {
    e.preventDefault();
    const idSlug = `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const paragraphs = chapterContent
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const newBook: Book = {
      id: idSlug,
      catalogNumber: `PN-2026-${String(books.length + 1).padStart(2, '0')}`,
      title: title.trim(),
      subtitle: subtitle.trim() || 'Edisi Kurasi Perpustakaan Digital',
      author: author.trim(),
      authorBio: `Penulis karya ${title.trim()} dalam koleksi Pustaka Nirmala.`,
      category,
      year: Number(year) || 2026,
      pages: Number(pages) || 160,
      language: bookLanguage.trim() || 'Bahasa Indonesia',
      publisher: publisher.trim() || 'Pustaka Nirmala Press',
      isbn: isbn.trim(),
      readCount: 1,
      readingMinutes: 10,
      stock: Number(stock) || 3,
      availableStock: Number(stock) || 3,
      coverImage: coverImage.trim() || undefined,
      clothColor,
      clothAccent,
      featuredQuote:
        featuredQuote.trim() ||
        synopsis.trim() ||
        'Setiap halaman yang dibuka adalah ruang baru untuk memahami dunia dengan lebih tenang.',
      synopsis:
        synopsis.trim() ||
        'Karya pilihan yang ditambahkan oleh pengelola koleksi Pustaka Nirmala.',
      chapters: [
        {
          id: `${idSlug}-1`,
          number: 'Bab 01',
          title: chapterTitle.trim() || 'Pengantar Naskah',
          readingTimeMinutes: 4,
          paragraphs:
            paragraphs.length > 0
              ? paragraphs
              : [
                  'Naskah ini merupakan koleksi terbaru yang tersedia untuk dibaca secara daring dan dipinjam oleh anggota Pustaka Nirmala.',
                ],
        },
      ],
    };

    onAddBook(newBook);
    resetForm();
    onCloseAddModal();
  };

  const handleSaveEditBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    const borrowedCount = Math.max(
      0,
      editingBook.stock - editingBook.availableStock
    );
    const nextStock = Math.max(borrowedCount, Number(stock) || 1);

    const updatedParagraphs = chapterContent
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const updatedChapters =
      editingBook.chapters.length > 0
        ? editingBook.chapters.map((ch, idx) =>
            idx === 0
              ? {
                  ...ch,
                  title: chapterTitle.trim() || ch.title,
                  paragraphs:
                    updatedParagraphs.length > 0
                      ? updatedParagraphs
                      : ch.paragraphs,
                }
              : ch
          )
        : [
            {
              id: `${editingBook.id}-1`,
              number: 'Bab 01',
              title: chapterTitle.trim() || 'Pengantar Naskah',
              readingTimeMinutes: 4,
              paragraphs:
                updatedParagraphs.length > 0
                  ? updatedParagraphs
                  : ['Naskah koleksi Pustaka Nirmala.'],
            },
          ];

    onUpdateBook({
      ...editingBook,
      title: title.trim(),
      subtitle: subtitle.trim() || editingBook.subtitle,
      author: author.trim(),
      category,
      language: bookLanguage.trim() || editingBook.language,
      publisher: publisher.trim() || editingBook.publisher,
      year: Number(year),
      pages: Number(pages),
      stock: nextStock,
      availableStock: Math.max(0, nextStock - borrowedCount),
      isbn: isbn.trim(),
      synopsis: synopsis.trim(),
      featuredQuote: featuredQuote.trim() || editingBook.featuredQuote,
      coverImage: coverImage.trim() || undefined,
      clothColor,
      clothAccent,
      chapters: updatedChapters,
    });
    setEditingBook(null);
    resetForm();
  };

  const confirmDelete = () => {
    if (!deletingBook) return;
    onDeleteBook(deletingBook.id);
    setDeletingBook(null);
  };

  const isModalVisible = addModalOpen || Boolean(editingBook);

  return (
    <div className="space-y-6">
      {/* Collection Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-4">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Collection Titles' : 'Total Judul Koleksi'}
          </p>
          <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums mt-1">
            {books.length} {isEn ? 'Titles' : 'Judul'}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-4">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Total Copies' : 'Total Eksemplar'}
          </p>
          <p className="font-serif text-2xl font-semibold text-[#2D2226] tabular-nums mt-1">
            {totalStock} {isEn ? 'Copies' : 'Eks'}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-4">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'Available Stock' : 'Stok Tersedia'}
          </p>
          <p className="font-serif text-2xl font-semibold text-[#1E6B45] tabular-nums mt-1">
            {totalAvailable} {isEn ? 'Copies' : 'Eks'}
          </p>
        </div>
        <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl p-4">
          <p className="text-xs text-[#8C767F]">
            {isEn ? 'On Loan' : 'Sedang Dipinjam'}
          </p>
          <p className="font-serif text-2xl font-semibold text-[#783447] tabular-nums mt-1">
            {totalBorrowed} {isEn ? 'Copies' : 'Eks'}
          </p>
        </div>
      </div>

      {/* Search + Category Filter + Add Button */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#8C767F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search catalog code, title, author, or ISBN...'
                  : 'Cari kode katalog, judul, penulis, atau ISBN...'
              }
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              onOpenAddModal();
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isEn ? 'Add New Collection' : 'Tambah Koleksi Baru'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {BOOK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#7D3148] text-[#FFFFFF] border-[#7D3148]'
                  : 'bg-[#FFFFFF] text-[#6E5A62] border-[#EEDCE2] hover:bg-[#FAF2F4]'
              }`}
            >
              {getCategoryLabel(cat, language)}
            </button>
          ))}
        </div>
      </div>

      {/* Collection Data Table */}
      <div className="bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <BookCopy className="w-8 h-8 text-[#B5536E] mx-auto opacity-60" />
            <p className="text-sm font-medium text-[#2D2226]">
              {isEn
                ? 'No collection items match your filter.'
                : 'Tidak ada data koleksi yang sesuai pencarian.'}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#EEDCE2] text-xs font-medium text-[#8C767F]">
                <th className="py-3.5 px-5">
                  {isEn ? 'Catalog' : 'Katalog'}
                </th>
                <th className="py-3.5 px-5">
                  {isEn ? 'Collection Title & Author' : 'Judul Koleksi & Penulis'}
                </th>
                <th className="py-3.5 px-5">
                  {isEn ? 'Category' : 'Kategori'}
                </th>
                <th className="py-3.5 px-5">ISBN</th>
                <th className="py-3.5 px-5 text-right">
                  {isEn ? 'Year' : 'Tahun'}
                </th>
                <th className="py-3.5 px-5 text-right">
                  {isEn ? 'Stock' : 'Stok'}
                </th>
                <th className="py-3.5 px-5 text-right">
                  {isEn ? 'Actions' : 'Aksi'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EB]">
              {filtered.map((book) => (
                <tr key={book.id} className="hover:bg-[#FDF9FA]">
                  <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] tabular-nums whitespace-nowrap">
                    {book.catalogNumber}
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-9 h-12 rounded-lg object-cover border border-[#EEDCE2] shrink-0"
                        />
                      ) : (
                        <div
                          className="w-9 h-12 rounded-lg border border-[#EEDCE2] shrink-0 flex items-center justify-center font-serif text-xs font-semibold"
                          style={{
                            backgroundColor: book.clothColor,
                            color: book.clothAccent,
                          }}
                        >
                          {book.title.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-[#2D2226] truncate">
                          {book.title}
                        </p>
                        <p className="text-xs text-[#6E5A62] truncate">
                          {book.author} · {book.pages} {isEn ? 'p.' : 'hlm'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-[#6E5A62] whitespace-nowrap">
                    {getCategoryLabel(book.category, language)}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-[#6E5A62] whitespace-nowrap">
                    {book.isbn}
                  </td>
                  <td className="py-3.5 px-5 text-right text-[#6E5A62] tabular-nums">
                    {book.year}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums whitespace-nowrap">
                    <span
                      className={
                        book.availableStock === 0
                          ? 'text-[#A62639] font-semibold'
                          : 'text-[#1E6B45] font-medium'
                      }
                    >
                      {book.availableStock}
                    </span>
                    <span className="text-[#8C767F]"> / {book.stock}</span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(book)}
                        aria-label={`Edit ${book.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#2D2226] bg-[#FAF2F4] hover:bg-[#F3E2E8] border border-[#EEDCE2] rounded-lg cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBook(book)}
                        aria-label={`Hapus ${book.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Delete' : 'Hapus'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Book Modal */}
      {isModalVisible && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            onCloseAddModal();
            setEditingBook(null);
          }}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EEDCE2] flex items-center justify-between sticky top-0 bg-[#FFFFFF] z-10">
              <h2 className="font-serif text-2xl font-semibold text-[#2D2226]">
                {editingBook
                  ? isEn
                    ? 'Edit Collection Item'
                    : 'Ubah Data Koleksi'
                  : isEn
                    ? 'Add New Collection'
                    : 'Tambah Koleksi Baru'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  onCloseAddModal();
                  setEditingBook(null);
                }}
                aria-label="Tutup"
                className="p-2 rounded-xl text-[#6E5A62] hover:bg-[#FAF2F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={editingBook ? handleSaveEditBook : handleSaveNewBook}
              className="p-6 space-y-4"
            >
              {/* Cover Koleksi Upload, URL, Edit & Delete */}
              <div className="bg-[#FAF2F4] border border-[#EEDCE2] rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-24 aspect-[3/4] rounded-xl overflow-hidden border border-[#EEDCE2] shrink-0 shadow-xs flex items-center justify-center relative" style={{ backgroundColor: clothColor }}>
                  {coverImage.trim() ? (
                    <img
                      src={coverImage}
                      alt={title || 'Preview Cover'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-2 text-center">
                      <span
                        className="font-serif text-lg font-semibold block leading-tight"
                        style={{ color: clothAccent }}
                      >
                        {(title || 'PN').slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-[10px] text-[#6E5A62] block mt-1">
                        3:4 Cover
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2.5 w-full">
                  <div>
                    <p className="text-xs font-semibold text-[#2D2226]">
                      {isEn ? 'Collection Cover' : 'Cover Koleksi Buku'}
                    </p>
                    <p className="text-[11px] text-[#6E5A62]">
                      {isEn
                        ? 'Upload an image (JPG/PNG/WebP), paste an image URL, or delete the cover.'
                        : 'Unggah gambar cover (JPG/PNG/WebP), tempel URL gambar, atau hapus cover.'}
                    </p>
                  </div>

                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleCoverFileUpload}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#783447] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>
                        {coverImage.trim()
                          ? isEn
                            ? 'Change Cover'
                            : 'Ganti Cover'
                          : isEn
                            ? 'Upload Cover'
                            : 'Unggah Cover'}
                      </span>
                    </button>

                    {coverImage.trim() && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setCropModalSrc(rawCoverSource || coverImage)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2D2226] bg-[#FFFFFF] hover:bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5 text-[#B5536E]" />
                          <span>
                            {isEn ? 'Crop & Adjust' : 'Atur / Crop Cover'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCoverImage('');
                            setRawCoverSource(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#A62639] bg-[#FDE8EA] hover:bg-[#FAD6DA] rounded-xl cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Remove Cover' : 'Hapus Cover'}</span>
                        </button>
                      </>
                    )}
                  </div>

                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => {
                      setCoverImage(e.target.value);
                      setRawCoverSource(e.target.value || null);
                    }}
                    placeholder={
                      isEn
                        ? 'Or paste cover image URL...'
                        : 'Atau masukkan URL gambar cover...'
                    }
                    className="w-full px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#EEDCE2] rounded-xl text-[#2D2226] focus:outline-none focus:border-[#B5536E]"
                  />

                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-[11px] text-[#6E5A62]">
                      {isEn ? 'Fallback tint:' : 'Warna sampul:'}
                    </span>
                    {COVER_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        title={preset.label}
                        onClick={() => {
                          setClothColor(preset.clothColor);
                          setClothAccent(preset.clothAccent);
                        }}
                        className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                          clothColor === preset.clothColor
                            ? 'scale-110 ring-2 ring-[#B5536E] border-[#FFFFFF]'
                            : 'border-[#D9C3CB]'
                        }`}
                        style={{ backgroundColor: preset.clothColor }}
                      />
                    ))}
                  </div>

                  {coverError && (
                    <p className="text-xs text-[#A62639]">{coverError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Book Title' : 'Judul Buku'}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Bunga Rampai Aksara Kota"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Subtitle' : 'Subjudul'}
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Edisi Kurasi Perpustakaan"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Author' : 'Penulis'}
                  </label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Nama penulis"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Category' : 'Kategori'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as Exclude<BookCategory, 'Semua'>
                      )
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  >
                    {VALID_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {getCategoryLabel(cat, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Publisher' : 'Penerbit'}
                  </label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Language' : 'Bahasa Buku'}
                  </label>
                  <input
                    type="text"
                    value={bookLanguage}
                    onChange={(e) => setBookLanguage(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    ISBN
                  </label>
                  <input
                    type="text"
                    value={isbn}
                    onChange={(e) => setIsbn(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Year' : 'Tahun'}
                  </label>
                  <input
                    type="number"
                    required
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Pages' : 'Halaman'}
                  </label>
                  <input
                    type="number"
                    required
                    value={pages}
                    onChange={(e) => setPages(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Total Stock' : 'Total Stok'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl tabular-nums focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Synopsis' : 'Sinopsis Singkat'}
                </label>
                <textarea
                  rows={2}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="Ringkasan singkat isi buku..."
                  className="w-full px-3.5 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                  {isEn ? 'Featured Quote' : 'Kutipan Pilihan'}
                </label>
                <input
                  type="text"
                  value={featuredQuote}
                  onChange={(e) => setFeaturedQuote(e.target.value)}
                  placeholder="Kutipan utama dari buku..."
                  className="w-full px-3.5 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 pt-1 border-t border-[#F2E3E8]">
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn ? 'Chapter 01 Title' : 'Judul Bab 01'}
                  </label>
                  <input
                    type="text"
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5A62] mb-1">
                    {isEn
                      ? 'Opening Chapter Content (For Online Reader)'
                      : 'Isi Bab Pembuka (Untuk Pembaca Daring)'}
                  </label>
                  <textarea
                    rows={3}
                    value={chapterContent}
                    onChange={(e) => setChapterContent(e.target.value)}
                    placeholder="Tuliskan paragraf pembuka Bab 01..."
                    className="w-full px-3.5 py-2 text-sm bg-[#FDF9FA] border border-[#EEDCE2] rounded-xl focus:outline-none focus:border-[#B5536E]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onCloseAddModal();
                    setEditingBook(null);
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#B5536E] hover:bg-[#9E435C] rounded-xl cursor-pointer"
                >
                  {editingBook
                    ? isEn
                      ? 'Save Changes'
                      : 'Simpan Perubahan'
                    : isEn
                      ? 'Add Book'
                      : 'Tambahkan Buku'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2226]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeletingBook(null)}
        >
          <div
            className="w-full max-w-md bg-[#FFFFFF] border border-[#EEDCE2] rounded-2xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FDE8EA] text-[#A62639] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#2D2226]">
                  {isEn ? 'Delete Collection Item?' : 'Hapus Data Koleksi?'}
                </h3>
                <p className="text-xs text-[#6E5A62] mt-1">
                  {isEn
                    ? `Are you sure you want to remove "${deletingBook.title}" (${deletingBook.catalogNumber}) from the catalog?`
                    : `Anda yakin ingin menghapus "${deletingBook.title}" (${deletingBook.catalogNumber}) dari katalog perpustakaan?`}
                </p>
              </div>
            </div>

            {deletingBook.stock > deletingBook.availableStock && (
              <p className="text-xs text-[#A62639] bg-[#FDE8EA] px-3.5 py-2.5 rounded-xl">
                {isEn
                  ? `Note: ${deletingBook.stock - deletingBook.availableStock} copy/copies are currently borrowed.`
                  : `Catatan: Saat ini ada ${deletingBook.stock - deletingBook.availableStock} eksemplar yang tercatat sedang dipinjam.`}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBook(null)}
                className="px-4 py-2 text-sm font-medium text-[#6E5A62] hover:bg-[#FAF2F4] rounded-xl cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-semibold text-[#FFFFFF] bg-[#A62639] hover:bg-[#8E1E2F] rounded-xl cursor-pointer"
              >
                {isEn ? 'Yes, Delete' : 'Ya, Hapus Koleksi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Cover Crop, Cut & Adjust Modal */}
      <CoverCropModal
        language={language}
        imageSrc={cropModalSrc}
        fallbackBgColor={clothColor}
        onClose={() => setCropModalSrc(null)}
        onApply={(croppedDataUrl) => {
          setCoverImage(croppedDataUrl);
          setCropModalSrc(null);
        }}
      />
    </div>
  );
}
