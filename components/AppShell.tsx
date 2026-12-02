import Link from "next/link";
import { userLogout } from "@/app/actions";

const NAV = [
  { href: "/", label: "Paket Ujian", ja: "試験" },
  { href: "/kotoba", label: "Kotoba", ja: "語彙" },
  { href: "/progress", label: "Perkembangan", ja: "学習状況" },
] as const;

/** Kerangka halaman peserta: header, navigasi antar bagian, isi. */
export function AppShell({
  active,
  userName,
  children,
  wide = false,
}: {
  active: "/" | "/kotoba" | "/progress";
  userName: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-black text-white print:hidden">
        <div className={`mx-auto flex items-center gap-3 px-4 py-3 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
          <Link href="/" className="shrink-0 text-xl font-bold whitespace-nowrap">
            eduTech <span className="text-brand-500">CBT</span>
          </Link>
          <span className="ml-auto min-w-0 truncate text-sm text-gray-300">{userName}</span>
          <form action={userLogout}>
            <button className="shrink-0 rounded border border-gray-500 px-3 py-1 text-sm whitespace-nowrap text-gray-200 hover:bg-white/10">
              ログアウト
            </button>
          </form>
        </div>
        <nav className="bg-brand-600" aria-label="Menu utama">
          <ul className={`mx-auto flex px-2 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
            {NAV.map((n) => {
              const on = n.href === active;
              return (
                <li key={n.href} className="flex-1 sm:flex-none">
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`block px-3 py-2 text-center text-sm font-bold sm:px-5 ${
                      on ? "bg-gray-50 text-brand-700" : "text-white hover:bg-brand-700"
                    }`}
                  >
                    {n.label}
                    <span className="ml-1 hidden font-normal opacity-80 sm:inline">{n.ja}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main className={`mx-auto p-4 sm:p-6 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>{children}</main>
      <footer className="pb-6 text-center text-xs text-gray-400 print:hidden">eduTech CBT · Japanwork.idn</footer>
    </div>
  );
}
