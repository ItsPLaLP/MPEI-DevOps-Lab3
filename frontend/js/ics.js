function escapeIcsText(value = "") {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsUtc(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("У одного из выбранных событий указано некорректное время.");
  }
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function foldLine(line) {
  const parts = [];
  let current = "";
  let bytes = 0;

  for (const character of line) {
    const characterBytes = new TextEncoder().encode(character).length;
    if (bytes + characterBytes > 75 && current) {
      parts.push(current);
      current = ` ${character}`;
      bytes = characterBytes + 1;
    } else {
      current += character;
      bytes += characterBytes;
    }
  }

  parts.push(current);
  return parts;
}

export function createCalendar(events) {
  if (events.length === 0) {
    throw new Error("Сначала выберите хотя бы одно мероприятие.");
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MPEI DevOps Lab3//Moscow Events//RU",
    "CALSCALE:GREGORIAN",
  ];

  for (const event of events) {
    const venue = event.venue || {};
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(event.id)}@moscow-events.local`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(event.starts_at)}`,
      `DTEND:${toIcsUtc(event.ends_at)}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `LOCATION:${escapeIcsText(venue.formatted_address || "Адрес не указан")}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.flatMap(foldLine).join("\r\n")}\r\n`;
}
