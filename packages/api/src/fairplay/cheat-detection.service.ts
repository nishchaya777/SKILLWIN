import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  FraudFlagType,
  FraudSeverity,
  RAPID_MOVE_THRESHOLD_MS,
  TAB_SWITCH_THRESHOLD,
  TIMING_CONSISTENCY_THRESHOLD,
} from '@skillwin/shared';

interface AnalysisResult {
  cheatScore: number;
  flags: Array<{
    type: FraudFlagType;
    severity: FraudSeverity;
    confidence: number;
    details: Record<string, any>;
  }>;
}

@Injectable()
export class CheatDetectionService {
  private readonly logger = new Logger(CheatDetectionService.name);

  constructor(private readonly prisma: PrismaService) {}

  async analyzeSession(sessionId: string): Promise<AnalysisResult> {
    const moves = await this.prisma.gameMove.findMany({
      where: { sessionId },
      orderBy: { moveNumber: 'asc' },
    });

    if (moves.length < 5) {
      return { cheatScore: 0, flags: [] };
    }

    const flags: AnalysisResult['flags'] = [];
    let totalScore = 0;

    // 1. Rapid move detection
    const rapidResult = this.detectRapidMoves(moves);
    if (rapidResult) {
      flags.push(rapidResult);
      totalScore += rapidResult.confidence * 0.3;
    }

    // 2. Tab switch detection
    const tabResult = this.detectTabSwitching(moves);
    if (tabResult) {
      flags.push(tabResult);
      totalScore += tabResult.confidence * 0.25;
    }

    // 3. Focus loss detection
    const focusResult = this.detectFocusLoss(moves);
    if (focusResult) {
      flags.push(focusResult);
      totalScore += focusResult.confidence * 0.2;
    }

    // 4. Timing consistency (too uniform = bot-like)
    const timingResult = this.detectTimingConsistency(moves);
    if (timingResult) {
      flags.push(timingResult);
      totalScore += timingResult.confidence * 0.25;
    }

    const cheatScore = Math.min(100, Math.round(totalScore));

    return { cheatScore, flags };
  }

  private detectRapidMoves(moves: any[]): AnalysisResult['flags'][0] | null {
    // After move 10, rapid moves in complex positions are suspicious
    const suspiciousMoves = moves.filter(
      (m) => m.moveNumber > 10 && m.timeTakenMs > 0 && m.timeTakenMs < RAPID_MOVE_THRESHOLD_MS,
    );

    const ratio = suspiciousMoves.length / moves.filter((m) => m.moveNumber > 10).length;

    if (ratio > 0.4) {
      const severity = ratio > 0.7 ? FraudSeverity.HIGH : FraudSeverity.MEDIUM;
      return {
        type: FraudFlagType.RAPID_MOVES,
        severity,
        confidence: Math.round(ratio * 100),
        details: {
          rapidMoveCount: suspiciousMoves.length,
          totalMovesAnalyzed: moves.filter((m) => m.moveNumber > 10).length,
          ratio: Math.round(ratio * 100) / 100,
          thresholdMs: RAPID_MOVE_THRESHOLD_MS,
        },
      };
    }

    return null;
  }

  private detectTabSwitching(moves: any[]): AnalysisResult['flags'][0] | null {
    const totalTabSwitches = moves.reduce((sum, m) => sum + (m.tabSwitches || 0), 0);

    if (totalTabSwitches > TAB_SWITCH_THRESHOLD) {
      const severity = totalTabSwitches > TAB_SWITCH_THRESHOLD * 2
        ? FraudSeverity.HIGH
        : FraudSeverity.MEDIUM;
      const confidence = Math.min(100, Math.round((totalTabSwitches / TAB_SWITCH_THRESHOLD) * 50));

      return {
        type: FraudFlagType.TAB_SWITCHING,
        severity,
        confidence,
        details: {
          totalTabSwitches,
          threshold: TAB_SWITCH_THRESHOLD,
          movesWithSwitches: moves.filter((m) => (m.tabSwitches || 0) > 0).length,
        },
      };
    }

    return null;
  }

  private detectFocusLoss(moves: any[]): AnalysisResult['flags'][0] | null {
    const focusLostMoves = moves.filter((m) => m.focusLost);
    const ratio = focusLostMoves.length / moves.length;

    if (ratio > 0.3) {
      return {
        type: FraudFlagType.FOCUS_LOSS,
        severity: ratio > 0.6 ? FraudSeverity.MEDIUM : FraudSeverity.LOW,
        confidence: Math.round(ratio * 80),
        details: {
          focusLostCount: focusLostMoves.length,
          totalMoves: moves.length,
          ratio: Math.round(ratio * 100) / 100,
        },
      };
    }

    return null;
  }

  private detectTimingConsistency(moves: any[]): AnalysisResult['flags'][0] | null {
    const timings = moves
      .filter((m) => m.timeTakenMs > 0 && m.moveNumber > 5)
      .map((m) => m.timeTakenMs);

    if (timings.length < 10) return null;

    const mean = timings.reduce((a, b) => a + b, 0) / timings.length;
    const variance = timings.reduce((sum, t) => sum + Math.pow(t - mean, 2), 0) / timings.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / mean; // Coefficient of variation

    // Very low CV = suspiciously consistent (bot-like)
    if (cv < TIMING_CONSISTENCY_THRESHOLD) {
      return {
        type: FraudFlagType.TIMING_CONSISTENCY,
        severity: cv < 0.08 ? FraudSeverity.HIGH : FraudSeverity.MEDIUM,
        confidence: Math.round((1 - cv / TIMING_CONSISTENCY_THRESHOLD) * 80),
        details: {
          coefficientOfVariation: Math.round(cv * 1000) / 1000,
          threshold: TIMING_CONSISTENCY_THRESHOLD,
          meanTimeMs: Math.round(mean),
          stdDevMs: Math.round(stdDev),
          samplesAnalyzed: timings.length,
        },
      };
    }

    return null;
  }
}
