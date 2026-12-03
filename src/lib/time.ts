const TIME_ZONE = "America/Sao_Paulo";

export function brasiliaTime(date: Date) {
  return date.toLocaleTimeString("pt-BR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
}

export function brasiliaEventDate(date: string) {
  return new Date(date).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE, hourCycle: "h23" }) + " BRT";
}