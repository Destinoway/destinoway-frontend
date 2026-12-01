const hasCancellationPolicy = (value) => {
  const policies = Array.isArray(value) ? value : [value];

  return policies.some(
    (policy) =>
      (Array.isArray(policy?.rules) && policy.rules.length > 0) ||
      (typeof policy?.text === "string" && policy.text.trim()),
  );
};

const findNestedCancellationPolicies = (value, visited = new WeakSet()) => {
  if (!value || typeof value !== "object" || visited.has(value)) return null;
  visited.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      const policies = findNestedCancellationPolicies(item, visited);
      if (policies) return policies;
    }
    return null;
  }

  const entries = Object.entries(value);
  for (const [key, nestedValue] of entries) {
    if (
      ["cancellationpolicies", "cancellationpolicy"].includes(
        key.toLowerCase(),
      ) &&
      hasCancellationPolicy(nestedValue)
    ) {
      return nestedValue;
    }
  }

  for (const [, nestedValue] of entries) {
    const policies = findNestedCancellationPolicies(nestedValue, visited);
    if (policies) return policies;
  }

  return null;
};

export const getStructuredCancellationPolicies = (...sources) => {
  const policies =
    sources.find(hasCancellationPolicy) ||
    sources
      .map((source) => findNestedCancellationPolicies(source))
      .find(Boolean);

  if (!policies) return [];
  return Array.isArray(policies) ? policies : [policies];
};

export const getBookingCancellationPolicies = (booking, preferredRoom) => {
  const supplier = booking?.supplierResponse || {};
  const roomDetails = supplier.HotelRoomDetail;
  const rooms = Array.isArray(roomDetails)
    ? roomDetails
    : roomDetails
      ? [roomDetails]
      : Array.isArray(booking?.rooms)
        ? booking.rooms
        : [];

  return getStructuredCancellationPolicies(
    preferredRoom?.cancellationPolicies,
    preferredRoom?.CancellationPolicies,
    booking?.cancellationPolicies,
    booking?.CancellationPolicies,
    supplier.cancellationPolicies,
    supplier.CancellationPolicies,
    supplier.CancellationPolicy,
    ...rooms.flatMap((room) => [
      room?.cancellationPolicies,
      room?.CancellationPolicies,
    ]),
    booking,
  );
};
