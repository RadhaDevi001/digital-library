'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Book } from '@/types/book';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [books, setBooks] = useState<Book[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/admin/login');
        return;
      }
      setCheckingAuth(false);
      fetchBooks();
    }
    init();
  }, [router]);

  async function fetchBooks() {
    setLoadingBooks(true);
    const { data, error } = await supabase
      .from('books')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setBooks(data);
    }
    setLoadingBooks(false);
  }

  // Helper to extract storage file path from public URL
  function getStoragePath(publicUrl: string | null) {
    if (!publicUrl) return null;
    const marker = '/library-files/';
    const index = publicUrl.indexOf(marker);
    if (index === -1) return null;
    return decodeURIComponent(publicUrl.slice(index + marker.length));
  }

  async function handleDelete(book: Book) {
    const confirmed = window.confirm(`Are you sure you want to delete "${book.title}"?`);
    if (!confirmed) return;

    setDeletingId(book.id);

    try {
      // 1. Delete PDF and cover from Supabase Storage (if hosted there)
      const pathsToRemove: string[] = [];
      const pdfPath = getStoragePath(book.file_url);
      const coverPath = getStoragePath(book.cover_url);
      if (pdfPath) pathsToRemove.push(pdfPath);
      if (coverPath) pathsToRemove.push(coverPath);

      if (pathsToRemove.length > 0) {
        await supabase.storage.from('library-files').remove(pathsToRemove);
      }

      // 2. Delete row from database
      const { error } = await supabase.from('books').delete().eq('id', book.id);
      if (error) throw error;

      // 3. Remove from UI state
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
    } catch (err) {
      alert((err as { message: string }).message || 'Failed to delete book.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Verifying admin access...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage Library Books</h1>
            <p className="text-sm text-gray-600">Edit details, replace covers, or remove PDFs.</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 px-3.5 py-2 rounded-lg transition"
            >
              View Public Site
            </Link>
            <Link
              href="/admin/upload"
              className="text-sm bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition"
            >
              + Upload Book
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:underline font-medium px-2"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Books Table */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          {loadingBooks ? (
            <p className="p-8 text-center text-gray-500">Loading books...</p>
          ) : books.length === 0 ? (
            <p className="p-8 text-center text-gray-500">No books uploaded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase text-gray-500">
                    <th className="py-3.5 px-4">Title</th>
                    <th className="py-3.5 px-4">Author</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-sm">
                  {books.map((book) => (
                    <tr key={book.id} className="hover:bg-gray-50">
                      <td className="py-3.5 px-4 font-medium text-gray-900">{book.title}</td>
                      <td className="py-3.5 px-4 text-gray-600">{book.author}</td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                          {book.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <Link
                          href={`/admin/edit/${book.id}`}
                          className="inline-block px-3 py-1.5 text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 rounded-md transition"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(book)}
                          disabled={deletingId === book.id}
                          className="px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50 rounded-md transition"
                        >
                          {deletingId === book.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}