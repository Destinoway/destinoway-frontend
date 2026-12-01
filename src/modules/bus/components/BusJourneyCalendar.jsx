"use client";

import { getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  Dialog,
  DialogTrigger,
  Heading,
  Popover,
} from "react-aria-components";

const navigationClass =
  "most-text-color flex size-9 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f5f7ff] transition hover:bg-[#e8f0ff] disabled:opacity-30";

export default function BusJourneyCalendar({ value, onChange, className, children }) {
  return (
    <DialogTrigger>
      <Button type="button" className={className} aria-label={value ? `Journey date, ${value}` : "Choose journey date"}>
        {children ?? (value || "Journey date")}
      </Button>
      <Popover
        placement="bottom"
        className="z-[1000] w-[380px] max-w-[calc(100vw-16px)] rounded-xl border border-gray-200 bg-white p-3 shadow-2xl sm:p-4"
      >
        <Dialog aria-label="Choose journey date" className="outline-none">
          {({ close }) => (
            <Calendar
              aria-label="Journey date"
              firstDayOfWeek="mon"
              minValue={today(getLocalTimeZone())}
              value={value ? parseDate(value) : null}
              onChange={(date) => {
                onChange(date.toString());
                close();
              }}
            >
              <div className="most-text-color mb-4 border-b border-gray-200 pb-3 text-sm font-bold">
                <span className="underline decoration-2 underline-offset-4">Journey Date</span>
              </div>
              <div className="mb-4 flex items-center gap-2">
                <Button slot="previous" aria-label="Previous month" className={navigationClass}>
                  <ChevronLeft size={19} strokeWidth={2.5} />
                </Button>
                <Heading className="most-text-color flex-1 text-center text-base font-bold" />
                <Button slot="next" aria-label="Next month" className={navigationClass}>
                  <ChevronRight size={19} strokeWidth={2.5} />
                </Button>
              </div>
              <CalendarGrid className="w-full table-fixed [&_th]:text-base [&_th]:font-bold">
                {(date) => (
                  <CalendarCell
                    date={date}
                    className="mx-auto flex size-8 cursor-pointer items-center justify-center rounded-full text-[13px] font-medium text-[#222] transition-colors hover:bg-[#eef3ff] focus-visible:outline-2 focus-visible:outline-offset-1 data-[disabled]:cursor-default data-[disabled]:text-gray-300 data-[outside-month]:text-gray-300 data-[selected]:bg-[var(--theme-primary)] data-[selected]:font-semibold data-[selected]:text-white sm:size-10"
                  />
                )}
              </CalendarGrid>
            </Calendar>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
