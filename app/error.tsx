"use client";

import Link from "next/link";

/** Tampilan jika terjadi kesalahan saat memuat halaman. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gray-50 p-4">
      <div className="max-w-sm rounded-lg border border-gray-200 bg-white p-6 text-center shadow-sm">
        <div className="text-lg font-bold">エラーが発生しました</div>
        <p className="mt-1 text-sm text-gray-600">
          Terjadi kesalahan. Jawaban yang sudah tersimpan tidak hilang. Coba lagi; jika masih gagal, hubungi admin/trainer.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button onClick={reset} className="rounded bg-brand-600 px-4 py-2 font-bold text-white hover:bg-brand-700">
            Coba lagi
          </button>
          <Link href="/" className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50">
            トップへ
          </Link>
        </div>
      </div>
    </div>
  );
}
