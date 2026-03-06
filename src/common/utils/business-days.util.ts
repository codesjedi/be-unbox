import { getDay, addDays, isSameDay, startOfDay } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

const TIMEZONE = 'America/Asuncion';

/**
 * Verifica si una fecha es día hábil (lunes-sábado, excluyendo días festivos)
 * @param date Fecha a verificar
 * @param holidays Lista de días festivos
 * @returns true si es día hábil, false en caso contrario
 */
export function isBusinessDay(date: Date, holidays: Date[] = []): boolean {
  const dateInTz = toZonedTime(date, TIMEZONE);
  const dateStart = startOfDay(dateInTz);

  // En Paraguay, autogestión permite lunes-sábado; solo domingo queda bloqueado.
  if (getDay(dateStart) === 0) {
    return false;
  }

  // Verificar si es día festivo
  const isHoliday = holidays.some((holiday) =>
    isSameDay(startOfDay(toZonedTime(holiday, TIMEZONE)), dateStart),
  );

  return !isHoliday;
}

/**
 * Obtiene el siguiente día hábil a partir de una fecha dada
 * @param date Fecha de inicio
 * @param holidays Lista de días festivos
 * @returns Siguiente día hábil
 */
export function getNextBusinessDay(
  date: Date,
  holidays: Date[] = [],
): Date {
  let nextDay = addDays(date, 1);
  while (!isBusinessDay(nextDay, holidays)) {
    nextDay = addDays(nextDay, 1);
  }
  return nextDay;
}

/**
 * Valida si un rango horario es válido según el día de la semana
 * @param date Fecha del delivery
 * @param startTime Hora de inicio
 * @param endTime Hora de fin
 * @returns true si el rango es válido, false en caso contrario
 */
export function isValidTimeRange(
  date: Date,
  startTime: Date,
  endTime: Date,
): { valid: boolean; error?: string } {
  // Convertir fechas a timezone de Paraguay
  const dateInTz = toZonedTime(date, TIMEZONE);
  const startTimeInTz = toZonedTime(startTime, TIMEZONE);
  const endTimeInTz = toZonedTime(endTime, TIMEZONE);

  const dayOfWeek = getDay(dateInTz); // 0 = Domingo, 6 = Sábado

  // Domingo no permitido
  if (dayOfWeek === 0) {
    return {
      valid: false,
      error: 'Los domingos no están permitidos para deliveries',
    };
  }

  // Extraer horas y minutos
  const startHour = startTimeInTz.getHours();
  const startMinute = startTimeInTz.getMinutes();
  const endHour = endTimeInTz.getHours();
  const endMinute = endTimeInTz.getMinutes();

  const startTimeMinutes = startHour * 60 + startMinute;
  const endTimeMinutes = endHour * 60 + endMinute;

  // Validar que startTime < endTime
  if (startTimeMinutes >= endTimeMinutes) {
    return {
      valid: false,
      error: 'La hora de inicio debe ser anterior a la hora de fin',
    };
  }

  // Sábado: 9:00 AM - 12:00 PM
  if (dayOfWeek === 6) {
    const minTime = 9 * 60; // 9:00 AM
    const maxTime = 12 * 60; // 12:00 PM

    if (startTimeMinutes < minTime || endTimeMinutes > maxTime) {
      return {
        valid: false,
        error:
          'Los sábados solo se permiten horarios de 9:00 AM a 12:00 PM',
      };
    }
  } else {
    // Lunes-Viernes: 9:00 AM - 6:00 PM
    const minTime = 9 * 60; // 9:00 AM
    const maxTime = 18 * 60; // 6:00 PM (18:00)

    if (startTimeMinutes < minTime || endTimeMinutes > maxTime) {
      return {
        valid: false,
        error:
          'Los días hábiles (lunes-viernes) solo se permiten horarios de 9:00 AM a 6:00 PM',
      };
    }
  }

  return { valid: true };
}
