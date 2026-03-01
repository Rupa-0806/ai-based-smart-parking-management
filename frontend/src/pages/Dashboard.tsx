import { useState, useEffect } from 'react';
import { ParkingSlot } from '../backend';
import { ParkingLotWithSlots, useParkingLots, useAddParkingLot, storeSlotIds, getAllStoredSlotIds } from '../hooks/useQueries';
import ParkingLotCard from '../components/ParkingLotCard';
import ReservationModal from '../components/ReservationModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, RefreshCw, AlertCircle, Loader2, MapPin, Car, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../hooks/useQueries';
import { useActor } from '../hooks/useActor';

export default function Dashboard() {
  const { data: lots, isLoading, error, refetch, isFetching } = useParkingLots();
  const addLotMutation = useAddParkingLot();
  const { actor } = useActor();
  const queryClient = useQueryClient();

  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [selectedLot, setSelectedLot] = useState<ParkingLotWithSlots | null>(null);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [addLotOpen, setAddLotOpen] = useState(false);
  const [newLotName, setNewLotName] = useState('');
  const [newLotLocation, setNewLotLocation] = useState('');
  const [newLotSlots, setNewLotSlots] = useState('20');
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Auto-refresh countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setLastRefresh(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSlotClick = (slot: ParkingSlot, lot: ParkingLotWithSlots) => {
    setSelectedSlot(slot);
    setSelectedLot(lot);
    setReservationOpen(true);
  };

  const handleAddLot = async () => {
    if (!newLotName.trim() || !newLotLocation.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    const slots = parseInt(newLotSlots);
    if (isNaN(slots) || slots < 1 || slots > 100) {
      toast.error('Slots must be between 1 and 100');
      return;
    }

    try {
      const lotId = await addLotMutation.mutateAsync({
        name: newLotName.trim(),
        totalSlots: slots,
        location: newLotLocation.trim(),
      });

      // After adding lot, we need to discover slot IDs
      // The backend assigns sequential IDs starting from current nextSlotId
      // We fetch available slots to discover the IDs
      if (actor) {
        try {
          const availableSlots = await actor.getAvailableSlots(lotId);
          const slotIds = availableSlots.map(s => s.id);
          storeSlotIds(lotId, slotIds);
        } catch {
          // fallback: try to guess IDs
        }
      }

      toast.success(`Parking lot "${newLotName}" added!`, {
        description: `${slots} slots created`,
      });
      setAddLotOpen(false);
      setNewLotName('');
      setNewLotLocation('');
      setNewLotSlots('20');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
    } catch (err) {
      toast.error('Failed to add parking lot', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    }
  };

  const handleManualRefresh = () => {
    refetch();
    setLastRefresh(new Date());
    toast.info('Refreshing parking data...');
  };

  return (
    <div className="min-h-screen">
      {/* Hero Banner */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/assets/generated/parking-lot-hero.dim_1200x400.png"
            alt="Smart Parking Lot"
            className="w-full h-full object-cover opacity-30"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/40 to-background" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-background/80" />
        </div>

        <div className="relative container mx-auto px-4 py-12 sm:py-16">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-neon bg-neon/10 border border-neon/20 rounded-full px-3 py-1">
                <Zap className="w-3 h-3" />
                AI-Powered Detection
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse" />
                Live
              </div>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-3 leading-tight">
              Smart Parking
              <span className="text-neon"> Dashboard</span>
            </h1>
            <p className="text-muted-foreground text-base max-w-lg">
              Real-time parking availability powered by AI camera detection.
              Find and reserve your spot instantly.
            </p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="container mx-auto px-4 pb-12 -mt-4">
        {/* Controls bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="font-display font-semibold text-lg text-foreground">
              Parking Lots
            </h2>
            {lots && (
              <span className="text-xs text-muted-foreground bg-secondary rounded-full px-2 py-0.5">
                {lots.length} lots
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="text-xs text-muted-foreground hidden sm:block">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={isFetching}
              className="border-border hover:border-neon/40 hover:text-neon"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setAddLotOpen(true)}
              className="bg-neon text-background hover:bg-neon/90 font-semibold"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Add Lot
            </Button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mb-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm slot-available" />
            <span>Available (click to reserve)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm slot-occupied" />
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm slot-reserved" />
            <span>Reserved</span>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load parking data. Please try refreshing.
            </AlertDescription>
          </Alert>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-2/3 bg-secondary" />
                <Skeleton className="h-4 w-1/2 bg-secondary" />
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {Array.from({ length: 20 }).map((_, j) => (
                    <Skeleton key={j} className="w-6 h-6 rounded bg-secondary" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && (!lots || lots.length === 0) && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-neon/5 border border-neon/10 flex items-center justify-center mb-6">
              <Car className="w-10 h-10 text-neon/40" />
            </div>
            <h3 className="font-display font-semibold text-xl text-foreground mb-2">
              No Parking Lots Yet
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-6">
              Add your first parking lot to start managing smart parking with AI-powered slot detection.
            </p>
            <Button
              onClick={() => setAddLotOpen(true)}
              className="bg-neon text-background hover:bg-neon/90 font-semibold"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Parking Lot
            </Button>
          </div>
        )}

        {/* Lots grid */}
        {!isLoading && lots && lots.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {lots.map(lot => (
              <ParkingLotCard
                key={lot.id.toString()}
                lot={lot}
                onSlotClick={handleSlotClick}
              />
            ))}
          </div>
        )}
      </div>

      {/* Reservation Modal */}
      <ReservationModal
        slot={selectedSlot}
        lot={selectedLot}
        open={reservationOpen}
        onClose={() => {
          setReservationOpen(false);
          setSelectedSlot(null);
          setSelectedLot(null);
        }}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
        }}
      />

      {/* Add Lot Dialog */}
      <Dialog open={addLotOpen} onOpenChange={setAddLotOpen}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl flex items-center gap-2">
              <MapPin className="w-5 h-5 text-neon" />
              Add Parking Lot
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Create a new parking lot with AI-monitored slots
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="lot-name" className="text-sm font-medium">Lot Name</Label>
              <Input
                id="lot-name"
                placeholder="e.g. Central Plaza Parking"
                value={newLotName}
                onChange={e => setNewLotName(e.target.value)}
                className="bg-secondary border-border focus:border-neon/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lot-location" className="text-sm font-medium">Location</Label>
              <Input
                id="lot-location"
                placeholder="e.g. 123 Main St, Downtown"
                value={newLotLocation}
                onChange={e => setNewLotLocation(e.target.value)}
                className="bg-secondary border-border focus:border-neon/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lot-slots" className="text-sm font-medium">
                Number of Slots
              </Label>
              <Input
                id="lot-slots"
                type="number"
                min="1"
                max="100"
                placeholder="20"
                value={newLotSlots}
                onChange={e => setNewLotSlots(e.target.value)}
                className="bg-secondary border-border focus:border-neon/50"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setAddLotOpen(false)}
              disabled={addLotMutation.isPending}
              className="border-border"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddLot}
              disabled={addLotMutation.isPending}
              className="bg-neon text-background hover:bg-neon/90 font-semibold"
            >
              {addLotMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Lot
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
