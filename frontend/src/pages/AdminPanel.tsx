import { useState } from 'react';
import { ParkingSlot, SlotStatus } from '../backend';
import { useAllSlots, useParkingLots, getAllStoredSlotIds, getStoredReservations } from '../hooks/useQueries';
import OccupancyStats from '../components/OccupancyStats';
import SlotStatusToggle from '../components/SlotStatusToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Settings,
  Camera,
  RefreshCw,
  Search,
  Zap,
  AlertCircle,
  Loader2,
  Eye,
  BarChart3,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../hooks/useQueries';
import { useActor } from '../hooks/useActor';

export default function AdminPanel() {
  const { data: slots, isLoading, error, refetch, isFetching } = useAllSlots();
  const { data: lots } = useParkingLots();
  const { actor } = useActor();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSlots, setLoadingSlots] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<'all' | SlotStatus>('all');

  const getLotName = (lotId: bigint): string => {
    const lot = lots?.find(l => l.id === lotId);
    return lot?.name ?? `Lot #${lotId}`;
  };

  const handleToggle = async (slot: ParkingSlot, newStatus: SlotStatus) => {
    if (!actor) {
      toast.error('Actor not ready');
      return;
    }

    const slotKey = slot.id.toString();
    setLoadingSlots(prev => new Set([...prev, slotKey]));

    try {
      if (newStatus === SlotStatus.available) {
        // To mark as available, we cancel any reservation
        // This simulates AI camera detecting the slot is free
        try {
          await actor.cancelReservation(slot.id);
        } catch {
          // If no reservation exists, we can't directly set to available
          // This is a backend limitation - see backend-gaps
          toast.warning('Cannot mark as available', {
            description: 'Slot has no active reservation to cancel',
          });
          return;
        }
      } else if (newStatus === SlotStatus.occupied) {
        // Simulate AI camera detecting a car - reserve with 0 duration as "occupied"
        // Backend limitation: no direct status update endpoint
        // We use reserveSlot as a workaround
        try {
          await actor.reserveSlot(slot.id, BigInt(1));
        } catch (err) {
          toast.error('Failed to mark as occupied', {
            description: err instanceof Error ? err.message : 'Unknown error',
          });
          return;
        }
      }

      toast.success(`Slot #${slot.id} marked as ${newStatus}`, {
        description: 'AI camera status updated',
      });

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.allSlots });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
    } catch (err) {
      toast.error('Failed to update slot status', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    } finally {
      setLoadingSlots(prev => {
        const next = new Set(prev);
        next.delete(slotKey);
        return next;
      });
    }
  };

  const filteredSlots = (slots ?? []).filter(slot => {
    const matchesSearch = searchQuery === '' ||
      slot.id.toString().includes(searchQuery) ||
      getLotName(slot.lotId).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || slot.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    all: slots?.length ?? 0,
    [SlotStatus.available]: slots?.filter(s => s.status === SlotStatus.available).length ?? 0,
    [SlotStatus.occupied]: slots?.filter(s => s.status === SlotStatus.occupied).length ?? 0,
    [SlotStatus.reserved]: slots?.filter(s => s.status === SlotStatus.reserved).length ?? 0,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page header */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neon/10 border border-neon/20 flex items-center justify-center">
              <Camera className="w-5 h-5 text-neon" />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl text-foreground">AI Camera Panel</h1>
              <p className="text-sm text-muted-foreground">
                Simulated computer vision slot detection
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-neon bg-neon/10 border border-neon/20 rounded-full px-3 py-1.5">
              <Zap className="w-3 h-3" />
              AI Active
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { refetch(); toast.info('Refreshing slot data...'); }}
              disabled={isFetching}
              className="border-border hover:border-neon/40 hover:text-neon"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* AI Camera simulation notice */}
        <div className="mt-4 rounded-lg border border-neon/20 bg-neon/5 p-3 flex items-start gap-3">
          <Eye className="w-4 h-4 text-neon mt-0.5 shrink-0" />
          <div className="text-sm">
            <span className="text-neon font-medium">Simulated AI Detection: </span>
            <span className="text-muted-foreground">
              Toggle slot status to simulate what AI cameras would detect in real-time.
              Available ↔ Occupied transitions represent camera detection events.
            </span>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load slot data. Please try refreshing.
          </AlertDescription>
        </Alert>
      )}

      {/* Occupancy stats */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-neon" />
          <h2 className="font-display font-semibold text-base">Occupancy Overview</h2>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-20 rounded-xl bg-secondary" />
            ))}
          </div>
        ) : (
          <OccupancyStats slots={slots ?? []} />
        )}
      </div>

      {/* Slot management */}
      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-neon" />
            <h2 className="font-display font-semibold text-base">Slot Management</h2>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search slots..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 bg-secondary border-border focus:border-neon/50 text-sm h-9"
            />
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {(['all', SlotStatus.available, SlotStatus.occupied, SlotStatus.reserved] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterStatus === status
                  ? status === 'all'
                    ? 'bg-secondary text-foreground border border-border'
                    : status === SlotStatus.available
                    ? 'bg-neon/10 text-neon border border-neon/30'
                    : status === SlotStatus.occupied
                    ? 'bg-destructive/10 text-destructive border border-destructive/30'
                    : 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/30'
                  : 'text-muted-foreground hover:text-foreground border border-transparent hover:border-border'
              }`}
            >
              {status !== 'all' && (
                <div className={`w-2 h-2 rounded-sm ${
                  status === SlotStatus.available ? 'slot-available' :
                  status === SlotStatus.occupied ? 'slot-occupied' :
                  'slot-reserved'
                }`} />
              )}
              <span className="capitalize">{status}</span>
              <span className="opacity-60">({statusCounts[status]})</span>
            </button>
          ))}
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg bg-secondary" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && (slots ?? []).length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Camera className="w-12 h-12 text-neon/20 mb-4" />
            <h3 className="font-display font-semibold text-lg text-foreground mb-2">
              No Slots Found
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Add parking lots from the Dashboard to start managing slots here.
            </p>
          </div>
        )}

        {/* Slots grid */}
        {!isLoading && filteredSlots.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredSlots.map(slot => (
              <SlotStatusToggle
                key={slot.id.toString()}
                slot={slot}
                lotName={getLotName(slot.lotId)}
                onToggle={handleToggle}
                isLoading={loadingSlots.has(slot.id.toString())}
              />
            ))}
          </div>
        )}

        {!isLoading && filteredSlots.length === 0 && (slots ?? []).length > 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            No slots match your search or filter
          </div>
        )}
      </div>
    </div>
  );
}
