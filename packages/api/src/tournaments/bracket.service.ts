import { Injectable } from '@nestjs/common';
import { MatchPairing, RoundStructure } from '@skillwin/shared';

interface SeedEntry {
  userId: string;
  rating: number;
}

@Injectable()
export class BracketService {
  generateSingleEliminationBracket(entries: SeedEntry[]): RoundStructure[] {
    // Sort by rating descending (top seeds first)
    const sorted = [...entries].sort((a, b) => b.rating - a.rating);

    // Pad to next power of 2 for proper bracket
    const bracketSize = this.nextPowerOf2(sorted.length);
    const byes = bracketSize - sorted.length;

    // Seed pairing: 1 vs N, 2 vs N-1, etc.
    const firstRoundMatches: MatchPairing[] = [];
    for (let i = 0; i < bracketSize / 2; i++) {
      const player1 = sorted[i];
      const player2Index = bracketSize - 1 - i;
      const player2 = sorted[player2Index];

      if (!player2) {
        // Bye - player1 advances automatically
        firstRoundMatches.push({
          player1Id: player1.userId,
          player2Id: '',
          isBye: true,
        });
      } else {
        firstRoundMatches.push({
          player1Id: player1.userId,
          player2Id: player2.userId,
          isBye: false,
        });
      }
    }

    // Calculate total rounds
    const totalRounds = Math.log2(bracketSize);
    const rounds: RoundStructure[] = [];

    rounds.push({
      roundNumber: 1,
      matches: firstRoundMatches,
      status: 'pending',
    });

    // Placeholder rounds (matches will be filled as tournament progresses)
    for (let r = 2; r <= totalRounds; r++) {
      const matchCount = bracketSize / Math.pow(2, r);
      const placeholderMatches: MatchPairing[] = Array.from(
        { length: matchCount },
        () => ({ player1Id: '', player2Id: '', isBye: false }),
      );

      rounds.push({
        roundNumber: r,
        matches: placeholderMatches,
        status: 'pending',
      });
    }

    return rounds;
  }

  generateSwissPairings(
    entries: Array<{ userId: string; score: number; rating: number; opponents: string[] }>,
    roundNumber: number,
  ): MatchPairing[] {
    // Sort by score descending, then by rating
    const sorted = [...entries].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.rating - a.rating;
    });

    const paired = new Set<string>();
    const matches: MatchPairing[] = [];

    for (let i = 0; i < sorted.length; i++) {
      if (paired.has(sorted[i].userId)) continue;

      // Find the closest unpaired opponent who hasn't been faced yet
      for (let j = i + 1; j < sorted.length; j++) {
        if (paired.has(sorted[j].userId)) continue;
        if (sorted[i].opponents.includes(sorted[j].userId)) continue;

        matches.push({
          player1Id: sorted[i].userId,
          player2Id: sorted[j].userId,
          isBye: false,
        });

        paired.add(sorted[i].userId);
        paired.add(sorted[j].userId);
        break;
      }

      // If no valid opponent found, give a bye
      if (!paired.has(sorted[i].userId)) {
        matches.push({
          player1Id: sorted[i].userId,
          player2Id: '',
          isBye: true,
        });
        paired.add(sorted[i].userId);
      }
    }

    return matches;
  }

  advanceSingleElimination(
    rounds: RoundStructure[],
    completedRound: number,
    winners: string[],
  ): RoundStructure[] {
    const nextRoundIndex = completedRound; // 0-indexed next round
    if (nextRoundIndex >= rounds.length) return rounds;

    const nextRound = rounds[nextRoundIndex];
    const matches: MatchPairing[] = [];

    for (let i = 0; i < winners.length; i += 2) {
      const player1 = winners[i];
      const player2 = winners[i + 1];

      if (!player2) {
        matches.push({ player1Id: player1, player2Id: '', isBye: true });
      } else {
        matches.push({ player1Id: player1, player2Id: player2, isBye: false });
      }
    }

    nextRound.matches = matches;
    nextRound.status = 'pending';

    return rounds;
  }

  private nextPowerOf2(n: number): number {
    let power = 1;
    while (power < n) power *= 2;
    return power;
  }
}
