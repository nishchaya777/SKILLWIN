import { Injectable } from '@nestjs/common';
import { Chess } from 'chess.js';
import { ChessGameState, GameResultType } from '@skillwin/shared';

@Injectable()
export class ChessEngineService {
  createNewGame(): ChessGameState {
    const chess = new Chess();
    return {
      fen: chess.fen(),
      pgn: '',
      moveCount: 0,
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
      isDraw: false,
      turn: 'w',
    };
  }

  validateAndApplyMove(
    fen: string,
    moveSAN: string,
  ): { valid: boolean; newState?: ChessGameState; san?: string; error?: string } {
    const chess = new Chess(fen);

    try {
      const move = chess.move(moveSAN);
      if (!move) {
        return { valid: false, error: 'Invalid move' };
      }

      return {
        valid: true,
        san: move.san,
        newState: {
          fen: chess.fen(),
          pgn: chess.pgn(),
          moveCount: chess.moveNumber(),
          isCheck: chess.isCheck(),
          isCheckmate: chess.isCheckmate(),
          isStalemate: chess.isStalemate(),
          isDraw: chess.isDraw(),
          turn: chess.turn() as 'w' | 'b',
        },
      };
    } catch (error: any) {
      return { valid: false, error: error.message || 'Invalid move' };
    }
  }

  isGameOver(fen: string): { over: boolean; reason?: GameResultType } {
    const chess = new Chess(fen);

    if (chess.isCheckmate()) {
      return { over: true, reason: GameResultType.CHECKMATE };
    }
    if (chess.isStalemate()) {
      return { over: true, reason: GameResultType.STALEMATE };
    }
    if (chess.isDraw()) {
      if (chess.isThreefoldRepetition()) {
        return { over: true, reason: GameResultType.DRAW_REPETITION };
      }
      return { over: true, reason: GameResultType.DRAW_50_MOVE };
    }

    return { over: false };
  }

  getPlayerColor(userId: string, player1Id: string): 'w' | 'b' {
    return userId === player1Id ? 'w' : 'b';
  }
}
