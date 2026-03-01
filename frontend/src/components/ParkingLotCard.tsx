import { ParkingSlot, SlotStatus } from '../backend';
import { ParkingLotWithSlots } from '../hooks/useQueries';
import SlotGrid from './SlotGrid';
import { MapPin, Car, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ParkingLotCardProps {
  lot: ParkingLotWithSlots;
  onSlotClick?: (slot: ParkingSlot, lot: ParkingLotWithSlots) => void;
}

export default function ParkingLotCard({ lot, onSlotClick }: ParkingLotCardProps) {
  const occupancyPct = lot.totalSlots > 0
    ? Math.round(((lot.occupiedCount + lot.reservedCount) / lot.totalSlots) * 100)
    : 0;

  const occupancyColor =
    occupancyPct >= 90 ? 'text-destructive' :
    occupancyPct >= 70 ? 'text-yellow-400' :
    'text-neon';

  const availabilityStatus =
    lot.availableCount === 0 ? 'Full' :
    lot.availableCount <= 3 ? 'Almost Full' :
    'Available';

  const statusVariant =
    lot.availableCount === 0 ? 'destructive' :
    lot.availableCount <= 3 ? 'secondary' :
    'default';

  return (
    <div className="rounded-xl border border-border bg-card card-glow overflow-hidden">
      {/* Card header */}
      <div className="p-4 pb-3 border-b border-border/50">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-display font-semibold text-base text-foreground truncate">
                {lot.name}
              </h3>
              <Badge
                variant={statusVariant}
                className={`text-[10px] shrink-0 ${
                  statusVariant === 'default'
                    ? 'bg-neon/10 text-neon border-neon/30 hover:bg-neon/20'
                    : ''
                }`}
              >
                {availabilityStatus}
              </Badge>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{lot.location}</span>
            </div>
          </div>

          {/* Available count */}
          <div className="text-right shrink-0">
            <div className={`font-display font-bold text-2xl leading-none ${occupancyColor}`}>
              {lot.availableCount}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              of {lot.totalSlots} free
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 mt-3 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm slot-available" />
            <span className="text-muted-foreground">{lot.availableCount} free</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm slot-occupied" />
            <span className="text-muted-foreground">{lot.occupiedCount} occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm slot-reserved" />
            <span className="text-muted-foreground">{lot.reservedCount} reserved</span>
          </div>
          <div className="ml-auto">
            <span className={`font-semibold ${occupancyColor}`}>{occupancyPct}%</span>
            <span className="text-muted-foreground"> full</span>
          </div>
        </div>
      </div>

      {/* Slot grid */}
      <div className="p-4">
        {lot.slots.length > 0 ? (
          <>
            <p className="text-[10px] text-muted-foreground mb-2 font-medium uppercase tracking-wider">
              Click an available slot to reserve
            </p>
            <SlotGrid
              slots={lot.slots}
              onSlotClick={onSlotClick ? (slot) => onSlotClick(slot, lot) : undefined}
            />
          </>
        ) : (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
            <Car className="w-4 h-4" />
            <span>No slot data available yet</span>
          </div>
        )}
      </div>
    </div>
  );
}
