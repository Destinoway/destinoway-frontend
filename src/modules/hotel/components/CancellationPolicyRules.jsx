const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const formatted = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return formatted;
};

const formatMoney = (value, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));

const getChargeLabel = (rule, currency) => {
  const value = Number(rule?.value);
  const estimatedValue = Number(rule?.estimatedValue);
  const hasValue = rule?.value !== null && rule?.value !== undefined;
  const hasEstimatedValue =
    rule?.estimatedValue !== null && rule?.estimatedValue !== undefined;
  const valueType = String(rule?.valueType || "").toLowerCase();

  if (
    (valueType === "amount" &&
      ((hasEstimatedValue && estimatedValue === 0) ||
        (!hasEstimatedValue && value === 0))) ||
    (valueType === "percentage" && hasValue && value === 0) ||
    (valueType === "nights" && hasValue && value === 0)
  ) {
    return "No cancellation charge";
  }

  if (valueType === "percentage" && hasValue && Number.isFinite(value)) {
    const percentage = `${value}% charge`;
    return hasEstimatedValue
      ? `${percentage} (${formatMoney(estimatedValue, currency)})`
      : percentage;
  }

  if (valueType === "nights" && hasValue && Number.isFinite(value)) {
    const nights = `${value} night${value === 1 ? "" : "s"} charge`;
    return hasEstimatedValue
      ? `${nights} (${formatMoney(estimatedValue, currency)})`
      : nights;
  }

  const amount = hasEstimatedValue
    ? estimatedValue
    : valueType === "amount" && hasValue
      ? value
      : null;

  if (amount !== null && Number.isFinite(amount)) {
    return amount === 0
      ? "No cancellation charge"
      : `Cancellation charge: ${formatMoney(amount, currency)}`;
  }

  return "Cancellation charge details unavailable";
};

const getPolicyGroups = (policies) => {
  const list = Array.isArray(policies) ? policies : [policies];

  return list
    .map((policy) => {
      if (Array.isArray(policy?.rules)) return policy;
      if (policy && typeof policy === "object" && "valueType" in policy) {
        return { rules: [policy] };
      }
      if (typeof policy?.text === "string") {
        return { ...policy, rules: [] };
      }
      return null;
    })
    .filter(Boolean);
};

export default function CancellationPolicyRules({
  policies,
  currency = "INR",
}) {
  const groups = getPolicyGroups(policies);
  const hasContent = groups.some(
    (group) => group.rules.length > 0 || group.text,
  );

  if (!hasContent) return null;

  return (
    <div className="space-y-2">
      {groups.map((group, groupIndex) => (
        <div key={`policy-${groupIndex}`} className="space-y-2">
          {typeof group.text === "string" && group.text.trim() && (
            <p className="mb-2 text-[13px] leading-5 text-gray-700">
              {group.text}
            </p>
          )}
          {group.rules.map((rule, ruleIndex) => {
            const start = formatDate(rule?.start);
            const end = formatDate(rule?.end);
            const period =
              start && end
                ? rule.start === rule.end
                  ? start
                  : `${start} - ${end}`
                : start || end || "Cancellation period not provided";

            return (
              <div
                key={`${groupIndex}-${ruleIndex}`}
                className="flex flex-col gap-1 rounded-lg border border-[#E5EEF7] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="mb-0! text-[13px] leading-5 text-gray-700">
                  {period}
                </p>
                <p className="mb-0! shrink-0 text-[13px] font-semibold text-[#9a3412]">
                  {getChargeLabel(rule, currency)}
                </p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
