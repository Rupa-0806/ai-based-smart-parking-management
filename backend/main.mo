import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

actor {
  public type SlotStatus = { #available; #occupied; #reserved };

  public type ParkingLot = {
    id : Nat;
    name : Text;
    totalSlots : Nat;
    location : Text;
  };

  public type ParkingSlot = {
    id : Nat;
    lotId : Nat;
    status : SlotStatus;
    pricePerHour : Nat;
  };

  public type Reservation = {
    userId : Principal;
    slotId : Nat;
    startTime : Nat;
    endTime : Nat;
    price : Nat;
  };

  let parkingLots = Map.empty<Nat, ParkingLot>();
  let parkingSlots = Map.empty<Nat, ParkingSlot>();
  let reservations = Map.empty<Nat, Reservation>();

  let nextLotId = Map.empty<Nat, Nat>();
  let nextSlotId = Map.empty<Nat, Nat>();

  module ParkingSlot {
    public func compare(slot1 : ParkingSlot, slot2 : ParkingSlot) : Order.Order {
      Nat.compare(slot1.id, slot2.id);
    };
  };

  public shared ({ caller }) func addParkingLot(name : Text, totalSlots : Nat, location : Text) : async Nat {
    let lotId = switch (nextLotId.get(0)) {
      case (?id) { id };
      case (null) { 0 };
    };
    nextLotId.add(0, lotId + 1);

    let lot : ParkingLot = { id = lotId; name; totalSlots; location };
    parkingLots.add(lotId, lot);

    for (i in Nat.range(0, totalSlots)) {
      let slotId = switch (nextSlotId.get(0)) {
        case (?id) { id };
        case (null) { 0 };
      };
      nextSlotId.add(0, slotId + 1);

      let slot : ParkingSlot = {
        id = slotId;
        lotId;
        status = #available;
        pricePerHour = 10;
      };
      parkingSlots.add(slotId, slot);
    };

    lotId;
  };

  public query ({ caller }) func getAvailableSlots(lotId : Nat) : async [ParkingSlot] {
    parkingSlots.values().toArray().filter(
      func(slot) {
        slot.lotId == lotId and slot.status == #available
      }
    ).sort();
  };

  public query ({ caller }) func getSlot(slotId : Nat) : async ParkingSlot {
    switch (parkingSlots.get(slotId)) {
      case (?slot) { slot };
      case (null) { Runtime.trap("Slot does not exist") };
    };
  };

  public shared ({ caller }) func reserveSlot(slotId : Nat, durationHours : Nat) : async Nat {
    let slot = switch (parkingSlots.get(slotId)) {
      case (?s) { s };
      case (null) { Runtime.trap("Slot does not exist") };
    };

    if (slot.status != #available) {
      Runtime.trap("Slot not available for reservation");
    };

    let reservation : Reservation = {
      userId = caller;
      slotId;
      startTime = 0;
      endTime = 0;
      price = durationHours * slot.pricePerHour;
    };

    reservations.add(slotId, reservation);

    durationHours * slot.pricePerHour;
  };

  public shared ({ caller }) func cancelReservation(slotId : Nat) : async () {
    switch (reservations.get(slotId)) {
      case (?reservation) {
        if (reservation.userId != caller) {
          Runtime.trap("Only the reservation owner can cancel this reservation");
        };

        switch (parkingSlots.get(slotId)) {
          case (?_) { 
            // No need to update slot status here as per corrected model
          };
          case (null) { Runtime.trap("Slot does not exist") };
        };

        reservations.remove(slotId);
      };
      case (null) {
        Runtime.trap("Reservation does not exist");
      };
    };
  };

  public query ({ caller }) func calculatePrice(slotId : Nat, durationHours : Nat) : async Nat {
    switch (parkingSlots.get(slotId)) {
      case (null) { Runtime.trap("Slot does not exist") };
      case (?slot) { durationHours * slot.pricePerHour };
    };
  };
};
