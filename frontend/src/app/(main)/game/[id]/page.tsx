'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Flag, Handshake, ChevronLeft, WifiOff, Trophy, X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useGameStore } from '@/stores/game-store';
import { useGameSocket } from '@/hooks/use-game-socket';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';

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

  useEffect(() => {
    if (game?.fen) {
      try { chessRef.current.load(game.fen); } catch {}
    }
  }, [game?.fen]);

  useEffect(() => {
    if (game?.isGameOver) {
      const timer = setTimeout(() => setShowGameOver(true), 500);
      return () => clearTimeout(timer);
    }
  }, [game?.isGameOver]);

  const [countdown, setCountdown] = useState(disconnectCountdown);
  useEffect(() => {
    setCountdown(disconnectCountdown);
    if (!opponentDisconnected) return;
    const interval = setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [opponentDisconnected, disconnectCountdown]);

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

    const chess = chessRef.current;
    const move = chess.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    if (!move) return false;

    chess.undo();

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

  return (
    <div className="max-w-4xl mx-auto">
      {opponentDisconnected && !game.isGameOver && (
        <div className="bg-warning-50 border border-warning-200 rounded-lg p-3 mb-4 flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-warning" />
          <span className="text-sm text-warning-800">
            Opponent disconnected. Auto-win in {countdown}s...
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        <div>
          <PlayerBar name={opponent?.username || 'Opponent'} rating={opponent?.rating || 1000} avatarUrl={opponent?.avatarUrl} timeMs={oppTimeMs} isActive={!isMyTurn && !game.isGameOver} isLow={oppTimeMs < 30000} />

          <div className="rounded-lg overflow-hidden shadow-lg">
            <Chessboard
              id="game-board"
              position={game.fen}
              onPieceDrop={onDrop}
              boardOrientation={isWhite ? 'white' : 'black'}
              animationDuration={200}
              boardWidth={undefined}
              customBoardStyle={{ borderRadius: '0' }}
              customDarkSquareStyle={{ backgroundColor: '#779952' }}
              customLightSquareStyle={{ backgroundColor: '#edeed1' }}
            />
          </div>

          <PlayerBar name={user?.displayName || user?.username || 'You'} rating={0} avatarUrl={user?.avatarUrl || undefined} timeMs={myTimeMs} isActive={isMyTurn && !game.isGameOver} isLow={myTimeMs < 30000} isMe />

          {!game.isGameOver && (
            <div className="flex gap-2 mt-3">
              <Button variant="outline" onClick={offerDraw} className="text-xs flex-1">
                <Handshake className="w-4 h-4 mr-1" />
                Offer Draw
              </Button>
              <Button variant="danger" onClick={() => setShowResignConfirm(true)} className="text-xs flex-1">
                <Flag className="w-4 h-4 mr-1" />
                Resign
              </Button>
            </div>
          )}

          {game.isGameOver && (
            <Button className="w-full mt-3" onClick={() => router.push('/play')}>
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back to Lobby
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {drawOfferReceived && !game.isGameOver && (
            <Card className="border-warning-200 bg-warning-50">
              <CardContent className="py-3">
                <p className="text-sm font-medium text-gray-900 mb-2">Draw offered</p>
                <div className="flex gap-2">
                  <Button onClick={acceptDraw} className="flex-1 text-xs">Accept</Button>
                  <Button variant="outline" onClick={declineDraw} className="flex-1 text-xs">Decline</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="py-3">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Moves</h3>
              <div className="max-h-72 overflow-y-auto space-y-0.5 text-xs font-mono">
                {game.moveHistory.length === 0 ? (
                  <p className="text-gray-400 text-center py-4">No moves yet</p>
                ) : (
                  groupMovePairs(game.moveHistory).map((pair, i) => (
                    <div key={i} className="flex gap-2 px-1 py-0.5 rounded hover:bg-gray-50">
                      <span className="text-gray-400 w-6 text-right">{i + 1}.</span>
                      <span className="w-14 font-medium text-gray-800">{pair[0]}</span>
                      <span className="w-14 font-medium text-gray-600">{pair[1] || ''}</span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-3">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Game Info</h3>
              <div className="text-xs text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Move</span>
                  <span className="font-medium">{game.moveNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Turn</span>
                  <span className="font-medium">{game.turn === 'w' ? 'White' : 'Black'}</span>
                </div>
                {game.isCheck && (
                  <div className="text-danger font-medium">Check!</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal isOpen={showResignConfirm} onClose={() => setShowResignConfirm(false)} title="Resign Game">
        <p className="text-sm text-gray-600 mb-4">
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

      <Modal isOpen={showGameOver} onClose={() => setShowGameOver(false)}>
        <div className="text-center py-2">
          <Trophy className={`w-12 h-12 mx-auto mb-3 ${
            game.winnerId === user?.id ? 'text-success' : game.winnerId ? 'text-danger' : 'text-gray-400'
          }`} />
          <h2 className="text-xl font-bold text-gray-900 mb-1">{getResultText()}</h2>
          <p className="text-sm text-gray-500 mb-4">{getResultReason()}</p>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => router.push('/play')}>Play Again</Button>
            <Button variant="outline" className="flex-1" onClick={() => setShowGameOver(false)}>Review</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function PlayerBar({
  name, rating, avatarUrl, timeMs, isActive, isLow, isMe,
}: {
  name: string; rating: number; avatarUrl?: string;
  timeMs: number; isActive: boolean; isLow: boolean; isMe?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between py-2 px-3 rounded-lg my-1 ${
      isActive ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50'
    }`}>
      <div className="flex items-center gap-2">
        <Avatar src={avatarUrl} name={name} size="sm" />
        <div>
          <p className="text-sm font-semibold text-gray-900">
            {name}
            {isMe && <span className="text-primary ml-1">(You)</span>}
          </p>
          {rating > 0 && <p className="text-[10px] text-gray-500">ELO: {rating}</p>}
        </div>
      </div>
      <div className={`font-mono text-lg font-bold px-3 py-1 rounded ${
        isLow ? 'bg-danger-50 text-danger' : 'text-gray-900'
      }`}>
        {formatTime(timeMs)}
      </div>
    </div>
  );
}

function groupMovePairs(moves: string[]): [string, string?][] {
  const pairs: [string, string?][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }
  return pairs;
}
