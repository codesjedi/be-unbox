// seed.ts
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

let prisma: PrismaClient;

interface CSVRow {
  'Codigo concatenado': string;
  'Codigo de Departamento': string;
  'Descripcion de Departamento': string;
  'Codigo de Distrito': string;
  'Descripcion de Distrito': string;
  Area: string;
  'Codigo de Barrio/Localidad': string;
  'Descripcion de Barrio/Localidad': string;
}

const zoneIds = new Map<string, string>();
const cityIds = new Map<string, string>();

let neighborhoodCount = 0;
let errorCount = 0;

export async function seedZonesCitiesAndNeighborhoods(_prisma: PrismaClient) {
  prisma = _prisma;

  try {
    const csvPath = path.join(
      __dirname,
      'data/py_zones_cities_neighborhoods.csv',
    );
    const csvData = fs.readFileSync(csvPath, 'utf-8');

    const records: CSVRow[] = parse(csvData, {
      columns: true,
      skip_empty_lines: true,
      delimiter: ';',
      trim: true,
    });

    console.log('- Seeding zones...');
    for (const row of records) {
      const zoneCode = row['Codigo de Departamento'];
      const zoneName = row['Descripcion de Departamento'];
      const cityCode = row['Codigo de Distrito'];
      const cityName = row['Descripcion de Distrito'];
      const neighborhoodName = row['Descripcion de Barrio/Localidad'];
      const neighborhoodCode = row['Codigo de Barrio/Localidad'];

      try {
        const zoneId = await getZoneId(zoneCode, zoneName);
        const cityId = await getCityId(cityCode, cityName, zoneId, zoneCode);
        await createNeighborhood(neighborhoodName, neighborhoodCode, cityId);
        neighborhoodCount++;
      } catch (error) {
        errorCount++;
      }
    }

    console.log('- Created:');
    console.log('\t-', zoneIds.size, 'zones');
    console.log('\t-', cityIds.size, 'cities');
    console.log('\t-', neighborhoodCount, 'neighborhoods');
    console.log('\t- Errors', errorCount);
    console.log('- Zones seed completed!');
  } catch (error) {
    console.error('- Error while seeding zones:', error);
  }
}

async function getZoneId(code: string, name: string) {
  const id = zoneIds.get(code);

  if (id) return id;

  const zone = await prisma.zone.upsert({
    where: { name },
    update: {},
    create: { name },
  });

  zoneIds.set(code, zone.id);
  return zone.id;
}

async function getCityId(
  cityCode: string,
  name: string,
  zoneId: string,
  zoneCode: string,
) {
  const key = `z${zoneCode}-c${cityCode}`;
  const id = cityIds.get(key);

  if (id) return id;

  const city = await prisma.city.upsert({
    where: { name },
    update: {},
    create: { name, zoneId },
  });

  cityIds.set(key, city.id);
  return city.id;
}
async function createNeighborhood(name: string, code: string, cityId: string) {
  return await prisma.neighborhood.create({
    data: { name, code, cityId },
  });
}
