import { owners } from "./owners.ts";

// Triage duty (lesson 2.8.5, docs/triage.md). One person a week, in
// turn, gives every red run of main a kind, an owner and a date. They
// sort; the owner repairs. The names are those of config/owners.ts
export const rota = ["Marta", "Omar", "Lena", "Kofi"];

// The working day, in UTC hours: 08:00 to 16:00 is 10:00 to 18:00 in
// Kyiv in winter. The history counts in UTC too
export const workingHours = { start: 8, end: 16 };

const hour = 60 * 60 * 1000;
const week = 7 * 24 * hour;
// The Monday the rota starts from. The first name, Marta, is on duty
// that week
const firstMonday = Date.UTC(2026, 0, 5);

// Monday to Friday
function isWorkingDay(moment: Date): boolean {
  const day = moment.getUTCDay();
  return day >= 1 && day <= 5;
}

// When a red that finished at this moment must have its kind, owner
// and date. In the working day: within the hour. Otherwise: at the
// start of the next working day
export function triageBy(finishedAt: Date): Date {
  const hourOfDay = finishedAt.getUTCHours();
  if (
    isWorkingDay(finishedAt) &&
    hourOfDay >= workingHours.start &&
    hourOfDay < workingHours.end
  ) {
    return new Date(finishedAt.getTime() + hour);
  }
  const due = new Date(finishedAt);
  due.setUTCHours(workingHours.start, 0, 0, 0);
  if (hourOfDay >= workingHours.start) {
    due.setUTCDate(due.getUTCDate() + 1);
  }
  while (!isWorkingDay(due)) {
    due.setUTCDate(due.getUTCDate() + 1);
  }
  return due;
}

// Who is on duty at this moment: the rota's names take a week each,
// Monday to Sunday
export function onDuty(moment: Date): string {
  const weeks = Math.floor((moment.getTime() - firstMonday) / week);
  return rota[weeks % rota.length];
}

// Who owns a test that was not green, from its name as the history
// keeps it: "tests/ui/cart.spec.ts › the cart badge › …", or the same
// after "services: " for a test of the services job
export function ownerOf(testName: string): string {
  const file = testName.replace(/^services: /, "").split(" › ")[0];
  const owner = Object.entries(owners).find(([, files]) =>
    files.includes(file),
  );
  return owner?.[0] ?? "nobody: add the file to config/owners.ts";
}
