'use client';

import { useEffect, useState } from 'react';
import { Shield, Star, Target, Trophy, Pencil } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { toast } from 'sonner';

function tierBadge(tier: string) {
  const colors: Record<string, string> = {
    bronze: 'bg-amber-100 text-amber-800', silver: 'bg-gray-200 text-gray-700',
    gold: 'bg-yellow-100 text-yellow-800', platinum: 'bg-cyan-100 text-cyan-800',
    diamond: 'bg-purple-100 text-purple-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${colors[tier] || colors.bronze}`}>
      {tier}
    </span>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [ranking, setRanking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, rankRes] = await Promise.allSettled([
          apiClient.get('/users/me/stats'),
          apiClient.get('/rankings/me/chess'),
        ]);
        if (statsRes.status === 'fulfilled') setStats((statsRes.value as any).data || statsRes.value);
        if (rankRes.status === 'fulfilled') setRanking((rankRes.value as any).data || rankRes.value);
      } catch {} finally { setIsLoading(false); }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await apiClient.put('/users/me', { displayName });
      setUser({ ...user!, displayName });
      setShowEdit(false);
      toast.success('Profile updated');
    } catch (err: any) { toast.error(err.message); } finally { setSaving(false); }
  }

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Profile</h1>

      <Card><CardContent className="py-6">
        <div className="flex items-start gap-5">
          <Avatar src={user?.avatarUrl || undefined} name={user?.displayName || user?.username || ''} size="xl" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900">{user?.displayName || user?.username}</h2>
              <button onClick={() => setShowEdit(true)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">@{user?.username}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={user?.kycStatus === 'verified' ? 'success' : 'warning'}>KYC: {user?.kycStatus || 'pending'}</Badge>
              {ranking && tierBadge(ranking.tier || 'bronze')}
            </div>
          </div>
        </div>
      </CardContent></Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><CardContent className="py-4 text-center">
          <Target className="w-5 h-5 text-primary mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{stats?.totalGames || 0}</p>
          <p className="text-xs text-gray-500 uppercase">Games</p>
        </CardContent></Card>
        <Card><CardContent className="py-4 text-center">
          <Trophy className="w-5 h-5 text-success mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{stats?.totalWins || 0}</p>
          <p className="text-xs text-gray-500 uppercase">Wins</p>
        </CardContent></Card>
        <Card><CardContent className="py-4 text-center">
          <Star className="w-5 h-5 text-warning mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{stats?.winRate || '0'}%</p>
          <p className="text-xs text-gray-500 uppercase">Win Rate</p>
        </CardContent></Card>
        <Card><CardContent className="py-4 text-center">
          <Shield className="w-5 h-5 text-purple-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-gray-900">{ranking?.eloRating || 1000}</p>
          <p className="text-xs text-gray-500 uppercase">ELO Rating</p>
        </CardContent></Card>
      </div>

      {ranking && (
        <Card><CardContent className="py-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Ranking Details</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div><p className="text-2xl font-bold text-primary">#{ranking.rank || '--'}</p><p className="text-xs text-gray-500">Global Rank</p></div>
            <div><p className="text-2xl font-bold text-gray-900">{ranking.percentile || 0}%</p><p className="text-xs text-gray-500">Percentile</p></div>
            <div><p className="text-2xl font-bold text-gray-900">{ranking.totalPlayers || 0}</p><p className="text-xs text-gray-500">Total Players</p></div>
          </div>
        </CardContent></Card>
      )}

      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Profile">
        <div className="space-y-4">
          <Input label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={100} />
          <Button className="w-full" onClick={handleSave} isLoading={saving}>Save Changes</Button>
        </div>
      </Modal>
    </div>
  );
}
