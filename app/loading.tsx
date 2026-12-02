/** Tampilan saat halaman sedang dimuat. */
export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gray-50" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-gray-500">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
        <span className="text-sm">読み込み中… · Memuat</span>
      </div>
    </div>
  );
}
