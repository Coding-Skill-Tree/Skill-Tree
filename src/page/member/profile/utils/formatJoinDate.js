export function formatJoinDate(isoString, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(isoString));

  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}/${get("month")}/${get("day")}`;
}
