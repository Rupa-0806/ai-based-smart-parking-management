import { ParkingSlot, SlotStatus } from '../backend';
import { Car, CheckCircle2, XCircle, Clock, TrendingUp } from 'lucide-react';

interface OccupancyStatsProps {
  slots: ParkingSlot[];
}

export default function OccupancyStats({ slots }: OccupancyStatsProps) {
  const total = slots.length;
  const available = slots.filter(s => s.status === SlotStatus.available).length;
  const occupied = slots.filter(s => s.status === SlotStatus.occupied).length;
  const reserved = slots.filter(s => s.status === SlotStatus.reserved).length;
  const occupancyPct = total > 0 ? Math.round(((occupied + reserved) / total) * 100) : 0;

  const stats = [
    {
      label: 'Total Slots',
      value: total,
      icon: Car,
      color: 'text-foreground',
      bg: 'bg-secondary',
      border: 'border-border',
    },
    {
      label: 'Available',
      value: available,
      icon: CheckCircle2,
      color: 'text-neon',
      bg: 'bg-neon/10',
      border: 'border-neon/20',
    },
    {
      label: 'Occupied',
      value: occupied,
      icon: XCircle,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
      border: 'border-destructive/20',
    },
    {
      label: 'Reserved',
      value: reserved,
      icon: Clock,
      color: 'text-yellow-400',
      bg: 'bg-yellow-400/10',
      border: 'border-yellow-400/20',
    },
    {
      label: 'Occupancy',
      value: `${occupancyPct}%`,
      icon: TrendingUp,
      color: occupancyPct >= 90 ? 'text-destructive' : occupancyPct >= 70 ? 'text-yellow-400' : 'text-neon',
      bg: occupancyPct >= 90 ? 'bg-destructive/10' : occupancyPct >= 70 ? 'bg-yellow-400/10' : 'bg-neon/10',
      border: occupancyPct >= 90 ? 'border-destructive/20' : occupancyPct >= 70 ? 'border-yellow-400/20' : 'border-neon/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {stats.map(({ label, value, icon: Icon, color, bg, border }) => (
        <div
          key={label}
          className={`rounded-xl border ${border} ${bg} p-4 flex flex-col gap-2`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">{label}</span>
            <Icon className={`w-4 h-4 ${color}`} />
          </div>
          <div className={`font-display font-bold text-2xl ${color}`}>
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}
