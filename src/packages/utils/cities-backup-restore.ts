import { Pool } from 'pg';
import * as fs from 'fs'; // Para escribir archivos
import * as path from 'path'; // Para crear rutas de archivo

/**
 * Configuración de la conexión a la base de datos.
 */
const pool = new Pool({
  connectionString:
    'postgres://postgres:root123@127.0.0.1:5432/unbox-development?schema=public',
});

pool.connect((err, client, release) => {
  if (err) {
    return console.error(
      '[db-connection] Error al conectar con PostgreSQL:',
      err.stack,
    );
  }
  console.log(`[db-connection] Conexión exitosa a base de datos local`);
  release();
});

/**
 * Función de utilidad para ejecutar consultas (queries).
 */
const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};

// --- LÓGICA PRINCIPAL DEL SCRIPT ---

const main = async () => {
  // 1. OBTENER LOS DATOS
  console.log('Obteniendo datos de la base de datos...');

  const userAddressesQuery = `
    SELECT 
        c.name AS city_name,
        STRING_AGG(u.code, ',') AS user_codes
    FROM user_addresses ua
        LEFT JOIN users u ON ua.user_id = u.id
        LEFT JOIN cities c ON ua.city_id = c.id
    WHERE 
        c.name IS NOT NULL 
        AND u.code IS NOT NULL
    GROUP BY c.name
  `; // Quitamos el LIMIT 2 para procesar todo

  const result = await query(userAddressesQuery);

  if (result.rows.length === 0) {
    console.log('No se encontraron datos para procesar.');
    return;
  }

  console.log(`Se encontraron ${result.rows.length} ciudades para procesar.`);

  // 2. GENERAR LAS SENTENCIAS SQL (CON LÓGICA 'IN')
  console.log('Generando sentencias UPDATE compactas (usando IN)...');

  const allSqlStatements: string[] = [];
  allSqlStatements.push(
    `-- Archivo generado automáticamente el: ${new Date().toISOString()}`,
  );
  allSqlStatements.push(
    `-- Total de ciudades a procesar: ${result.rows.length}\n`,
  );

  let totalUsersToUpdate = 0;

  // Itera sobre cada fila: { city_name: 'NUEVA LONDRES', user_codes: 'UB64752,UB75477' }
  for (const row of result.rows) {
    const cityName = row.city_name;
    // .split(',') crea el array: ['UB64752', 'UB75477']
    // .filter(Boolean) elimina strings vacíos si los hubiera
    const userCodes = row.user_codes.split(',').filter(Boolean);

    if (userCodes.length === 0) {
      continue; // No hay usuarios para esta ciudad
    }

    // IMPORTANTE: Escapar comillas simples en los nombres de ciudades
    const escapedCityName = cityName.replace(/'/g, "''");

    // Convertir el array de JS ['code1', 'code2']
    // al formato SQL: ('code1', 'code2')
    const formattedCodesList = userCodes
      .map((code) => `'${code.trim()}'`) // Añade comillas simples a cada código
      .join(', '); // Une con comas

    allSqlStatements.push(
      `\n-- === Actualizando ${userCodes.length} usuarios para la ciudad: ${cityName} ===`,
    );

    // **AQUÍ ESTÁ LA NUEVA LÓGICA**
    // Se genera UNA sola sentencia por ciudad
    const updateSql = `
UPDATE users
SET city_id = (SELECT id FROM cities WHERE name = '${escapedCityName}')
WHERE code IN (${formattedCodesList});`;

    allSqlStatements.push(updateSql);
    totalUsersToUpdate += userCodes.length;
  }

  console.log(
    `\nSe generaron un total de ${result.rows.length} sentencias UPDATE (una por ciudad).`,
  );
  console.log(
    `Estas sentencias actualizarán a un total de ${totalUsersToUpdate} usuarios.`,
  );

  // 3. ESCRIBIR EL ARCHIVO .SQL
  const outputFileName = 'update_user_cities_compact.sql'; // Nuevo nombre

  const outputPath = path.join(__dirname, outputFileName);
  const fileContent = allSqlStatements.join('\n');

  try {
    fs.writeFileSync(outputPath, fileContent);
    console.log(`\n✅ ¡Éxito! Archivo SQL generado en:`);
    console.log(outputPath);
  } catch (err) {
    console.error('Error al escribir el archivo SQL:', err);
  }
};

// --- EJECUCIÓN DEL SCRIPT ---

main()
  .catch((err) => {
    console.error('Ocurrió un error inesperado en el script:', err);
  })
  .finally(() => {
    // Cerrar el pool para que el script termine
    console.log('\nCerrando conexión con la base de datos.');
    pool.end();
  });
