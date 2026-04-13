'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  Building2,
  MapPin,
  Maximize2,
  BedDouble,
  Bath,
  Trophy,
  Check,
  Calendar,
  User,
} from 'lucide-react';
import { usePropertyStore, type Property } from '@/stores/property-store';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { GlassCard } from '@/components/ui/glass-card';
import { GlowButton } from '@/components/ui/glow-button';
import { GradientText } from '@/components/ui/gradient-text';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

function statusBadgeVariant(status: string): 'success' | 'warning' | 'info' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'info' | 'default'> = {
    available: 'success',
    won: 'info',
    upcoming: 'warning',
  };
  return map[status] || 'default';
}

function formatValue(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function typeBadgeLabel(type: Property['type']): string {
  const labels: Record<string, string> = {
    apartment: 'Apartment',
    house: 'House',
    plot: 'Plot',
    commercial: 'Commercial',
  };
  return labels[type] || type;
}

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params.id as string;

  const {
    currentProperty: property,
    isLoading,
    error,
    fetchPropertyById,
    clearCurrentProperty,
  } = usePropertyStore();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    fetchPropertyById(propertyId);
    return () => {
      clearCurrentProperty();
    };
  }, [propertyId, fetchPropertyById, clearCurrentProperty]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="text-center py-16 space-y-4">
        <Building2 className="w-12 h-12 text-slate-600 mx-auto" />
        <p className="text-slate-400">{error || 'Property not found'}</p>
        <Button variant="outline" onClick={() => router.push('/properties')}>
          Back to Properties
        </Button>
      </div>
    );
  }

  const heroImage = property.images?.[selectedImageIndex] || property.images?.[0];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8 max-w-5xl"
    >
      {/* Back Button */}
      <motion.div variants={fadeUp}>
        <button
          onClick={() => router.push('/properties')}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Properties
        </button>
      </motion.div>

      {/* Hero Image Section */}
      <motion.div variants={fadeUp} className="relative">
        <div className="relative h-64 md:h-96 rounded-2xl overflow-hidden bg-surface-200">
          {heroImage ? (
            <Image
              src={heroImage}
              alt={property.name}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 960px"
              priority
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Building2 className="w-20 h-20 text-slate-600" />
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-bg-base/80 via-transparent to-transparent" />

          {/* Status badge on hero */}
          <div className="absolute top-4 right-4">
            <Badge variant={statusBadgeVariant(property.status)} className="text-sm px-3 py-1">
              {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
            </Badge>
          </div>

          {/* Property name overlay at bottom */}
          <div className="absolute bottom-0 inset-x-0 p-6">
            <GradientText as="h1" className="text-3xl md:text-4xl font-bold font-heading">
              {property.name}
            </GradientText>
            <div className="flex items-center gap-2 mt-2 text-slate-300">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{property.city}, {property.state}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Image Gallery Thumbnails */}
      {property.images && property.images.length > 1 && (
        <motion.div variants={fadeUp}>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-surface-200">
            {property.images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImageIndex(idx)}
                className={cn(
                  'relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all duration-200',
                  idx === selectedImageIndex
                    ? 'border-primary ring-2 ring-primary/30'
                    : 'border-surface-200 hover:border-slate-500 opacity-70 hover:opacity-100',
                )}
              >
                <Image
                  src={img}
                  alt={`${property.name} - Image ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Key Stats */}
      <motion.div
        variants={fadeUp}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <StatCard
          icon={<span className="font-mono text-lg text-primary font-bold">&#8377;</span>}
          label="Estimated Value"
          value={formatValue(property.estimatedValue)}
          variant="gradient"
        />
        <StatCard
          icon={<Maximize2 className="w-5 h-5 text-accent" />}
          label="Area"
          value={property.area || '--'}
        />
        {property.bedrooms !== undefined && property.bedrooms !== null && (
          <StatCard
            icon={<BedDouble className="w-5 h-5 text-primary" />}
            label="Bedrooms"
            value={property.bedrooms}
          />
        )}
        {property.bathrooms !== undefined && property.bathrooms !== null && (
          <StatCard
            icon={<Bath className="w-5 h-5 text-accent" />}
            label="Bathrooms"
            value={property.bathrooms}
          />
        )}
      </motion.div>

      {/* Property Info Card */}
      <motion.div variants={fadeUp}>
        <GlassCard padding="lg">
          <div className="space-y-6">
            {/* Type & Location Row */}
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="info">{typeBadgeLabel(property.type)}</Badge>
              <Badge variant={statusBadgeVariant(property.status)}>
                {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
              </Badge>
              <span className="text-sm text-slate-400">
                <MapPin className="w-3.5 h-3.5 inline mr-1" />
                {property.city}, {property.state}
              </span>
            </div>

            {/* Description */}
            {property.description && (
              <div>
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Description
                </h2>
                <p className="text-slate-400 leading-relaxed whitespace-pre-line">
                  {property.description}
                </p>
              </div>
            )}

            {/* Features */}
            {property.features && property.features.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">
                  Features
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {property.features.map((feature, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 text-sm text-slate-300"
                    >
                      <div className="flex-shrink-0 rounded-full bg-success/10 p-1">
                        <Check className="w-3.5 h-3.5 text-success-400" />
                      </div>
                      {feature}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Associated Tournament */}
      {property.tournamentId && (
        <motion.div variants={fadeUp}>
          <Card
            variant="gradient"
            className="bg-gradient-to-r from-primary/15 via-surface to-accent/15 border-primary/20"
          >
            <CardContent className="py-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-lg bg-primary/20 p-3">
                    <Trophy className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-100 text-lg">
                      {property.tournamentName || 'Associated Tournament'}
                    </h3>
                    <p className="text-sm text-slate-400 mt-0.5">
                      Win this property by competing in the tournament
                    </p>
                  </div>
                </div>
                <Link href={`/tournaments/${property.tournamentId}`}>
                  <GlowButton size="md">
                    Join Tournament
                  </GlowButton>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Winner Section */}
      {property.status === 'won' && property.winnerUsername && (
        <motion.div variants={fadeUp}>
          <GlassCard padding="lg">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 rounded-full bg-primary/20 w-14 h-14 flex items-center justify-center">
                <User className="w-7 h-7 text-primary-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-0.5">
                  Won By
                </p>
                <p className="text-lg font-semibold text-slate-100">
                  {property.winnerUsername}
                </p>
                {property.wonAt && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-400 mt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDate(property.wonAt)}</span>
                  </div>
                )}
              </div>
              <div className="ml-auto">
                <Badge variant="premium" className="text-sm px-3 py-1">
                  Winner
                </Badge>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </motion.div>
  );
}
