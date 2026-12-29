import { clock, type State } from "./model.ts";
export function calendarExport(
  s: State,
  exams: State["exams"],
  slots: State["slots"],
) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const byId = new Map(s.goals.map((g) => [g.id, g]));
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cumbre//ES",
    ...exams.flatMap((e) => [
      "BEGIN:VEVENT",
      "UID:" + e.id + "@study-planner",
      "DTSTAMP:" + stamp,
      (e.time ? "DTSTART:" : "DTSTART;VALUE=DATE:") +
        e.date.replaceAll("-", "") +
        (e.time ? "T" + e.time.replace(":", "") + "00" : ""),
      "SUMMARY:" +
        [s.courses.find((c) => c.id === e.course)?.name, e.name]
          .join(" · ")
          .replace(/[\r\n,;]/g, " "),
      "LOCATION:" + e.place.replace(/[\r\n,;]/g, " "),
      "END:VEVENT",
    ]),
    ...slots.flatMap((x) => [
      "BEGIN:VEVENT",
      "UID:" + x.id + "@study-planner",
      "DTSTAMP:" + stamp,
      "DTSTART:" +
        x.date.replaceAll("-", "") +
        "T" +
        clock(x.h).replace(":", "") +
        "00",
      "DURATION:PT" + x.m + "M",
      "SUMMARY:" + byId.get(x.g)!.name.replace(/[\r\n,;]/g, " "),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
