'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [currentFileUrl, setCurrentFileUrl] = useState('');
  const [currentCoverUrl, setCurrentCoverUrl] = useState<string | null>(null);

  const [newPdfFile, setNewPdfFile] = useState<File | null>(null);
  const [newCoverFile, setNewCoverFile] = useState<File | null>(null);

  useEffect(() => {
    async function loadBook() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/admin/login');
        return;
      }

      const { data: book, error } = await supabase
        .from('books')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !book) {
        setErrorMsg('Book not found.');
        setLoading(false);
        return;
      }

      setTitle(book.title);
      setAuthor(book.author);
      setCategory(book.category || '');
      setDescription(book.description || '');
      setCurrentFileUrl(book.file_url);
      setCurrentCoverUrl(book.cover_url);
      setLoading(false);
    }

    loadBook();
  }, [id, router]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      let updatedFileUrl = currentFileUrl;
      let updatedCoverUrl = currentCoverUrl;

      // Upload replacement PDF if selected
      if (newPdfFile) {
        const pdfFileName = `pdfs/${Date.now()}-${newPdfFile.name.replace(/\s+/g, '-')}`;
        const { error: pdfError } = await supabase.storage
          .from('library-files')
          .upload(pdfFileName, newPdfFile);
        if (pdfError) throw pdfError;

        const { data: pdfUrlData } = supabase.storage
          .from('library-files')
          .getPublicUrl(pdfFileName);
        updatedFileUrl = pdfUrlData.publicUrl;
      }

      // Upload replacement cover image if selected
      if (newCoverFile) {
        const coverFileName = `covers/${Date.now()}-${newCoverFile.name.replace(/\s+/g, '-')}`;
        const { error: coverError } = await supabase.storage
          .from('library-files')
          .upload(coverFileName, newCoverFile);
        if (coverError) throw coverError;

        const { data: coverUrlData } = supabase.storage
          .from('library-files')
          .getPublicUrl(coverFileName);
        updatedCoverUrl = coverUrlData.publicUrl;
      }

      // Update row in Supabase
      const { error: updateError } = await supabase
        .from('books')
        .update({
          title,
          author,
          category: category || 'General',
          description,
          file_url: updatedFileUrl,
          cover_url: updatedCoverUrl,
        })
        .eq('id', id);

      if (updateError) throw updateError;

      router.push('/admin');
      router.refresh();
    } catch (err) {
      setErrorMsg((err as { message: string }).message || 'Failed to update book.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading book details...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Edit Book</h1>
          <Link href="/admin" className="text-sm text-blue-600 hover:underline">
            ← Back to Manage Books
          </Link>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Book Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Author *</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Replace PDF File (Leave empty to keep current)
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setNewPdfFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Replace Cover Image (Leave empty to keep current)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setNewCoverFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {saving ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </main>
  );
}