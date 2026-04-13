'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Building2, MapPin, Trophy } from 'lucide-react';
import { usePropertyStore, type Property } from '@/stores/property-store';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { GradientText } from '@/components/ui/gradient-text';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabList, Tab, TabPanel } from '@/components/ui/tabs';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const STATUS_FILTERS: Record<string, string | undefined> = {
  all: undefined,
  available: 'available',
  won: 'won',
  upcoming: 'upcoming',
};

function statusBadgeVariant(status: string): 'success' | 'warning' | 'info' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'info' | 'default'> = {
    available: 'success',
    won: 'info',
    upcoming: 'warning',
  };
  return map[status] || 'default';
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

function formatValue(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(amount);
}

function PropertyCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden bg-surface border border-surface-200">
      <Skeleton variant="rectangular" height="192px" className="w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton width="70%" />
        <Skeleton width="50%" />
        <Skeleton width="40%" />
        <div className="flex gap-2 pt-1">
          <Skeleton width="80px" />
          <Skeleton width="60px" />
        </div>
      </div>
    </div>
  );
}

interface PropertyCardProps {
  property: Property;
}

function PropertyCard({ property }: PropertyCardProps) {
  const heroImage = property.images?.[0];

  return (
    <Link href={`/properties/${property.id}`}>
      <Card
        variant="glass"
        className="overflow-hidden hover:shadow-glow-sm hover:border-primary/20 transition-all duration-300 cursor-pointer h-full group"
      >
        {/* Hero Image */}
        <div className="relative h-48 bg-surface-200 overflow-hidden">
          {heroImage ? (
            <Image
              src={heroImage}
              alt={property.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Building2 className="w-12 h-12 text-slate-600" />
            </div>
          )}
          {/* Bottom gradient overlay */}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
          {/* Status badge on image */}
          <div className="absolute top-3 right-3">
            <Badge variant={statusBadgeVariant(property.status)}>
              {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
            </Badge>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-2">
          <h3 className="font-heading text-lg text-slate-100 font-semibold line-clamp-1">
            {property.name}
          </h3>

          <div className="flex items-center gap-1.5 text-slate-400 text-sm">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="line-clamp-1">{property.city}, {property.state}</span>
          </div>

          <p className="font-mono text-xl text-primary-400 font-bold">
            <span className="text-base">&#8377;</span>{formatValue(property.estimatedValue)}
          </p>

          <div className="flex items-center gap-2 pt-1">
            <Badge variant="default">{typeBadgeLabel(property.type)}</Badge>
            {property.area && (
              <span className="text-xs text-slate-500">{property.area}</span>
            )}
          </div>

          {property.tournamentName && (
            <div className="flex items-center gap-1.5 pt-1">
              <Trophy className="w-3.5 h-3.5 text-accent" />
              <span className="text-sm text-accent hover:text-accent-300 transition-colors">
                View Tournament
              </span>
            </div>
          )}

          {property.status === 'won' && property.winnerUsername && (
            <p className="text-xs text-slate-500 pt-1">
              Won by <span className="text-slate-300 font-medium">{property.winnerUsername}</span>
            </p>
          )}
        </div>
      </Card>
    </Link>
  );
}

export default function PropertiesPage() {
  const {
    properties,
    isLoading,
    error,
    fetchProperties,
    setFilters,
  } = usePropertyStore();

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  function handleTabChange(tabId: string) {
    const statusFilter = STATUS_FILTERS[tabId];
    setFilters({ status: statusFilter });

    // Re-fetch with the new filter applied after state update
    setTimeout(() => {
      usePropertyStore.getState().fetchProperties();
    }, 0);
  }

  function renderGrid() {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <PropertyCardSkeleton key={i} />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <EmptyState
          icon={<Building2 className="w-12 h-12" />}
          title="Something went wrong"
          description={error}
        />
      );
    }

    if (properties.length === 0) {
      return (
        <EmptyState
          icon={<Building2 className="w-12 h-12" />}
          title="No properties found"
          description="Check back later for new property listings"
        />
      );
    }

    return (
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {properties.map((property) => (
          <motion.div key={property.id} variants={item}>
            <PropertyCard property={property} />
          </motion.div>
        ))}
      </motion.div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <GradientText as="h1" className="text-3xl font-bold font-heading">
          Property Showcase
        </GradientText>
        <p className="text-slate-400 mt-2">
          Win premium properties by competing in skill-based tournaments
        </p>
      </div>

      {/* Filters + Grid */}
      <Tabs defaultTab="all" onChange={handleTabChange}>
        <TabList variant="pills">
          <Tab id="all">All</Tab>
          <Tab id="available">Available</Tab>
          <Tab id="won">Won</Tab>
          <Tab id="upcoming">Upcoming</Tab>
        </TabList>

        <TabPanel id="all">{renderGrid()}</TabPanel>
        <TabPanel id="available">{renderGrid()}</TabPanel>
        <TabPanel id="won">{renderGrid()}</TabPanel>
        <TabPanel id="upcoming">{renderGrid()}</TabPanel>
      </Tabs>
    </div>
  );
}
