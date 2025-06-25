import { join } from 'path';
import { writeFileSync } from 'fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function generateEnum() {
  try {
    const permissions = await prisma.permission.findMany();

    const fileHeader = `// This file was automatically generated. Do not edit it manually.\n// * RUN npm run gen:permissions-enum TO REGENERATE \n\n`;

    const enumContent =
      fileHeader +
      `export enum Permissions {\n${permissions
        .map(
          (perm) =>
            `  ${perm.name.toUpperCase().replace(/[^A-Z0-9_]/g, '_')} = "${perm.name}",`,
        )
        .join('\n')}\n}`;

    const filePath = join(__dirname, 'src/auth/types/permissions.enum.ts');
    const seedPath = join(__dirname, 'prisma/seeds/data/permissions.enum.ts');
    writeFileSync(filePath, enumContent);
    writeFileSync(seedPath, enumContent);

    console.log('✅ Enum de permisos generado correctamente.');
  } catch (error) {
    console.error('❌ Error generando el enum:', error);
  } finally {
    await prisma.$disconnect();
  }
}

generateEnum();
