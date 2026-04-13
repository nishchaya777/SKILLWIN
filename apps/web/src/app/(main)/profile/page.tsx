'use client';

import { useEffect, useState, useRef } from 'react';
import { Shield, Star, Target, Trophy, Pencil, Crown, Upload, FileText, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/auth-store';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { StatCard } from '@/components/ui/stat-card';
import { GradientText } from '@/components/ui/gradient-text';
import { GlowButton } from '@/components/ui/glow-button';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from 'sonner';

const DOC_TYPES = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan', label: 'PAN Card' },
  { value: 'voter_id', label: 'Voter ID' },
  { value: 'passport', label: 'Passport' },
];

const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function tierBadgeVariant(tier: string): 'premium' | 'warning' | 'default' | 'info' {
  switch (tier) {
    case 'diamond':
    case 'platinum':
      return 'premium';
    case 'gold':
      return 'warning';
    case 'silver':
      return 'default';
    default:
      return 'info';
  }
}

function tierIcon(tier: string) {
  switch (tier) {
    case 'diamond':
    case 'platinum':
      return <Crown className="w-3.5 h-3.5" />;
    case 'gold':
    case 'silver':
      return <Shield className="w-3.5 h-3.5" />;
    default:
      return <Star className="w-3.5 h-3.5" />;
  }
}

function kycStatusIcon(status: string) {
  switch (status) {
    case 'verified':
      return <CheckCircle className="w-4 h-4 text-success" />;
    case 'rejected':
      return <XCircle className="w-4 h-4 text-danger" />;
    default:
      return <Clock className="w-4 h-4 text-warning" />;
  }
}

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

export default function ProfilePage() {
  const { user, setUser, accessToken } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [ranking, setRanking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);

  // KYC state
  const [kycDocs, setKycDocs] = useState<any[]>([]);
  const [kycLoading, setKycLoading] = useState(false);
  const [showKycUpload, setShowKycUpload] = useState(false);
  const [docType, setDocType] = useState('aadhaar');
  const [docNumber, setDocNumber] = useState('');
  const [docName, setDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, rankRes, kycRes] = await Promise.allSettled([
          apiClient.get('/users/me/stats'),
          apiClient.get('/rankings/me/chess'),
          apiClient.get('/kyc/documents'),
        ]);
        if (statsRes.status === 'fulfilled') setStats((statsRes.value as any).data || statsRes.value);
        if (rankRes.status === 'fulfilled') setRanking((rankRes.value as any).data || rankRes.value);
        if (kycRes.status === 'fulfilled') {
          const d = (kycRes.value as any).data || kycRes.value;
          setKycDocs(Array.isArray(d) ? d : []);
        }
      } catch {} finally {
        setIsLoading(false);
      }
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
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME.includes(file.type)) {
      toast.error('Only PDF, JPEG, PNG, and WebP files are allowed');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size must be under 5MB');
      return;
    }
    setSelectedFile(file);
  }

  async function handleKycUpload() {
    if (!selectedFile || !docNumber.trim()) {
      toast.error('Please fill all required fields and select a file');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('documentType', docType);
      formData.append('documentNumber', docNumber.trim());
      if (docName.trim()) formData.append('nameOnDocument', docName.trim());
      formData.append('file', selectedFile);

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
      const res = await fetch(`${baseUrl}/kyc/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Upload failed');
      }

      toast.success('KYC document uploaded');
      setShowKycUpload(false);
      setDocNumber('');
      setDocName('');
      setSelectedFile(null);

      // Refresh documents
      const docsRes = await apiClient.get('/kyc/documents');
      const d = (docsRes as any).data || docsRes;
      setKycDocs(Array.isArray(d) ? d : []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDoc(id: string) {
    try {
      await apiClient.delete(`/kyc/documents/${id}`);
      setKycDocs((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document deleted');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  const kycStatus = user?.kycStatus || 'pending';

  return (
    <motion.div
      className="space-y-6 max-w-3xl"
      variants={stagger}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={fadeUp}>
        <GradientText as="h1" className="text-2xl font-bold">
          Profile
        </GradientText>
      </motion.div>

      {/* Hero Profile Card */}
      <motion.div variants={fadeUp}>
        <div className="bg-gradient-to-r from-primary/20 to-accent/20 rounded-xl p-8">
          <div className="flex items-start gap-5">
            <div className="ring-4 ring-primary/30 rounded-full">
              <Avatar
                src={user?.avatarUrl}
                name={user?.displayName || user?.username || ''}
                size="2xl"
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-100">
                  {user?.displayName || user?.username}
                </h2>
                <button
                  onClick={() => setShowEdit(true)}
                  className="p-1.5 rounded-lg hover:bg-surface-200/50 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-400 mt-0.5">@{user?.username}</p>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant={kycStatus === 'verified' ? 'success' : kycStatus === 'rejected' ? 'danger' : 'warning'}>
                  KYC: {kycStatus}
                </Badge>
                {ranking && (
                  <Badge variant={tierBadgeVariant(ranking.tier || 'bronze')}>
                    <span className="inline-flex items-center gap-1">
                      {tierIcon(ranking.tier || 'bronze')}
                      {ranking.tier || 'bronze'}
                    </span>
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
        variants={stagger}
      >
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Target className="w-5 h-5 text-primary-400" />}
            label="Games"
            value={stats?.totalGames || 0}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Trophy className="w-5 h-5 text-success-400" />}
            label="Wins"
            value={stats?.totalWins || 0}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Star className="w-5 h-5 text-warning-400" />}
            label="Win Rate"
            value={`${stats?.winRate || 0}%`}
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <StatCard
            icon={<Shield className="w-5 h-5 text-accent" />}
            label="ELO Rating"
            value={ranking?.eloRating || 1000}
            variant="gradient"
          />
        </motion.div>
      </motion.div>

      {/* KYC Documents Section */}
      <motion.div variants={fadeUp}>
        <Card>
          <CardContent className="py-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-200">
                  KYC Verification
                </h3>
                {kycStatusIcon(kycStatus)}
              </div>
              {kycStatus !== 'verified' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowKycUpload(true)}
                >
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  Upload Document
                </Button>
              )}
            </div>

            {kycStatus === 'verified' ? (
              <div className="flex items-center gap-2 py-3 px-4 bg-success/10 border border-success/20 rounded-lg">
                <CheckCircle className="w-5 h-5 text-success" />
                <p className="text-sm text-success-400">Your identity has been verified.</p>
              </div>
            ) : kycDocs.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-8 h-8" />}
                title="No documents uploaded"
                description="Upload your Aadhaar, PAN, or other ID to complete verification."
              />
            ) : (
              <div className="space-y-2">
                {kycDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between py-3 px-4 bg-surface-200/30 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-slate-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-200 capitalize">
                          {(doc.documentType || '').replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-slate-500">
                          {doc.documentNumber ? `****${doc.documentNumber.slice(-4)}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        doc.status === 'approved' || doc.status === 'verified' ? 'success'
                        : doc.status === 'rejected' ? 'danger'
                        : 'warning'
                      }>
                        {doc.status || 'pending'}
                      </Badge>
                      {doc.status !== 'approved' && doc.status !== 'verified' && (
                        <button
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="p-1.5 rounded-lg hover:bg-danger/10 text-slate-500 hover:text-danger transition-colors"
                          aria-label="Delete document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Ranking Details */}
      {ranking && (
        <motion.div variants={fadeUp}>
          <Card>
            <CardContent className="py-5">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">
                Ranking Details
              </h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold font-mono text-primary-400">
                    #{ranking.rank || '--'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Global Rank</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono text-slate-100">
                    {ranking.percentile || 0}%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Percentile</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono text-slate-100">
                    {ranking.totalPlayers || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Total Players</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Edit Profile Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Profile">
        <div className="space-y-4">
          <Input
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={100}
          />
          <Button className="w-full" onClick={handleSave} isLoading={saving}>
            Save Changes
          </Button>
        </div>
      </Modal>

      {/* KYC Upload Modal */}
      <Modal isOpen={showKycUpload} onClose={() => setShowKycUpload(false)} title="Upload KYC Document">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Document Type
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className={cn(
                'w-full px-3 py-2.5 rounded-lg text-sm',
                'bg-surface border border-surface-200 text-slate-100',
                'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50',
              )}
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>{dt.label}</option>
              ))}
            </select>
          </div>

          <Input
            label="Document Number"
            placeholder="Enter document number"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
          />

          <Input
            label="Name on Document (optional)"
            placeholder="Name as shown on document"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Document File
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'w-full py-6 rounded-lg border-2 border-dashed transition-all duration-200',
                'flex flex-col items-center gap-2',
                selectedFile
                  ? 'border-primary/40 bg-primary/5'
                  : 'border-surface-200 hover:border-primary/30 hover:bg-surface-200/20',
              )}
            >
              <Upload className={cn('w-6 h-6', selectedFile ? 'text-primary' : 'text-slate-500')} />
              {selectedFile ? (
                <span className="text-sm text-primary-400 font-medium">{selectedFile.name}</span>
              ) : (
                <>
                  <span className="text-sm text-slate-400">Click to upload</span>
                  <span className="text-xs text-slate-600">PDF, JPEG, PNG, WebP (max 5MB)</span>
                </>
              )}
            </button>
          </div>

          <GlowButton className="w-full" onClick={handleKycUpload} isLoading={uploading}>
            Upload Document
          </GlowButton>
        </div>
      </Modal>
    </motion.div>
  );
}
