'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function UploadBookPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Check if user is logged in on page load
  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/admin/login');
      } else {
        setCheckingAuth(false);
      }
    }
    checkSession();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile) {
      setErrorMsg('Please select a PDF file.');
      return;
    }

    setUploading(true);
    setErrorMsg('');

    try {
      // 1. Upload the PDF file
      const pdfFileName = `pdfs/${Date.now()}-${pdfFile.name.replace(/\s+/g, '-')}`;
      const { error: pdfError } = await supabase.storage
        .from('library-files')
        .upload(pdfFileName, pdfFile);

      if (pdfError) throw pdfError;

      const { data: pdfUrlData } = supabase.storage
        .from('library-files')
        .getPublicUrl(pdfFileName);

      // 2. Upload Cover Image (if selected)
      let coverPublicUrl = null;
      if (coverFile) {
        const coverFileName = `covers/${Date.now()}-${coverFile.name.replace(/\s+/g, '-')}`;
        const { error: coverError } = await supabase.storage
          .from('library-files')
          .upload(coverFileName, coverFile);

        if (coverError) throw coverError;

        const { data: coverUrlData } = supabase.storage
          .from('library-files')
          .getPublicUrl(coverFileName);

        coverPublicUrl = coverUrlData.publicUrl;
      }

      // 3. Insert metadata into the 'books' table
      const { error: dbError } = await supabase.from('books').insert([
        {
          title,
          author,
          category: category || 'General',
          description,
          cover_url: coverPublicUrl,
          file_url: pdfUrlData.publicUrl,
        },
      ]);

      if (dbError) throw dbError;

      router.push('/admin');
      router.refresh();
    } catch (err) {
      setErrorMsg((err as { message: string }).message || 'Something went wrong during upload.');
    } finally {
      setUploading(false);
    }
  }

  // Prevent flashing the upload form before auth check finishes
  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Verifying admin access...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Upload New PDF Book</h1>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm text-blue-600 hover:underline">
              ← Library
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:underline font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Book Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
              placeholder="e.g., Data Structures in C"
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
                placeholder="e.g., Yashavant Kanetkar"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                placeholder="e.g., Programming, Notes"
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
              placeholder="Short summary of the PDF..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PDF File (.pdf) *</label>
            <input
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cover Image (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {uploading ? 'Uploading PDF...' : 'Publish to Library'}
          </button>
        </form>
      </div>
    </main>
  );
}