import Image from "next/image";

const IMG = "/images/bus";

// Mobile frame shows only the first four, with its own icons and short labels.
const TRUST_ITEMS_MOBILE = [
  { title: "Secure Payments", icon: `${IMG}/m-trust-secure.svg`, size: 32 },
  { title: "Best Price", icon: `${IMG}/m-trust-price.svg`, size: 32 },
  { title: "24/7 Support", icon: `${IMG}/m-trust-support.svg`, size: 28 },
  { title: "Easy Booking", icon: `${IMG}/m-trust-booking.svg`, size: 28 },
];

const TRUST_ITEMS = [
  { title: "Secure Payments", text: "Your payment information is safe with us.", icon: `${IMG}/trust-secure.svg`, size: [21.33, 26.67] },
  { title: "Best Price Guarantee", text: "Find a lower price? We'll match it for you.", icon: `${IMG}/trust-price.svg`, size: [24, 24] },
  { title: "24/7 Support", text: "We're here to help you anytime, anywhere.", icon: `${IMG}/trust-support.svg`, size: [24, 28] },
  { title: "Easy Booking", text: "Book in just a few clicks with a hassle-free experience.", icon: `${IMG}/trust-booking.svg`, size: [26.63, 26.67] },
  { title: "Worldwide Coverage", text: "Thousands of destinations across the globe.", icon: `${IMG}/trust-world.svg`, size: [26.67, 26.67] },
  { title: "Safe & Trusted", text: "Trusted by millions of travelers worldwide.", icon: `${IMG}/trust-safe.svg`, size: [21.33, 26.67] },
];

export default function TrustSection({ spacing = "mt-2 md:mt-5" }) {
  return (
    <section className={`mx-auto w-full max-w-[1217px] px-2.5 sm:px-4 ${spacing}`}>
      {/* Mobile: one compact row of four */}
      <ul className="grid grid-cols-4 rounded-2xl border-[0.667px] border-[#e4e4e4] bg-[var(--theme-white)] px-1 py-3 md:hidden">
        {TRUST_ITEMS_MOBILE.map((item, i) => (
          <li
            key={item.title}
            className={`flex flex-col items-center justify-end gap-1 px-1 text-center ${i > 0 ? "border-l border-[#e4e4e4]" : ""}`}
          >
            <Image src={item.icon} alt="" width={item.size} height={item.size} />
            <span className="text-xs leading-4 font-bold text-[var(--theme-text-primary)]">{item.title}</span>
          </li>
        ))}
      </ul>

      {/* Tablet / desktop */}
      <ul className="hidden rounded-xl bg-[var(--theme-white)] drop-shadow-[0_8px_15px_rgba(0,0,0,0.08)] md:grid md:grid-cols-3 lg:grid-cols-6">
        {TRUST_ITEMS.map((item, i) => (
          <li
            key={item.title}
            className={`flex items-start gap-3 border-[rgba(197,198,208,0.49)] px-3.5 py-6 ${i > 0 ? "lg:border-l" : ""} ${
              i % 3 !== 0 ? "max-lg:border-l" : ""
            } ${i >= 3 ? "max-lg:border-t" : ""}`}
          >
            <Image src={item.icon} alt="" width={item.size[0]} height={item.size[1]} className="shrink-0" />
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-[13px] leading-4.5 font-bold text-[var(--theme-text-primary)]">{item.title}</h3>
              <p className="text-xs leading-4 text-gray-500">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
