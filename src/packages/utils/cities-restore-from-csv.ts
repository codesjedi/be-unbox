import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

// --- CONFIGURACIÓN DE DB ---

const pool = new Pool({
  connectionString:
    'postgres://postgres:root123@127.0.0.1:5432/unbox-development?schema=public',
});
pool.on('connect', () => console.log('[db-connection] Conexión exitosa'));
pool.on('error', (err) => console.error('[db-connection] Error', err));
const query = (text: string, params?: any[]) => pool.query(text, params);

// --- MAPA DE LIMPIEZA DE DATOS ---

const omitCityList = new Set<string>([
  '-',
  'TOTALES',
  'NAN',
  'NEULAND',
  'UB45840', // Añadido: Esto es un código de usuario, no una ciudad
]);

const cityCorrectionMap = new Map<string, string>([
  ['FDO DE LA MORA', 'FERNANDO DE LA MORA'],
  ['SALTO DEL GIRA', 'SALTO DEL GUAIRA'],
  ['MRA', 'MARIANO ROQUE ALONSO'],
  ['ÑEMBY', 'NEMBY'],
  ['ASUNCIÓN', 'ASUNCION'],
  ['FDO. DE LA MORA', 'FERNANDO DE LA MORA'],
  ['ÑEMYB', 'NEMBY'],
  ['SANTANI', 'SAN ESTANISLAO'],
  ['MINGA GUAZU', 'MINGA GUAZU'],
  ['MINGA GUAZÚ', 'MINGA GUAZU'],
  ['(CAMPO 9)', 'DR. J. EULOGIO ESTIGARRIBIA'],
  ['CURUGUATY', 'VILLA CURUGUATY'],
  ['ASUNCOIN', 'ASUNCION'],
  ['PUERTO FALCON', 'JOSE FALCON'],
  ['M.R. ALONSO', 'MARIANO ROQUE ALONSO'],
  ['GRAL. ELIZARDO AQUINO', 'GENERAL ELIZARDO AQUINO'],
  ['CAAGUAZÚ', 'CAAGUAZU'],
  ['ALTO PARANA', 'CIUDAD DEL ESTE'],
  ['SAN JUAN BAUTISTA', 'SAN JUAN BAUTISTA DE LAS MISIONES'],
  ['OBLIGADO ITAPÚA', 'OBLIGADO'],
  ['OBLIGADO  ITAPÚA', 'OBLIGADO'], // Doble espacio
  ['CAACUPÉ', 'CAACUPE'],
  ['GUAYAIBI', 'GUAJAYVI'],
  ['CDE', 'CIUDAD DEL ESTE'],
  ['J.A.SALDIVAR', 'J. AUGUSTO SALDIVAR'],
  ['YVY YA U', 'YBY YAU'],
  ['FERNANDO DE LA MORA ZONA SUR', 'FERNANDO DE LA MORA'],
  ['ASUNCION PARAGUAY', 'ASUNCION'],
  ['CAAPUCÚ', 'CAAPUCU'],
  ['MARIA AUXILIADORA', 'TOMAS ROMERO PEREIRA'],
  ['ITAUGUÁ', 'ITAUGUA'],
  ['ENCARNACIÓN', 'ENCARNACION'],
  ['LAMBARÉ', 'LAMBARE'],
  ['GRAL. RESQUIN', 'GENERAL FRANCISCO ISIDORO RESQUIN'],
  ['PTE FRANCO', 'PRESIDENTE FRANCO'],
  ['NEPOMUCENO', 'SAN JUAN NEPOMUCENO'],
  ['SANTA ROSA MISIONES', 'SANTA ROSA'],
  ['SAN PEDRO', 'SAN PEDRO DEL YCUAMANDYYU'],
  ['PARAGUAY', 'ASUNCION'],
  ['BELLA VISTA SUR', 'BELLA VISTA'],
  ['NANAWA (EX PUERTO ELSA)', 'NANAWA'],
  ['AUSNCION', 'ASUNCION'],
  ['CARLOS A. LOPEZ', 'CARLOS ANTONIO LOPEZ'],
  ['CAMPO 9', 'DR. J. EULOGIO ESTIGARRIBIA'],
  ['GUAYAYBI', 'GUAJAYVI'],
  ['SAN LORENZ', 'SAN LORENZO'],
  ['DR. J. E. ESTIGARRIBIA (CAMPO 9)', 'DR. J. EULOGIO ESTIGARRIBIA'],
  ['PUERTO ELSA', 'NANAWA'],
  ['ENCARNACION - ITAPUA', 'ENCARNACION'],
  ['CRUCE GUARANI', 'CORPUS CHRISTI'],
  ['JUAN LEON MALLORQUIN', 'DR. JUAN LEON MALLORQUIN'],
  ['CAPIATA RUTA 1 KM 17', 'CAPIATA'],
  ['?TAPUA', 'OBLIGADO'],
  ['CAPIATÁ RUTA 2 KM 27/5', 'CAPIATA'],
  ['CAAZAPÁ', 'CAAZAPA'],
  ['CANINDEYÚ - CURUGUATY', 'VILLA CURUGUATY'],
  ['HUNGRÍA CASI TTE AMÉRICO PICCO', 'VILLA ELISA'],
  ['FERNANDO DE LA MORA ZONA NORTE', 'FERNANDO DE LA MORA'],
  ['CAPIATA RUTA 1', 'CAPIATA'],
  ['VILLARICA', 'VILLARRICA'],
  ['DR JUAN MANUEL FRUTOS', 'DR. JUAN MANUEL FRUTOS'],
  ['BENJAMÍN ACEVAL', 'BENJAMIN ACEVAL'],
  ['GASPAR R.F.(NANAWA)', 'NANAWA'],
  ['CAPIATÁ', 'CAPIATA'],
  ['ZEBALLOS CUE', 'ASUNCION'],
  ['AREGUÁ', 'AREGUA'],
  ['CAMPO9', 'DR. J. EULOGIO ESTIGARRIBIA'],
  ['SAN IGNACIO MISIONES', 'SAN IGNACIO'],
  ['SAN JOSÉ DE LOS ARROYOS', 'SAN JOSE DE LOS ARROYOS'],
  ['FERNANDO DE LA MORA (CENTRAL)', 'FERNANDO DE LA MORA'],
  ['CONCEPCIÓN', 'CONCEPCION'],
  ['ITÁ', 'ITA'],
  ['SAN PEDRO DE YCUAMANDIYU', 'SAN PEDRO DEL YCUAMANDYYU'],
  ['SAN JUAN NEPONUSENO', 'SAN JUAN NEPOMUCENO'],
  ['ASUNCIÓN, FERNANDO DE LA MORA', 'FERNANDO DE LA MORA'],
  ['J.AUGUSTO SALDIVAR', 'J. AUGUSTO SALDIVAR'],
  ['YPANÉ', 'YPANE'],
  ['ESTADOS UNIDOS', 'ASUNCION'],
  ['ÑUMI', 'NUMI'],
  ['GENERAL DELGADO ITAPUA', 'GENERAL DELGADO'],
  ['CORONEL OVIEDO.', 'CORONEL OVIEDO'],
  ['CUIDAD DEL ESTE', 'CIUDAD DEL ESTE'],
  ['SAN PEDRO DE YCUAMANDYYÚ', 'SAN PEDRO DEL YCUAMANDYYU'],
  ['J AUGUSTO', 'J. AUGUSTO SALDIVAR'],
  ['SALTO DEL GUAIRÁ', 'SALTO DEL GIRA'],
  ['J AUGUSTO SALDÍVAR', 'J. AUGUSTO SALDIVAR'],
  ['ISLA PUCÚ', 'ISLA PUCU'],
  ['SANTA RITA - ALTO PARANÁ', 'SANTA RITA'],
  ['SAN LORENZO REDUCTO', 'SAN LORENZO'],
]);

/**
 * (NUEVO) Función de ayuda para limpiar nombres de ciudades.
 * @param rawCity El nombre de la ciudad tal como viene del CSV
 * @returns El nombre limpio y normalizado, o 'null' si debe omitirse.
 */
const cleanCityName = (rawCity: string): string | null => {
  if (!rawCity) return null;

  // 1. Normalizar: MAYÚSCULAS, sin espacios extra, sin comas al final, normalizar espacios internos
  const upperCity = rawCity
    .toUpperCase()
    .trim()
    .replace(/,$/, '') // Quitar coma al final (ej: "MINGA GUAZU,")
    .trim() // Quitar espacio si la coma estaba al final
    .replace(/\s+/g, ' '); // Reemplazar múltiples espacios por uno (ej: "OBLIGADO  ITAPÚA")

  // 2. Omitir si está en la lista de omisión
  if (omitCityList.has(upperCity)) {
    return null;
  }

  // 3. Corregir si está en el mapa de corrección
  if (cityCorrectionMap.has(upperCity)) {
    return cityCorrectionMap.get(upperCity);
  }

  // 4. Devolver el nombre normalizado
  return upperCity;
};

// --- LÓGICA PRINCIPAL DEL SCRIPT ---

const main = async () => {
  const csvFileName = 'input.csv';
  const sqlOutputFileName = 'update_users_from_csv.sql';
  const txtOutputFileName = 'ciudades-no-existentes.txt';

  const csvFilePath = path.join(__dirname, csvFileName);

  // --- 2. Leer y Parsear el CSV (MODIFICADO) ---
  console.log(`Leyendo archivo CSV: ${csvFileName}...`);

  let records;
  try {
    // ***** CAMBIO PRINCIPAL AQUÍ *****
    // Cambiado de 'utf-8' a 'latin1' para leer tildes correctamente
    const fileContent = fs.readFileSync(csvFilePath, 'latin1');

    records = parse(fileContent, {
      delimiter: ';',
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch (err) {
    console.error(`Error al leer el archivo ${csvFileName}:`, err.message);
    return;
  }

  // --- 3. Procesar y Agrupar datos del CSV (MODIFICADO) ---

  const cityToUsersMap = new Map<string, Set<string>>();
  const allCitiesInCSV = new Set<string>();

  for (const record of records) {
    const code = record['CODIGO UB'];
    const rawCity = record['Ciudad'];

    // (NUEVO) Usar la función de limpieza robusta
    const cleanedCityName = cleanCityName(rawCity);

    // Omitir la fila si la ciudad fue omitida (devuelve null)
    if (!cleanedCityName || !code) {
      continue;
    }

    allCitiesInCSV.add(cleanedCityName);

    if (!cityToUsersMap.has(cleanedCityName)) {
      cityToUsersMap.set(cleanedCityName, new Set<string>());
    }
    cityToUsersMap.get(cleanedCityName).add(code);
  }

  if (allCitiesInCSV.size === 0) {
    console.log('No se encontraron ciudades válidas en el CSV.');
    return;
  }

  console.log(
    `CSV procesado. Se encontraron ${allCitiesInCSV.size} ciudades únicas (limpias) para validar.`,
  );

  // --- 4. Validar ciudades contra la Base de Datos ---
  console.log('Validando ciudades contra la base de datos...');

  const citiesToCheck = [...allCitiesInCSV];
  const validationQuery = `SELECT name FROM cities WHERE name = ANY($1::text[])`;

  const dbResult = await query(validationQuery, [citiesToCheck]);

  const existingDbCities = new Set<string>(
    dbResult.rows.map((row) => row.name),
  );

  console.log(
    `Validación completa: ${existingDbCities.size} de ${citiesToCheck.length} ciudades existen en la DB.`,
  );

  // --- 5. Generar archivos de salida ---
  const sqlStatements: string[] = [
    `-- Archivo generado el: ${new Date().toISOString()}\n`,
  ];
  const missingCities: string[] = [];

  for (const [cityName, userCodesSet] of cityToUsersMap.entries()) {
    if (existingDbCities.has(cityName)) {
      const userCodes = [...userCodesSet];
      const formattedCodesList = userCodes.map((c) => `'${c}'`).join(', ');
      const escapedCityName = cityName.replace(/'/g, "''");

      sqlStatements.push(
        `-- Actualizando ${userCodes.length} usuarios para: ${cityName}`,
      );
      const updateSql = `
UPDATE users
SET city_id = (SELECT id FROM cities WHERE name = '${escapedCityName}')
WHERE code IN (${formattedCodesList});\n`;
      sqlStatements.push(updateSql);
    } else {
      missingCities.push(cityName);
    }
  }

  // --- 6. Escribir los archivos ---

  const sqlFilePath = path.join(__dirname, sqlOutputFileName);
  fs.writeFileSync(sqlFilePath, sqlStatements.join('\n'));
  console.log(`\n✅ Archivo SQL generado: ${sqlOutputFileName}`);

  if (missingCities.length > 0) {
    const txtFilePath = path.join(__dirname, txtOutputFileName);
    fs.writeFileSync(txtFilePath, [...new Set(missingCities)].join('\n'));
    console.log(
      `⚠️  Se encontraron ${missingCities.length} ciudades no existentes. Ver: ${txtOutputFileName}`,
    );
  } else {
    console.log(
      '👍 Todas las ciudades (limpias) del CSV fueron encontradas en la base de datos.',
    );
  }
};

// --- EJECUCIÓN DEL SCRIPT ---

main()
  .catch((err) => {
    console.error('Ocurrió un error inesperado en el script:', err);
  })
  .finally(() => {
    console.log('\nCerrando conexión con la base de datos.');
    pool.end();
  });
