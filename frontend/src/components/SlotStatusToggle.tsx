import { ParkingSlot, SlotStatus } from '../backend';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface SlotStatusToggleProps {
  slot: ParkingSlot;
  lotName: string;
  onToggle: (slot: ParkingSlot, newStatus: SlotStatus) => void;
  isLoading?: boolean;
}

export default function SlotStatusToggle({ slot, lotName, onToggle, isLoading }: SlotStatusToggleProps) {
  const isAvailable = slot.status === SlotStatus.available;
  const isReserved = slot.status === SlotStatus.reserved;

  const handleToggle = (checked: boolean) => {
    if (isReserved) return; // Can't toggle reserved slots
    onToggle(slot, checked ? SlotStatus.available : SlotStatus.occupied);
  };

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card/50 hover:bg-card transition-colors">
      <div className="flex items-center gap-3">
        <div
          className={`w-3 h-3 rounded-sm shrink-0 ${
            slot.status === SlotStatus.available ? 'slot-available' :
            slot.status === SlotStatus.occupied ? 'slot-occupied' :
            'slot-reserved'
          }`}
        />
        <div>
          <div className="text-sm font-medium font-display">
            Slot #{slot.id.toString()}
          </div>
          <div className="text-xs text-muted-foreground">{lotName}</div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Badge
          variant="outline"
          className={`text-[10px] ${
            slot.status === SlotStatus.available
              ? 'border-neon/30 text-neon bg-neon/5'
              : slot.status === SlotStatus.occupied
              ? 'border-destructive/30 text-destructive bg-destructive/5'
              : 'border-yellow-400/30 text-yellow-400 bg-yellow-400/5'
          }`}
        >
          {slot.status === SlotStatus.available ? 'Available' :
           slot.status === SlotStatus.occupied ? 'Occupied' : 'Reserved'}
        </Badge>

        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
        ) : (
          <Switch
            checked={isAvailable}
            onCheckedChange={handleToggle}
            disabled={isReserved || isLoading}
            className="data-[state=checked]:bg-neon"
          />
        )}
      </div>
    </div>
  );
}
