'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Book } from '@/types/book';
import Image from 'next/image'

const ITEMS_PER_PAGE = 8;

export default function BookCatalog({ initialBooks }: { initialBooks: Book[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  // Extract unique categories dynamically
  const categories = [
    'All',
    ...Array.from(new Set(initialBooks.map((b) => b.category).filter(Boolean))),
  ];

  // Filter books by search query and category
  const filteredBooks = initialBooks.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' || book.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredBooks.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedBooks = filteredBooks.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Reset to page 1 when search or category changes
  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setCurrentPage(1);
  }

  function handleCategoryChange(value: string) {
    setSelectedCategory(value);
    setCurrentPage(1);
  }

  function goToPage(page: number) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div>
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <input
          type="text"
          placeholder="Search by title or author..."
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white text-gray-900"
        />

        <select
          value={selectedCategory}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat!}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Results Summary */}
      <p className="text-sm text-gray-500 mb-6">
        Showing {filteredBooks.length === 0 ? 0 : startIndex + 1}–
        {Math.min(startIndex + ITEMS_PER_PAGE, filteredBooks.length)} of{' '}
        {filteredBooks.length} {filteredBooks.length === 1 ? 'book' : 'books'}
      </p>

      {/* Book Grid */}
      {paginatedBooks.length === 0 ? (
        <p className="text-center text-gray-500 py-12">No books match your search.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {paginatedBooks.map((book) => (
              <div
                key={book.id}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                {/* Cover Image with Safe Fallback */}
                <div className="h-56 bg-gray-200 overflow-hidden flex items-center justify-center">
                  {book.cover_url ? (
                    <Image
                      src={book.cover_url}
                      alt={book.title}
                      width={200}
                      height={300}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-400 text-sm font-medium">
                      No Cover Available
                    </span>
                  )}
                </div>

                {/* Book Info */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    {book.category && (
                      <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {book.category}
                      </span>
                    )}
                    <h2 className="text-lg font-bold text-gray-900 mt-2 line-clamp-1">
                      {book.title}
                    </h2>
                    <p className="text-sm text-gray-600 mb-2">by {book.author}</p>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-4">
                      {book.description}
                    </p>
                  </div>

                  {/* Read Button */}
                  <Link
                    href={`/books/${book.id}`}
                    // target="_blank"
                    // rel="noopener noreferrer"
                    className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition"
                  >
                    Read Now
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls (Only shows if more than 1 page) */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3.5 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                ← Previous
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <button
                    key={pageNumber}
                    onClick={() => goToPage(pageNumber)}
                    className={`w-10 h-10 text-sm font-medium rounded-lg border transition ${
                      currentPage === pageNumber
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {pageNumber}
                  </button>
                )
              )}

              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3.5 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}