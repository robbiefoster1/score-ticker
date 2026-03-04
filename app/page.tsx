'use client';

import { useEffect, useState } from 'react';

type Game = {
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  clock: string | null;
};

type ScoresResponse = {
  games: Game[];
  error?: string;
};

function formatStatus(status: string): string {
  if (!status) return 'SCHEDULED';

  const lower = status.toLowerCase();

  if (lower.includes('final')) return 'FINAL';
  if (lower.includes('postponed')) return 'POSTPONED';
  if (lower.includes('canceled') || lower.includes('cancelled')) {
    return 'CANCELED';
  }

  if (
    lower.includes('scheduled') ||
    lower.includes('tbd') ||
    lower.includes('delayed')
  ) {
    return 'SCHEDULED';
  }

  return 'LIVE';
}

export default function ScoreboardPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchScores = async () => {
      try {
        const res = await fetch('/api/scores');

        if (!res.ok) {
          const message = `Failed to load scores (${res.status})`;
          if (!isMounted) return;
          setError(message);
          setGames([]);
          return;
        }

        const data: ScoresResponse = await res.json();

        if (!isMounted) return;

        if (data.error) {
          setError(data.error);
          setGames([]);
        } else {
          setError(null);
          setGames(Array.isArray(data.games) ? data.games : []);
          setLastUpdated(new Date());
        }
      } catch (err) {
        if (!isMounted) return;
        setError('Unable to fetch scores. Please try again.');
        setGames([]);
      } finally {
        if (!isMounted) return;
        setLoading(false);
      }
    };

    // Initial fetch
    fetchScores();

    // Poll every 30 seconds
    const intervalId = setInterval(fetchScores, 30_000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#1A1A2E] text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-wide text-white sm:text-3xl">
              NCAAM Live Scoreboard
            </h1>
            <p className="text-sm text-gray-300">
              Live scores updated every 30 seconds.
            </p>
          </div>

          <div className="text-xs text-gray-300">
            <span className="mr-1 font-medium text-[#E8650A]">
              Last updated:
            </span>
            {lastUpdated ? (
              <span>
                {lastUpdated.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            ) : (
              <span>—</span>
            )}
          </div>
        </header>

        {loading && (
          <div className="flex flex-1 items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E8650A] border-t-transparent" />
              <p className="text-sm text-gray-300">Loading scores…</p>
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-red-500/60 bg-red-900/30 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        )}

        {!loading && !error && games.length === 0 && (
          <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-gray-200">
            No games found for the selected day.
          </div>
        )}

        {!loading && !error && games.length > 0 && (
          <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game, index) => {
              const statusLabel = formatStatus(game.status);
              const isLive = statusLabel === 'LIVE';

              return (
                <article
                  key={`${game.homeTeam}-${game.awayTeam}-${index}`}
                  className="flex flex-col justify-between rounded-xl border border-[#E8650A]/40 bg-[#111827] px-4 py-3 shadow-md shadow-black/40 transition-transform hover:-translate-y-0.5 hover:border-[#E8650A] hover:shadow-lg"
                >
                  <header className="mb-2 flex items-center justify-between text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide ${
                        isLive
                          ? 'bg-[#E8650A] text-black'
                          : statusLabel === 'FINAL'
                          ? 'bg-green-500/90 text-black'
                          : 'bg-gray-500/60 text-white'
                      }`}
                    >
                      {statusLabel}
                    </span>
                    {isLive && game.clock && (
                      <span className="text-[0.7rem] font-medium text-[#E8650A]">
                        {game.clock}
                      </span>
                    )}
                  </header>

                  <div className="mb-3 flex flex-col gap-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-gray-200">
                        {game.awayTeam}
                      </span>
                      <span className="min-w-[2.5rem] text-right text-lg font-extrabold text-white">
                        {game.awayScore ?? '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-gray-200">
                        {game.homeTeam}
                      </span>
                      <span className="min-w-[2.5rem] text-right text-lg font-extrabold text-white">
                        {game.homeScore ?? '—'}
                      </span>
                    </div>
                  </div>

                  {!isLive && game.clock && (
                    <footer className="mt-auto text-[0.7rem] text-gray-400">
                      {game.clock}
                    </footer>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
