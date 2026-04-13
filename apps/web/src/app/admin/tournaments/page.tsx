'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type TournamentStatus = 'upcoming' | 'active' | 'completed';
type GameType = 'chess' | 'quiz' | 'strategy';

interface Tournament {
  id: string;
  name: string;
  game: GameType;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  currentPlayers: number;
  status: TournamentStatus;
  startTime: string;
  propertyName?: string;
}

interface TournamentMeta {
  total: number;
  page: number;
  totalPages: number;
}

interface CreateTournamentForm {
  name: string;
  game: GameType;
  entryFee: string;
  maxPlayers: string;
  startTime: string;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_TABS: { label: string; value: TournamentStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
];

const STATUS_BADGE_MAP: Record<
  TournamentStatus,
  'warning' | 'success' | 'info'
> = {
  upcoming: 'warning',
  active: 'success',
  completed: 'info',
};

const GAME_BADGE_MAP: Record<GameType, 'info' | 'success' | 'premium'> = {
  chess: 'info',
  quiz: 'success',
  strategy: 'premium',
};

const GAME_OPTIONS: { label: string; value: GameType }[] = [
  { label: 'Chess', value: 'chess' },
  { label: 'Quiz', value: 'quiz' },
  { label: 'Strategy', value: 'strategy' },
];

const INITIAL_FORM: CreateTournamentForm = {
  name: '',
  game: 'chess',
  entryFee: '',
  maxPlayers: '',
  startTime: '',
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function TournamentsPage() {
  /* ---- Local state (no store -- uses apiClient directly) ---- */
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [meta, setMeta] = useState<TournamentMeta>({
    total: 0,
    page: 1,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TournamentStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateTournamentForm>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof CreateTournamentForm, string>>
  >({});
  const [creating, setCreating] = useState(false);

  /* ---- Fetch tournaments ---- */
  const fetchTournaments = useCallback(
    async (pageNum: number, status?: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(pageNum) });
        if (status) params.set('status', status);
        const res = await apiClient.get(
          `/admin/tournaments?${params.toString()}`,
        );
        const data = res.data || res;
        setTournaments((data as any).data || []);
        setMeta(
          (data as any).meta || { total: 0, page: 1, totalPages: 0 },
        );
      } catch (err: any) {
        setError(err.message || 'Failed to load tournaments');
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const statusFilter = activeTab === 'all' ? undefined : activeTab;
    fetchTournaments(page, statusFilter);
  }, [fetchTournaments, page, activeTab]);

  /* ---- Tab change ---- */
  const handleTabChange = useCallback((tab: TournamentStatus | 'all') => {
    setActiveTab(tab);
    setPage(1);
  }, []);

  /* ---- Form helpers ---- */
  const updateField = useCallback(
    <K extends keyof CreateTournamentForm>(
      field: K,
      value: CreateTournamentForm[K],
    ) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    },
    [],
  );

  const validateForm = useCallback((): boolean => {
    const errors: Partial<Record<keyof CreateTournamentForm, string>> = {};
    if (!form.name.trim()) errors.name = 'Tournament name is required';
    if (!form.entryFee || Number(form.entryFee) < 0)
      errors.entryFee = 'Valid entry fee is required';
    if (!form.maxPlayers || Number(form.maxPlayers) < 2)
      errors.maxPlayers = 'At least 2 players required';
    if (!form.startTime) errors.startTime = 'Start time is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [form]);

  /* ---- Create tournament ---- */
  const handleCreate = useCallback(async () => {
    if (!validateForm()) return;
    setCreating(true);
    try {
      await apiClient.post('/admin/tournaments', {
        name: form.name.trim(),
        game: form.game,
        entryFee: Number(form.entryFee),
        maxPlayers: Number(form.maxPlayers),
        startTime: new Date(form.startTime).toISOString(),
      });
      toast.success('Tournament created successfully');
      setShowCreate(false);
      setForm(INITIAL_FORM);
      setFormErrors({});
      // Refetch current list
      const statusFilter = activeTab === 'all' ? undefined : activeTab;
      fetchTournaments(page, statusFilter);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create tournament');
    } finally {
      setCreating(false);
    }
  }, [form, validateForm, activeTab, page, fetchTournaments]);

  /* ---- Close create modal ---- */
  const closeCreate = useCallback(() => {
    setShowCreate(false);
    setForm(INITIAL_FORM);
    setFormErrors({});
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Full-page loading state                                          */
  /* ---------------------------------------------------------------- */

  if (isLoading && tournaments.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div
        variants={item}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-100 font-heading">
            Tournament Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create, monitor, and manage platform tournaments
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Create Tournament
        </Button>
      </motion.div>

      {/* Error banner */}
      {error && (
        <motion.div variants={item}>
          <div className="bg-danger/10 border border-danger/20 rounded-xl px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-danger-400">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-xs text-danger-400 hover:text-danger-300 font-medium"
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* Filter tabs */}
      <motion.div variants={item} className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => handleTabChange(tab.value)}
            className={cn(
              'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              activeTab === tab.value
                ? 'bg-primary text-white'
                : 'bg-surface-200/30 text-slate-400 hover:bg-surface-200/50 hover:text-slate-200',
            )}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Data table */}
      <motion.div variants={item}>
        <Card variant="default">
          <CardContent className="p-0">
            {tournaments.length === 0 ? (
              <EmptyState
                icon={<Trophy className="w-10 h-10" />}
                title="No tournaments found"
                description={
                  activeTab === 'all'
                    ? 'No tournaments have been created yet.'
                    : `No ${activeTab} tournaments to display.`
                }
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowCreate(true)}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Create Tournament
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-surface-200">
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Game
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Entry Fee
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Prize Pool
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Players
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Start Time
                      </th>
                      <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Property
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {tournaments.map((t) => (
                      <tr
                        key={t.id}
                        className="hover:bg-surface-200/10 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-slate-200">
                          {t.name}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={GAME_BADGE_MAP[t.game]}>
                            {t.game}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-slate-300">
                          {formatCurrency(t.entryFee)}
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-slate-300">
                          {formatCurrency(t.prizePool)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-slate-300">
                            <Users className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-mono">
                              {t.currentPlayers}
                            </span>
                            <span className="text-slate-500">/</span>
                            <span className="font-mono text-slate-400">
                              {t.maxPlayers}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={STATUS_BADGE_MAP[t.status]}>
                            {t.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {formatDate(t.startTime)}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {t.propertyName || (
                            <span className="text-slate-600">&mdash;</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-surface-200">
              <p className="text-sm text-slate-500">
                Page{' '}
                <span className="font-mono font-medium text-slate-300">
                  {meta.page}
                </span>{' '}
                of{' '}
                <span className="font-mono font-medium text-slate-300">
                  {meta.totalPages}
                </span>
                <span className="hidden sm:inline">
                  {' '}
                  &middot; {meta.total} total tournaments
                </span>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= meta.totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </motion.div>

      {/* ---- Create Tournament Modal ---- */}
      <Modal
        isOpen={showCreate}
        onClose={closeCreate}
        title="Create Tournament"
        size="lg"
      >
        <div className="space-y-5">
          {/* Name */}
          <Input
            label="Tournament Name"
            placeholder="e.g. Weekend Chess Championship"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            error={formErrors.name}
          />

          {/* Game select */}
          <div className="w-full">
            <label
              htmlFor="game-select"
              className="block text-sm font-medium text-slate-300 mb-1.5"
            >
              Game
            </label>
            <select
              id="game-select"
              value={form.game}
              onChange={(e) =>
                updateField('game', e.target.value as GameType)
              }
              className={cn(
                'w-full px-3.5 py-2.5 min-h-[44px]',
                'bg-surface border border-surface-200 rounded-lg',
                'text-sm text-slate-100',
                'transition-colors duration-200',
                'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary',
                'appearance-none cursor-pointer',
              )}
            >
              {GAME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Entry Fee & Max Players -- side by side */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Entry Fee (INR)"
              type="number"
              min="0"
              placeholder="e.g. 50"
              value={form.entryFee}
              onChange={(e) => updateField('entryFee', e.target.value)}
              error={formErrors.entryFee}
            />
            <Input
              label="Max Players"
              type="number"
              min="2"
              placeholder="e.g. 64"
              value={form.maxPlayers}
              onChange={(e) => updateField('maxPlayers', e.target.value)}
              error={formErrors.maxPlayers}
            />
          </div>

          {/* Start Time */}
          <div className="w-full">
            <label
              htmlFor="start-time"
              className="block text-sm font-medium text-slate-300 mb-1.5"
            >
              Start Time
            </label>
            <input
              id="start-time"
              type="datetime-local"
              value={form.startTime}
              onChange={(e) => updateField('startTime', e.target.value)}
              className={cn(
                'w-full px-3.5 py-2.5 min-h-[44px]',
                'bg-surface border rounded-lg',
                'text-sm text-slate-100',
                'transition-colors duration-200',
                'focus:outline-none focus:ring-2',
                '[color-scheme:dark]',
                formErrors.startTime
                  ? 'border-danger focus:ring-danger/50 focus:border-danger'
                  : 'border-surface-200 focus:ring-primary/50 focus:border-primary',
              )}
            />
            {formErrors.startTime && (
              <p className="mt-1.5 text-xs text-danger-400" role="alert">
                {formErrors.startTime}
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-surface-200">
            <Button variant="ghost" size="md" onClick={closeCreate}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleCreate}
              isLoading={creating}
            >
              <Calendar className="w-4 h-4 mr-1.5" />
              Create Tournament
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
