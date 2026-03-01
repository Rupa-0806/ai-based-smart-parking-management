import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { ParkingSlot, SlotStatus } from '../backend';

// ─── Query Keys ───────────────────────────────────────────────────────────────
export const QUERY_KEYS = {
  parkingLots: ['parkingLots'] as const,
  availableSlots: (lotId: bigint) => ['availableSlots', lotId.toString()] as const,
  slot: (slotId: bigint) => ['slot', slotId.toString()] as const,
  allSlots: ['allSlots'] as const,
  price: (slotId: bigint, duration: bigint) => ['price', slotId.toString(), duration.toString()] as const,
};

// ─── Parking Lots ─────────────────────────────────────────────────────────────

export interface ParkingLotWithSlots {
  id: bigint;
  name: string;
  location: string;
  totalSlots: number;
  slots: ParkingSlot[];
  availableCount: number;
  occupiedCount: number;
  reservedCount: number;
}

// We store lot metadata in localStorage since the backend doesn't have a getLots endpoint
const LOTS_STORAGE_KEY = 'parking_lots_meta';

function getStoredLots(): Array<{ id: bigint; name: string; location: string; totalSlots: number }> {
  try {
    const raw = localStorage.getItem(LOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((l: { id: string; name: string; location: string; totalSlots: number }) => ({
      ...l,
      id: BigInt(l.id),
    }));
  } catch {
    return [];
  }
}

function storeLot(lot: { id: bigint; name: string; location: string; totalSlots: number }) {
  const existing = getStoredLots();
  const updated = [...existing.filter(l => l.id !== lot.id), lot];
  localStorage.setItem(LOTS_STORAGE_KEY, JSON.stringify(updated.map(l => ({ ...l, id: l.id.toString() }))));
}

export function useAddParkingLot() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, totalSlots, location }: { name: string; totalSlots: number; location: string }) => {
      if (!actor) throw new Error('Actor not ready');
      const lotId = await actor.addParkingLot(name, BigInt(totalSlots), location);
      storeLot({ id: lotId, name, location, totalSlots });
      return lotId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.allSlots });
    },
  });
}

export function useParkingLots() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: QUERY_KEYS.parkingLots,
    queryFn: async (): Promise<ParkingLotWithSlots[]> => {
      if (!actor) return [];
      const lots = getStoredLots();
      if (lots.length === 0) return [];

      const results: ParkingLotWithSlots[] = [];
      for (const lot of lots) {
        try {
          const availableSlots = await actor.getAvailableSlots(lot.id);
          // We only get available slots from backend, so we need to track all slots
          // We'll fetch individual slots by scanning IDs stored in localStorage
          const allSlotIds = getStoredSlotIds(lot.id);
          const allSlots: ParkingSlot[] = [];

          for (const slotId of allSlotIds) {
            try {
              const slot = await actor.getSlot(slotId);
              allSlots.push(slot);
            } catch {
              // slot might not exist
            }
          }

          const availableCount = allSlots.filter(s => s.status === SlotStatus.available).length;
          const occupiedCount = allSlots.filter(s => s.status === SlotStatus.occupied).length;
          const reservedCount = allSlots.filter(s => s.status === SlotStatus.reserved).length;

          results.push({
            id: lot.id,
            name: lot.name,
            location: lot.location,
            totalSlots: lot.totalSlots,
            slots: allSlots,
            availableCount,
            occupiedCount,
            reservedCount,
          });
        } catch {
          results.push({
            id: lot.id,
            name: lot.name,
            location: lot.location,
            totalSlots: lot.totalSlots,
            slots: [],
            availableCount: 0,
            occupiedCount: 0,
            reservedCount: 0,
          });
        }
      }
      return results;
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
    staleTime: 25000,
  });
}

// ─── Slot ID tracking ─────────────────────────────────────────────────────────
const SLOT_IDS_KEY = 'parking_slot_ids';

function getStoredSlotIds(lotId: bigint): bigint[] {
  try {
    const raw = localStorage.getItem(SLOT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ lotId: string; slotId: string }>;
    return parsed
      .filter(s => s.lotId === lotId.toString())
      .map(s => BigInt(s.slotId));
  } catch {
    return [];
  }
}

export function storeSlotIds(lotId: bigint, slotIds: bigint[]) {
  try {
    const raw = localStorage.getItem(SLOT_IDS_KEY);
    const existing: Array<{ lotId: string; slotId: string }> = raw ? JSON.parse(raw) : [];
    const filtered = existing.filter(s => s.lotId !== lotId.toString());
    const newEntries = slotIds.map(id => ({ lotId: lotId.toString(), slotId: id.toString() }));
    localStorage.setItem(SLOT_IDS_KEY, JSON.stringify([...filtered, ...newEntries]));
  } catch {
    // ignore
  }
}

export function getAllStoredSlotIds(): bigint[] {
  try {
    const raw = localStorage.getItem(SLOT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ lotId: string; slotId: string }>;
    return parsed.map(s => BigInt(s.slotId));
  } catch {
    return [];
  }
}

// ─── Single Slot ──────────────────────────────────────────────────────────────

export function useSlot(slotId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: QUERY_KEYS.slot(slotId ?? BigInt(0)),
    queryFn: async (): Promise<ParkingSlot | null> => {
      if (!actor || slotId === null) return null;
      return actor.getSlot(slotId);
    },
    enabled: !!actor && !isFetching && slotId !== null,
  });
}

// ─── All Slots (for admin) ────────────────────────────────────────────────────

export function useAllSlots() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: QUERY_KEYS.allSlots,
    queryFn: async (): Promise<ParkingSlot[]> => {
      if (!actor) return [];
      const allIds = getAllStoredSlotIds();
      const slots: ParkingSlot[] = [];
      for (const id of allIds) {
        try {
          const slot = await actor.getSlot(id);
          slots.push(slot);
        } catch {
          // skip
        }
      }
      return slots;
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}

// ─── Price Calculation ────────────────────────────────────────────────────────

export function useCalculatePrice(slotId: bigint | null, durationHours: number) {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: QUERY_KEYS.price(slotId ?? BigInt(0), BigInt(durationHours)),
    queryFn: async (): Promise<bigint> => {
      if (!actor || slotId === null || durationHours <= 0) return BigInt(0);
      return actor.calculatePrice(slotId, BigInt(durationHours));
    },
    enabled: !!actor && !isFetching && slotId !== null && durationHours > 0,
    staleTime: 5000,
  });
}

// ─── Reserve Slot ─────────────────────────────────────────────────────────────

export interface ReservationRecord {
  slotId: bigint;
  lotId: bigint;
  lotName: string;
  slotLabel: string;
  durationHours: number;
  price: bigint;
  startTime: number;
  endTime: number;
}

const RESERVATIONS_KEY = 'my_reservations';

export function getStoredReservations(): ReservationRecord[] {
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((r: ReservationRecord & { slotId: string; lotId: string; price: string }) => ({
      ...r,
      slotId: BigInt(r.slotId),
      lotId: BigInt(r.lotId),
      price: BigInt(r.price),
    }));
  } catch {
    return [];
  }
}

export function saveReservation(record: ReservationRecord) {
  const existing = getStoredReservations();
  const updated = [...existing.filter(r => r.slotId !== record.slotId), record];
  localStorage.setItem(
    RESERVATIONS_KEY,
    JSON.stringify(updated.map(r => ({ ...r, slotId: r.slotId.toString(), lotId: r.lotId.toString(), price: r.price.toString() })))
  );
}

export function removeReservation(slotId: bigint) {
  const existing = getStoredReservations();
  const updated = existing.filter(r => r.slotId !== slotId);
  localStorage.setItem(
    RESERVATIONS_KEY,
    JSON.stringify(updated.map(r => ({ ...r, slotId: r.slotId.toString(), lotId: r.lotId.toString(), price: r.price.toString() })))
  );
}

export function useReserveSlot() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      slotId,
      durationHours,
      lotId,
      lotName,
      slotLabel,
    }: {
      slotId: bigint;
      durationHours: number;
      lotId: bigint;
      lotName: string;
      slotLabel: string;
    }) => {
      if (!actor) throw new Error('Actor not ready');
      const price = await actor.reserveSlot(slotId, BigInt(durationHours));
      const now = Date.now();
      saveReservation({
        slotId,
        lotId,
        lotName,
        slotLabel,
        durationHours,
        price,
        startTime: now,
        endTime: now + durationHours * 3600 * 1000,
      });
      return price;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.allSlots });
    },
  });
}

export function useCancelReservation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (slotId: bigint) => {
      if (!actor) throw new Error('Actor not ready');
      await actor.cancelReservation(slotId);
      removeReservation(slotId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.parkingLots });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.allSlots });
    },
  });
}

// ─── Update Slot Status (Admin) ───────────────────────────────────────────────
// Note: The backend doesn't expose a direct updateSlotStatus method.
// We simulate it by reserving/cancelling slots.
// See backend-gaps for details.
