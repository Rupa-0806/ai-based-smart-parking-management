import { ParkingSlot, SlotStatus } from '../backend';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SlotGridProps {
  slots: ParkingSlot[];
  onSlotClick?: (slot: ParkingSlot) => void;
  compact?: boolean;
}

function getSlotClass(status: SlotStatus, clickable: boolean): string {
  const base = 'rounded transition-all duration-200 ';
  if (status === SlotStatus.available) {
    return base + 'slot-available' + (clickable ? ' slot-available-hover cursor-pointer' : '');
  }
  if (status === SlotStatus.occupied) {
    return base + 'slot-occupied cursor-not-allowed';
  }
  if (status === SlotStatus.reserved) {
    return base + 'slot-reserved cursor-not-allowed';
  }
  return base + 'bg-muted';
}

function getStatusLabel(status: SlotStatus): string {
  if (status === SlotStatus.available) return 'Available';
  if (status === SlotStatus.occupied) return 'Occupied';
  if (status === SlotStatus.reserved) return 'Reserved';
  return 'Unknown';
}

export default function SlotGrid({ slots, onSlotClick, compact = false }: SlotGridProps) {
  const slotSize = compact ? 'w-4 h-4' : 'w-6 h-6 sm:w-7 sm:h-7';

  if (slots.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground text-sm">
        No slots available
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-wrap gap-1.5">
        {slots.map((slot) => {
          const isClickable = slot.status === SlotStatus.available && !!onSlotClick;
          return (
            <Tooltip key={slot.id.toString()}>
              <TooltipTrigger asChild>
                <div
                  className={`${slotSize} ${getSlotClass(slot.status, isClickable)}`}
                  onClick={() => isClickable && onSlotClick?.(slot)}
                  role={isClickable ? 'button' : undefined}
                  aria-label={`Slot ${slot.id} - ${getStatusLabel(slot.status)}`}
                />
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="bg-card border-border text-xs"
              >
                <div className="font-display font-semibold">Slot #{slot.id.toString()}</div>
                <div className={
                  slot.status === SlotStatus.available ? 'text-neon' :
                  slot.status === SlotStatus.occupied ? 'text-destructive' :
                  'text-yellow-400'
                }>
                  {getStatusLabel(slot.status)}
                </div>
                <div className="text-muted-foreground">${slot.pricePerHour.toString()}/hr</div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
