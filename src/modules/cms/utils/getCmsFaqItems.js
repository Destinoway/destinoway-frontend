export function getCmsFaqItems(data) {
  const items = Array.isArray(data?.items) && data.items.length
    ? data.items
    : data?.faqs;

  return Array.isArray(items)
    ? items.filter((item) =>
        typeof item?.question === "string" && item.question.trim() &&
        typeof item?.answer === "string" && item.answer.trim(),
      )
    : [];
}
