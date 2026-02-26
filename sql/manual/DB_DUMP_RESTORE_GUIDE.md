# Dump de prod y restore local (automatizado)

## 1) Instalar `pg_dump` / `pg_restore`

### macOS (Homebrew) - recomendado (solo cliente)
```bash
brew install libpq
echo 'export PATH="/opt/homebrew/opt/libpq/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Si tenes Mac Intel, probablemente el path sea:
```bash
echo 'export PATH="/usr/local/opt/libpq/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Alternativa (cliente + servidor):
```bash
brew install postgresql@15
echo 'export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### Ubuntu/Debian
```bash
sudo apt update
sudo apt install -y postgresql-client
```

### Verificar
```bash
pg_dump --version
pg_restore --version
```

## 2) Levantar DB local con Docker

Desde `be-unbox/`:
```bash
make db-up
make db-wait
```

La configuracion actual de `docker-compose.yml` usa:
- host: `127.0.0.1`
- port: `5433`
- db: `unbox-development`
- user: `admin`
- password: `password`

## 3) Flujo automatizado completo (prod -> local)

Desde `be-unbox/`:
```bash
make prod-to-local \
  PROD_HOST=<PROD_HOST> \
  PROD_PORT=<PROD_PORT> \
  PROD_DB=<PROD_DB> \
  PROD_USER=<PROD_USER> \
  PROD_PASSWORD=<PROD_PASSWORD>
```

Eso hace:
1. `prod-dump` (genera dump custom en `sql/manual/`)
2. `db-recreate` (drop/create DB local)
3. `restore-local` (restaura dump en local)

## 4) Flujo por pasos (si queres controlar cada etapa)

```bash
make prod-dump \
  PROD_HOST=<PROD_HOST> \
  PROD_PORT=<PROD_PORT> \
  PROD_DB=<PROD_DB> \
  PROD_USER=<PROD_USER> \
  PROD_PASSWORD=<PROD_PASSWORD> \
  DUMP_FILE=sql/manual/prod_unbox.dump

make db-recreate

make restore-local DUMP_FILE=sql/manual/prod_unbox.dump
```

## 5) Probar SQL de regularizacion

Archivo:
`sql/manual/2026-02-26_regularize_sales_verified.sql`

Recomendacion:
1. Ejecutar primero bloques `DRY-RUN / PRE-CHECK`.
2. Ejecutar `BEGIN ... COMMIT`.
3. Ejecutar `POST-CHECK`.
