import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import BookCatalog from '@/components/BookCatalog';

async function BookListSection() {
  const { data: books, error } = await supabase
    .from('books')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching books:', error.message);
  }

  return <BookCatalog initialBooks={books || []} />;
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header (Prerenders instantly) */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">Digital Library</h1>
            <p className="text-gray-600 mt-1">Browse, search, and read books online.</p>
          </div>
          <a
            href="/admin/upload"
            className="inline-block bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition"
          >
            + Upload Book
          </a>
        </header>

        {/* Catalog Grid (Streams in with live Supabase data) */}
        <Suspense fallback={<p className="text-center text-gray-500 py-12">Loading library catalog...</p>}>
          <BookListSection />
        </Suspense>
      </div>
    </main>
  );
}