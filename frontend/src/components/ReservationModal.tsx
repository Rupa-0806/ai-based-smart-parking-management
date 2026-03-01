import { useState, useEffect } from 'react';
import { ParkingSlot } from '../backend';
import { ParkingLotWithSlots, useCalculatePrice, useReserveSlot } from '../hooks/useQueries';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { MapPin, Clock, DollarSign, Car, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface ReservationModalProps {
  slot: ParkingSlot | null;
  lot: ParkingLotWithSlots | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReservationModal({ slot, lot, open, onClose, onSuccess }: ReservationModalProps) {
  const [duration, setDuration] = useState(1);
  const [confirmed, setConfirmed] = useState(false);

  const { data: price, isLoading: priceLoading } = useCalculatePrice(
    slot?.id ?? null,
    duration
  );

  const reserveMutation = useReserveSlot();

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setDuration(1);
      setConfirmed(false);
    }
  }, [open]);

  const handleReserve = async () => {
    if (!slot || !lot) return;
    try {
      await reserveMutation.mutateAsync({
        slotId: slot.id,
        durationHours: duration,
        lotId: lot.id,
        lotName: lot.name,
        slotLabel: `Slot #${slot.id}`,
      });
      setConfirmed(true);
      toast.success('Reservation confirmed!', {
        description: `Slot #${slot.id} at ${lot.name} reserved for ${duration}h`,
      });
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      toast.error('Reservation failed', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    }
  };

  const formatTime = (ms: number) => {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const now = Date.now();
  const endTime = now + duration * 3600 * 1000;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl flex items-center gap-2">
            <Car className="w-5 h-5 text-neon" />
            Reserve Parking Slot
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Confirm your reservation details below
          </DialogDescription>
        </DialogHeader>

        {confirmed ? (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="w-16 h-16 rounded-full bg-neon/10 border border-neon/30 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-neon" />
            </div>
            <div className="text-center">
              <p className="font-display font-semibold text-lg text-foreground">Reservation Confirmed!</p>
              <p className="text-sm text-muted-foreground mt-1">Your slot has been reserved</p>
            </div>
          </div>
        ) : (
          <>
            {/* Slot details */}
            <div className="rounded-lg border border-neon/20 bg-neon/5 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Slot</span>
                <span className="font-display font-semibold text-neon">#{slot?.id.toString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Location
                </span>
                <span className="text-sm font-medium text-foreground">{lot?.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rate</span>
                <span className="text-sm font-medium text-foreground">
                  ${slot?.pricePerHour.toString()}/hour
                </span>
              </div>
            </div>

            <Separator className="bg-border/50" />

            {/* Duration picker */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <Clock className="w-4 h-4 text-neon" />
                  Duration
                </Label>
                <span className="font-display font-bold text-lg text-foreground">
                  {duration}h
                </span>
              </div>

              <Slider
                min={1}
                max={12}
                step={1}
                value={[duration]}
                onValueChange={([v]) => setDuration(v)}
                className="w-full"
              />

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 hour</span>
                <span>12 hours</span>
              </div>

              {/* Time range */}
              <div className="flex items-center justify-between text-sm rounded-lg bg-secondary/50 px-3 py-2">
                <div className="text-center">
                  <div className="text-xs text-muted-foreground">Start</div>
                  <div className="font-medium">{formatTime(now)}</div>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="text-center">
                  <div className="text-xs text-muted-foreground">End</div>
                  <div className="font-medium">{formatTime(endTime)}</div>
                </div>
              </div>
            </div>

            <Separator className="bg-border/50" />

            {/* Price */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <DollarSign className="w-4 h-4" />
                Total Price
              </div>
              <div className="font-display font-bold text-2xl text-neon">
                {priceLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  `$${price?.toString() ?? '0'}`
                )}
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={reserveMutation.isPending}
                className="border-border"
              >
                Cancel
              </Button>
              <Button
                onClick={handleReserve}
                disabled={reserveMutation.isPending || priceLoading}
                className="bg-neon text-background hover:bg-neon/90 font-semibold"
              >
                {reserveMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Reserving...
                  </>
                ) : (
                  <>
                    <Car className="w-4 h-4 mr-2" />
                    Confirm Reservation
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
