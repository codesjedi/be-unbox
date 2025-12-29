import { PrismaClient } from '@prisma/client';

/**
 * Días festivos de Paraguay
 * Nota: Algunos días festivos varían cada año (como Viernes Santo)
 * Actualizar según sea necesario
 */
const holidays = [
  // 2026
  { date: new Date('2026-01-01'), name: 'Año Nuevo' },
  { date: new Date('2026-03-01'), name: 'Día de los Héroes' },
  { date: new Date('2026-04-03'), name: 'Viernes Santo' }, // Verificar fecha exacta
  { date: new Date('2026-05-01'), name: 'Día del Trabajador' },
  { date: new Date('2026-05-14'), name: 'Día de la Independencia' },
  { date: new Date('2026-05-15'), name: 'Día de la Independencia' },
  { date: new Date('2026-06-12'), name: 'Día de la Paz del Chaco' },
  { date: new Date('2026-08-15'), name: 'Fundación de Asunción' },
  { date: new Date('2026-09-29'), name: 'Batalla de Boquerón' },
  { date: new Date('2026-12-08'), name: 'Virgen de Caacupé' },
  { date: new Date('2026-12-25'), name: 'Navidad' },
];

export async function seedHolidays(prisma: PrismaClient) {
  console.log('🌴 Seeding holidays...');

  let created = 0;
  let updated = 0;

  for (const holiday of holidays) {
    const existing = await prisma.holiday.findUnique({
      where: { date: holiday.date },
    });

    if (existing) {
      await prisma.holiday.update({
        where: { date: holiday.date },
        data: { name: holiday.name },
      });
      updated++;
    } else {
      await prisma.holiday.create({
        data: {
          date: holiday.date,
          name: holiday.name,
        },
      });
      created++;
    }
  }

  console.log(`✅ Seeded holidays: ${created} created, ${updated} updated`);
  console.log(`📅 Total holidays in database: ${holidays.length}`);
}

