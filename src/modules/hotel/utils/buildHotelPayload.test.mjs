import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHotelPayload } from "./buildHotelPayload.js";

test("hotel search payload includes the selected destination country code", () => {
  const payload = buildHotelPayload({
    searchData: {
      city: "Dubai",
      cityData: {
        id: "221688",
        type: "city",
        state: "Dubai Emirate",
        countryCode: "AE",
        coordinates: { lat: 25.27063, long: 55.30037 },
      },
      checkIn: "2026-12-13",
      checkOut: "2026-12-14",
    },
  });

  assert.equal(payload?.destinationCountryCode, "AE");
});
