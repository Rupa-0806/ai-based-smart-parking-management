import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ParkingSlot {
    id: bigint;
    status: SlotStatus;
    pricePerHour: bigint;
    lotId: bigint;
}
export enum SlotStatus {
    occupied = "occupied",
    reserved = "reserved",
    available = "available"
}
export interface backendInterface {
    addParkingLot(name: string, totalSlots: bigint, location: string): Promise<bigint>;
    calculatePrice(slotId: bigint, durationHours: bigint): Promise<bigint>;
    cancelReservation(slotId: bigint): Promise<void>;
    getAvailableSlots(lotId: bigint): Promise<Array<ParkingSlot>>;
    getSlot(slotId: bigint): Promise<ParkingSlot>;
    reserveSlot(slotId: bigint, durationHours: bigint): Promise<bigint>;
}
