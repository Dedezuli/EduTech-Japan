import { listExams, listKotobaResults, listResults } from "@/lib/db";
import { listDecks } from "@/lib/kotoba";
import { requireUser } from "@/lib/userAuth";
import { AppShell } from "@/components/AppShell";
import { ProgressView } from "@/components/ProgressView";
import { KotobaProgress } from "@/components/KotobaProgress";

export const dynamic = "force-dynamic";

/** Perkembangan peserta sendiri: paket ujian + kotoba. */
export default async function MyProgressPage() {
  const user = await requireUser("/progress");
  const [exams, results, decks, kotoba] = await Promise.all([
    listExams(),
    listResults({ userId: user.id }),
    listDecks(),
    listKotobaResults({ userId: user.id }),
  ]);
  return (
    <AppShell active="/progress" userName={user.name}>
      <h1 className="mb-4 text-2xl font-bold">
        Perkembangan saya <span className="text-lg font-medium text-gray-500">学習状況</span>
      </h1>
      <div className="space-y-5">
        <ProgressView user={user} exams={exams.filter((e) => e.questions.length > 0)} results={results} />
        <KotobaProgress decks={decks} results={kotoba} />
      </div>
    </AppShell>
  );
}
