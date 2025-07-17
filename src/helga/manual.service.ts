import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

import { PrismaService } from '@db/prisma/prisma.service';
import { SettingsService } from 'src/settings/settings.service';
import { Prisma } from '@prisma/client';

interface CSVRow {
  tracking: string;
  notas: string;
  descripcion: string;
  peso: string;
}

@Injectable()
export class ManualService {
  constructor(
    private prisma: PrismaService,
    private settingsService: SettingsService,
  ) {}

  async checkMissingPackages() {
    try {
      const csvPath = path.join(
        __dirname,
        '../../assets/PAQUETES_PENDIENTES.csv',
      );
      const csvData = fs.readFileSync(csvPath, 'utf-8');

      const records: CSVRow[] = parse(csvData, {
        columns: true,
        skip_empty_lines: true,
        delimiter: ';',
        trim: true,
      });

      const createdPackages = [];

      for (const row of records) {
        const pkg = await this.prisma.package.findUnique({
          where: { trackingId: row.tracking },
        });

        if (!pkg) {
          const store = await this.prisma.store.findFirst();
          const user = await this.prisma.user.findFirst({
            where: { code: row.notas.trim().toUpperCase() },
          });
          const exchange = Number(
            (await this.settingsService.getExchange()).value,
          );

          const newPackage: Prisma.PackageCreateInput = {
            weight: Number(row.peso),
            trackingId: row.tracking,
            description: row.descripcion,
            store: {
              connect: {
                id: store.id,
              },
            },
            status: 'IN_TRANSIT',
            exchange,
          };

          if (user) newPackage.user = { connect: { id: user.id } };

          await this.prisma.package.create({
            data: newPackage,
          });

          createdPackages.push(row.tracking);
          console.log(
            `Created package ${row.tracking} - ${row.descripcion}. Linked to user: ${user?.code}`,
          );
        }
      }

      console.log('Created', createdPackages.length);
    } catch (error) {
      console.error(error);
    }

    return { msg: true };
  }
}
