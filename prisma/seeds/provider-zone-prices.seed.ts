import { PrismaClient } from '@prisma/client';

export async function seedProviderZonePrices(prisma: PrismaClient) {
  // Obtener todos los delivery providers
  const providers = await prisma.deliveryProvider.findMany();
  
  if (providers.length === 0) {
    console.log('- No delivery providers found. Skipping provider zone prices seed.');
    return;
  }

  // Obtener todas las ciudades
  const cities = await prisma.city.findMany();
  
  if (cities.length === 0) {
    console.log('- No cities found. Skipping provider zone prices seed.');
    return;
  }

  let createdCount = 0;
  let updatedCount = 0;

  // Crear precios para cada combinación de provider y city
  for (const provider of providers) {
    for (const city of cities) {
      // Verificar si ya existe un precio para esta combinación
      const existingPrice = await prisma.providerZonePrice.findFirst({
        where: {
          providerId: provider.id,
          cityId: city.id,
        },
      });

      if (existingPrice) {
        // Si existe, actualizar con valores por defecto si es necesario
        // (opcional: solo actualizar si los valores están en 0 o son inválidos)
        if (existingPrice.costPrice === 0 || existingPrice.salePrice === 0) {
          await prisma.providerZonePrice.update({
            where: { id: existingPrice.id },
            data: {
              costPrice: 50000, // Valor por defecto en PYG
              salePrice: 60000, // Valor por defecto en PYG
            },
          });
          updatedCount++;
        }
      } else {
        // Crear nuevo precio con valores por defecto
        await prisma.providerZonePrice.create({
          data: {
            providerId: provider.id,
            cityId: city.id,
            costPrice: 50000, // Valor por defecto en PYG
            salePrice: 60000, // Valor por defecto en PYG
          },
        });
        createdCount++;
      }
    }
  }

  console.log(`- Provider zone prices seed completed:`);
  console.log(`\t- Created: ${createdCount} prices`);
  console.log(`\t- Updated: ${updatedCount} prices`);
  console.log(`\t- Total providers: ${providers.length}`);
  console.log(`\t- Total cities: ${cities.length}`);
}



