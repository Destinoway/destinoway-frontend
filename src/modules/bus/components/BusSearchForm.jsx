"use client";

import { Select } from "antd";
import BusJourneyCalendar from "./BusJourneyCalendar";
import { useBusSearchStore } from "@/modules/bus/store/busSearch.store";
import { useBusStationSearch } from "@/modules/bus/hooks/useBusStationSearch";
import { useState } from "react";

export default function BusSearchForm() {
  const { from, to, date, setFrom, setTo, setDate } = useBusSearchStore();
  const [fromSearchText, setFromSearchText] = useState("");
  const [toSearchText, setToSearchText] = useState("");

  const { data: fromOptions = [], isLoading: fromLoading } = useBusStationSearch(fromSearchText, "from");
  const { data: toOptions = [], isLoading: toLoading } = useBusStationSearch(toSearchText, "to");

  const stationOptions = (stations) =>
    stations.map((station) => ({
      label: station.name,
      value: station.name,
    }));

  return (
    <div>
      <h3 className="text-xl font-bold mb-4">Book Bus Tickets</h3>

      <div className="grid md:grid-cols-4 gap-4">
        <Select
          showSearch={{ onSearch: setFromSearchText, filterOption: false }}
          size="large"
          placeholder="From"
          value={from || undefined}
          onChange={setFrom}
          loading={fromLoading}
          options={stationOptions(fromOptions)}
          variant="borderless"
        />
        <Select
          showSearch={{ onSearch: setToSearchText, filterOption: false }}
          size="large"
          placeholder="To"
          value={to || undefined}
          onChange={setTo}
          loading={toLoading}
          options={stationOptions(toOptions)}
          variant="borderless"
        />

        <BusJourneyCalendar
          value={date}
          onChange={setDate}
          className="h-15 w-full cursor-pointer rounded-xl border border-gray-300 bg-white px-3 text-left text-sm font-semibold focus-visible:outline-2"
        />

        <Select
          size="large"
          options={[
            { label: "1 Seat", value: 1 },
            { label: "2 Seats", value: 2 },
          ]}
        />
      </div>
    </div>
  );
}
