import { NextResponse } from 'next/server';

const ESPN_SCOREBOARD_URL =
  'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard';

type Game = {
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  clock: string | null;
};

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const response = await fetch(ESPN_SCOREBOARD_URL, {
      // We want fresh scores on each request
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          error: 'Failed to fetch scores from ESPN.',
        },
        { status: 502 },
      );
    }

    const data: any = await response.json();

    if (!data || !Array.isArray(data.events)) {
      return NextResponse.json<{ games: Game[] }>({ games: [] });
    }

    const games: Game[] = data.events.map((event: any): Game => {
      const competition = Array.isArray(event.competitions)
        ? event.competitions[0]
        : undefined;

      const competitors = Array.isArray(competition?.competitors)
        ? competition.competitors
        : [];

      const home = competitors.find(
        (team: any) => team.homeAway === 'home',
      );
      const away = competitors.find(
        (team: any) => team.homeAway === 'away',
      );

      const homeTeamName =
        home?.team?.displayName ??
        home?.team?.name ??
        'Home';
      const awayTeamName =
        away?.team?.displayName ??
        away?.team?.name ??
        'Away';

      const homeScore =
        typeof home?.score === 'string'
          ? Number(home.score)
          : typeof home?.score === 'number'
          ? home.score
          : null;

      const awayScore =
        typeof away?.score === 'string'
          ? Number(away.score)
          : typeof away?.score === 'number'
          ? away.score
          : null;

      const statusFromCompetition =
        competition?.status?.type?.shortDetail ??
        competition?.status?.type?.detail ??
        competition?.status?.type?.description;

      const statusFromEvent =
        event?.status?.type?.shortDetail ??
        event?.status?.type?.detail ??
        event?.status?.type?.description;

      const status =
        statusFromCompetition ??
        statusFromEvent ??
        'Scheduled';

      const clockFromCompetition =
        competition?.status?.displayClock ??
        competition?.status?.clock;

      const clockFromEvent =
        event?.status?.displayClock ??
        event?.status?.clock;

      const clock =
        typeof clockFromCompetition === 'string'
          ? clockFromCompetition
          : typeof clockFromEvent === 'string'
          ? clockFromEvent
          : null;

      return {
        homeTeam: homeTeamName,
        awayTeam: awayTeamName,
        homeScore,
        awayScore,
        status,
        clock,
      };
    });

    return NextResponse.json<{ games: Game[] }>({ games });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Unexpected error while fetching scores.',
      },
      { status: 500 },
    );
  }
}

