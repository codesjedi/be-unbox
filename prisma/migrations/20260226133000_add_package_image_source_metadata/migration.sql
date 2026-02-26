CREATE TYPE "PackageImageSource" AS ENUM ('MANUAL', 'HELGA');

ALTER TABLE "package_images"
  ADD COLUMN "source" "PackageImageSource" NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN "source_ref" TEXT,
  ADD COLUMN "checksum" TEXT;

CREATE UNIQUE INDEX "package_images_package_id_checksum_key"
  ON "package_images" ("package_id", "checksum");
