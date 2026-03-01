import { useState } from 'react';
import { getStoredReservations, useCancelReservation, ReservationRecord } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Car, MapPin, Clock, DollarSign, XCircle, BookMarked, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../hooks/useQueries';

function ReservationCard({
  reservation,
  onCancel,
  isCancelling,
}: {
  reservation: ReservationRecord;
  onCancel: (r: ReservationRecord) => void;
  isCancelling: boolean;
}) {
  const now = Date.now();
  const isActive = reservation.endTime > now;
  const isExpired = reservation.endTime <= now;

  const formatDateTime = (ms: number) => {
    return new Date(ms).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const timeRemaining = () => {
    if (isExpired) return 'Expired';
    const diff = reservation.endTime - now;
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    if (hours > 0) return `${hours}h ${mins}m remaining`;
    return `${mins}m remaining`;
  };

  return (
    <div className={`rounded-xl border bg-card card-glow overflow-hidden ${
      isExpired ? 'opacity-60 border-border' : 'border-neon/20'
    }`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              isExpired ? 'bg-secondary' : 'bg-neon/10 border border-neon/20'
            }`}>
              <Car className={`w-5 h-5 ${isExpired ? 'text-muted-foreground' : 'text-neon'}`} />
            </div>
            <div>
              <div className="font-display font-semibold text-foreground">
                {reservation.slotLabel}
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <MapPin className="w-3 h-3" />
                {reservation.lotName}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <Badge
              variant="outline"
              className={isExpired
                ? 'border-border text-muted-foreground text-[10px]'
                : 'border-neon/30 text-neon bg-neon/5 text-[10px]'
              }
            >
              {isExpired ? 'Expired' : 'Active'}
            </Badge>
            <span className="text-xs text-muted-foreground">{timeRemaining()}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="rounded-lg bg-secondary/50 p-2.5 text-center">
            <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> Duration
            </div>
            <div className="font-display font-semibold text-sm">{reservation.durationHours}h</div>
          </div>
          <div className="rounded-lg bg-secondary/50 p-2.5 text-center">
            <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
              <DollarSign className="w-3 h-3" /> Price
            </div>
            <div className="font-display font-semibold text-sm text-neon">
              ${reservation.price.toString()}
            </div>
          </div>
          <div className="rounded-lg bg-secondary/50 p-2.5 text-center">
            <div className="text-xs text-muted-foreground mb-1">End Time</div>
            <div className="font-display font-semibold text-xs">
              {formatDateTime(reservation.endTime)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
          <span>Start: {formatDateTime(reservation.startTime)}</span>
          <span>End: {formatDateTime(reservation.endTime)}</span>
        </div>

        {isActive && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onCancel(reservation)}
            disabled={isCancelling}
            className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive/50"
          >
            {isCancelling ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Cancelling...
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 mr-1.5" />
                Cancel Reservation
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function MyReservations() {
  const cancelMutation = useCancelReservation();
  const queryClient = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<ReservationRecord | null>(null);
  const [, forceUpdate] = useState(0);

  const reservations = getStoredReservations();

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      await cancelMutation.mutateAsync(cancelTarget.slotId);
      toast.success('Reservation cancelled', {
        description: `${cancelTarget.slotLabel} is now available`,
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
      setCancelTarget(null);
      forceUpdate(n => n + 1);
    } catch (err) {
      toast.error('Failed to cancel reservation', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    }
  };

  const activeReservations = reservations.filter(r => r.endTime > Date.now());
  const expiredReservations = reservations.filter(r => r.endTime <= Date.now());

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-neon/10 border border-neon/20 flex items-center justify-center">
            <BookMarked className="w-5 h-5 text-neon" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">My Reservations</h1>
            <p className="text-sm text-muted-foreground">Manage your active parking reservations</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      {reservations.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
          <div className="rounded-xl border border-neon/20 bg-neon/5 p-4">
            <div className="text-xs text-muted-foreground mb-1">Active</div>
            <div className="font-display font-bold text-2xl text-neon">{activeReservations.length}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="text-xs text-muted-foreground mb-1">Total</div>
            <div className="font-display font-bold text-2xl text-foreground">{reservations.length}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 col-span-2 sm:col-span-1">
            <div className="text-xs text-muted-foreground mb-1">Total Spent</div>
            <div className="font-display font-bold text-2xl text-foreground">
              ${reservations.reduce((sum, r) => sum + Number(r.price), 0)}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {reservations.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-neon/5 border border-neon/10 flex items-center justify-center mb-6">
            <BookMarked className="w-10 h-10 text-neon/40" />
          </div>
          <h3 className="font-display font-semibold text-xl text-foreground mb-2">
            No Reservations Yet
          </h3>
          <p className="text-muted-foreground text-sm max-w-sm">
            Head to the dashboard to find available parking slots and make your first reservation.
          </p>
        </div>
      )}

      {/* Active reservations */}
      {activeReservations.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="w-4 h-4 text-neon" />
            <h2 className="font-display font-semibold text-base text-foreground">
              Active Reservations
            </h2>
            <span className="text-xs text-neon bg-neon/10 rounded-full px-2 py-0.5">
              {activeReservations.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeReservations.map(r => (
              <ReservationCard
                key={r.slotId.toString()}
                reservation={r}
                onCancel={setCancelTarget}
                isCancelling={cancelMutation.isPending && cancelTarget?.slotId === r.slotId}
              />
            ))}
          </div>
        </div>
      )}

      {/* Expired reservations */}
      {expiredReservations.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-display font-semibold text-base text-muted-foreground">
              Past Reservations
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {expiredReservations.map(r => (
              <ReservationCard
                key={r.slotId.toString()}
                reservation={r}
                onCancel={setCancelTarget}
                isCancelling={false}
              />
            ))}
          </div>
        </div>
      )}

      {/* Cancel confirmation dialog */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Cancel Reservation?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Are you sure you want to cancel your reservation for{' '}
              <span className="text-foreground font-medium">{cancelTarget?.slotLabel}</span> at{' '}
              <span className="text-foreground font-medium">{cancelTarget?.lotName}</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">Keep Reservation</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Cancel Reservation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
