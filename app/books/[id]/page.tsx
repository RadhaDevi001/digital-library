import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';

export default async function BookReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: book, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !book) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-gray-800 px-6 py-4 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="text-sm text-gray-300 hover:text-white bg-gray-700 px-3 py-1.5 rounded-md transition"
          >
            ← Back to Library
          </Link>
          <div>
            <h1 className="font-bold text-lg leading-tight">{book.title}</h1>
            <p className="text-xs text-gray-400">by {book.author}</p>
          </div>
        </div>

        <a
          href={book.file_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md font-medium transition"
        >
          Download PDF
        </a>
      </header>

      {/* Embedded PDF Reader */}
      <div className="flex-1 w-full">
        <iframe
          src={`${book.file_url}#toolbar=1`}
          className="w-full h-[calc(100vh-73px)] border-0"
          title={book.title}
        />
      </div>
    </main>
  );
}