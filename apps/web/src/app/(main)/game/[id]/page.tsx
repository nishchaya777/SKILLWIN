'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Flag, Handshake, ChevronLeft, WifiOff, Trophy, X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useGameStore } from '@/stores/game-store';
import { useGameSocket } from '@/hooks/use-game-socket';
import { cn } from '@/lib/cn';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';

function formatTime(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;
  const { user } = useAuthStore();
  const {
    game, opponent, drawOfferReceived, opponentDisconnected, disconnectCountdown,
  } = useGameStore();
  const { makeMove, resign, offerDraw, acceptDraw, declineDraw } = useGameSocket(sessionId);

  const [showResignConfirm, setShowResignConfirm] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const chessRef = useRef(new Chess());

  // Keep chess.js in sync with server FEN (for legal move hints)
  useEffect(() => {
    if (game?.fen) {
      try { chessRef.current.load(game.fen); } catch {}
    }
  }, [game?.fen]);

  // Show game over modal when game ends
  useEffect(() => {
    if (game?.isGameOver) {
      const timer = setTimeout(() => setShowGameOver(true), 500);
      return () => clearTimeout(timer);
    }
  }, [game?.isGameOver]);

  // Disconnect countdown timer
  const [countdown, setCountdown] = useState(disconnectCountdown);
  useEffect(() => {
    setCountdown(disconnectCountdown);
    if (!opponentDisconnected) return;
    const interval = setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [opponentDisconnected, disconnectCountdown]);

  // Clock tick
  const [displayClocks, setDisplayClocks] = useState({ p1: 0, p2: 0 });
  useEffect(() => {
    if (!game) return;
    setDisplayClocks({ p1: game.player1TimeMs, p2: game.player2TimeMs });
    if (game.isGameOver) return;

    const interval = setInterval(() => {
      setDisplayClocks((prev) => {
        const isP1Turn = game.turn === 'w';
        return {
          p1: isP1Turn ? Math.max(0, prev.p1 - 100) : prev.p1,
          p2: !isP1Turn ? Math.max(0, prev.p2 - 100) : prev.p2,
        };
      });
    }, 100);
    return () => clearInterval(interval);
  }, [game?.turn, game?.player1TimeMs, game?.player2TimeMs, game?.isGameOver, game]);

  if (!game) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }

  const isWhite = game.playerColor === 'w';
  const myTimeMs = isWhite ? displayClocks.p1 : displayClocks.p2;
  const oppTimeMs = isWhite ? displayClocks.p2 : displayClocks.p1;
  const isMyTurn = game.turn === game.playerColor;

  function onDrop(sourceSquare: string, targetSquare: string) {
    if (game?.isGameOver || !isMyTurn) return false;

    // Client-side legal move check for UX
    const chess = chessRef.current;
    const move = chess.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    if (!move) return false;

    // Undo the client-side move -- server is authoritative
    chess.undo();

    // Detect promotion
    const piece = chess.get(sourceSquare as any);
    const isPromotion = piece?.type === 'p' &&
      ((piece.color === 'w' && targetSquare[1] === '8') ||
       (piece.color === 'b' && targetSquare[1] === '1'));

    makeMove(sourceSquare, targetSquare, isPromotion ? 'q' : undefined);
    return true;
  }

  function getResultText() {
    if (!game?.result) return '';
    if (game.winnerId === user?.id) return 'You Won!';
    if (game.winnerId && game.winnerId !== user?.id) return 'You Lost';
    return 'Draw';
  }

  function getResultReason() {
    if (!game?.result) return '';
    return game.result.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  }

  const isWin = game.winnerId === user?.id;
  const isDraw = game.isGameOver && !game.winnerId;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Opponent Disconnected Banner */}
      <AnimatePresence>
        {opponentDisconnected && !game.isGameOver && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="bg-warning/10 border border-warning/20 rounded-lg p-3 mb-4 flex items-center gap-2"
          >
            <WifiOff className="w-4 h-4 text-warning" />
            <span className="text-sm text-warning-400">
              Opponent disconnected. Auto-win in <span className="font-mono font-bold">{countdown}s</span>...
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        {/* Board Column */}
        <div>
          {/* Opponent Info Bar */}
          <PlayerBar
            name={opponent?.username || 'Opponent'}
            rating={opponent?.rating || 1000}
            avatarUrl={opponent?.avatarUrl}
            timeMs={oppTimeMs}
            isActive={!isMyTurn && !game.isGameOver}
            isLow={oppTimeMs < 30000}
          />

          {/* Chess Board */}
          <div className="rounded-lg overflow-hidden shadow-2xl shadow-black/40 ring-1 ring-surface-200">
            <Chessboard
              id="game-board"
              position={game.fen}
              onPieceDrop={onDrop}
              boardOrientation={isWhite ? 'white' : 'black'}
              animationDuration={200}
              boardWidth={undefined}
              customBoardStyle={{ borderRadius: '0' }}
              customDarkSquareStyle={{ backgroundColor: '#4a5568' }}
              customLightSquareStyle={{ backgroundColor: '#718096' }}
            />
          </div>

          {/* My Info Bar */}
          <PlayerBar
            name={user?.displayName || user?.username || 'You'}
            rating={0}
            avatarUrl={user?.avatarUrl || undefined}
            timeMs={myTimeMs}
            isActive={isMyTurn && !game.isGameOver}
            isLow={myTimeMs < 30000}
            isMe
          />

          {/* Action Buttons */}
          {!game.isGameOver && (
            <div className="flex gap-2 mt-3">
              <Button
                variant="outline"
                onClick={offerDraw}
                className="text-xs flex-1"
              >
                <Handshake className="w-4 h-4 mr-1" />
                Offer Draw
              </Button>
              <Button
                variant="danger"
                onClick={() => setShowResignConfirm(true)}
                className="text-xs flex-1"
              >
                <Flag className="w-4 h-4 mr-1" />
                Resign
              </Button>
            </div>
          )}

          {game.isGameOver && (
            <GlowButton className="w-full mt-3" onClick={() => router.push('/play')}>
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back to Lobby
            </GlowButton>
          )}
        </div>

        {/* Side Panel: Moves + Draw Offer */}
        <div className="space-y-3">
          {/* Draw Offer Received */}
          <AnimatePresence>
            {drawOfferReceived && !game.isGameOver && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <GlassCard padding="sm" className="border-warning/20">
                  <p className="text-sm font-medium text-slate-100 mb-2">Draw offered</p>
                  <div className="flex gap-2">
                    <GlowButton onClick={acceptDraw} className="flex-1 text-xs" size="md">
                      Accept
                    </GlowButton>
                    <Button variant="outline" onClick={declineDraw} className="flex-1 text-xs">
                      Decline
                    </Button>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Move History */}
          <Card>
            <CardContent className="py-3">
              <h3 className="text-sm font-semibold text-slate-200 mb-2">Moves</h3>
              <div className="max-h-72 overflow-y-auto space-y-0.5 text-xs font-mono bg-surface rounded-lg p-2">
                {game.moveHistory.length === 0 ? (
                  <p className="text-slate-500 text-center py-4">No moves yet</p>
                ) : (
                  groupMovePairs(game.moveHistory).map((pair, i) => (
                    <div key={i} className="flex gap-2 px-1 py-0.5 rounded hover:bg-surface-200/30">
                      <span className="text-slate-500 w-6 text-right">{i + 1}.</span>
                      <span className="w-14 font-medium text-slate-200">{pair[0]}</span>
                      <span className="w-14 font-medium text-slate-400">{pair[1] || ''}</span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Game Info */}
          <Card>
            <CardContent className="py-3">
              <h3 className="text-sm font-semibold text-slate-200 mb-2">Game Info</h3>
              <div className="text-xs text-slate-400 space-y-1.5">
                <div className="flex justify-between">
                  <span>Move</span>
                  <span className="font-mono font-medium text-slate-200">{game.moveNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Turn</span>
                  <span className="font-medium text-slate-200">{game.turn === 'w' ? 'White' : 'Black'}</span>
                </div>
                {game.isCheck && (
                  <Badge variant="danger" className="mt-1">Check!</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Resign Confirmation Modal */}
      <Modal isOpen={showResignConfirm} onClose={() => setShowResignConfirm(false)} title="Resign Game">
        <p className="text-sm text-slate-400 mb-4">
          Are you sure you want to resign? This will count as a loss.
        </p>
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1" onClick={() => { resign(); setShowResignConfirm(false); }}>
            Yes, Resign
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => setShowResignConfirm(false)}>
            Cancel
          </Button>
        </div>
      </Modal>

      {/* Game Over Modal */}
      <Modal isOpen={showGameOver} onClose={() => setShowGameOver(false)}>
        <div className="text-center py-2">
          {/* Gradient header for winner */}
          <div className={cn(
            'mx-auto mb-4 w-16 h-16 rounded-full flex items-center justify-center',
            isWin
              ? 'bg-gradient-to-br from-success/30 to-accent/20 shadow-glow-sm'
              : isDraw
                ? 'bg-surface-200'
                : 'bg-gradient-to-br from-danger/30 to-danger/10',
          )}>
            <Trophy className={cn(
              'w-8 h-8',
              isWin ? 'text-success' : game.winnerId ? 'text-danger' : 'text-slate-400',
            )} />
          </div>
          <GradientText
            as="h2"
            from={isWin ? 'from-success' : isDraw ? 'from-slate-300' : 'from-danger'}
            to={isWin ? 'to-accent' : isDraw ? 'to-slate-400' : 'to-danger-400'}
            className="text-xl font-bold mb-1"
          >
            {getResultText()}
          </GradientText>
          <p className="text-sm text-slate-400 mb-6">{getResultReason()}</p>
          <div className="flex gap-2">
            <GlowButton className="flex-1" onClick={() => router.push('/play')}>
              Play Again
            </GlowButton>
            <Button variant="outline" className="flex-1" onClick={() => setShowGameOver(false)}>
              Review
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* --- Helper Components --- */

function PlayerBar({
  name, rating, avatarUrl, timeMs, isActive, isLow, isMe,
}: {
  name: string; rating: number; avatarUrl?: string;
  timeMs: number; isActive: boolean; isLow: boolean; isMe?: boolean;
}) {
  return (
    <GlassCard
      padding="sm"
      className={cn(
        'flex items-center justify-between py-2 px-3 my-1 transition-all duration-200',
        isActive && 'shadow-glow-sm border-primary/30',
      )}
    >
      <div className="flex items-center gap-2">
        <Avatar src={avatarUrl} name={name} size="sm" />
        <div>
          <p className="text-sm font-semibold text-slate-100">
            {name}
            {isMe && <span className="text-primary-400 ml-1">(You)</span>}
          </p>
          {rating > 0 && <p className="text-[10px] text-slate-500">ELO: {rating}</p>}
        </div>
      </div>
      <div className={cn(
        'font-mono text-lg font-bold px-3 py-1 rounded-lg',
        isLow
          ? 'bg-danger/10 text-danger animate-pulse'
          : 'text-slate-100',
      )}>
        {formatTime(timeMs)}
      </div>
    </GlassCard>
  );
}

function groupMovePairs(moves: string[]): [string, string?][] {
  const pairs: [string, string?][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }
  return pairs;
}
