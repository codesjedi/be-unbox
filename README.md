<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Email Templates

The email templates are stored in `src/assets/templates/mail`. 

**Important:** The system reads templates from the database. After modifying any `.hbs` file, you **must** run the following command to sync the changes to the database:

```bash
$ npm run db:update
```

## Env vars para notificaciones WhatsApp de deposito

Estas variables son las relevantes para:
- notificacion inmediata al pasar paquetes a `IN_DEPOSIT`
- recordatorio diario de paquetes con mucho tiempo en deposito
- cron de calculo de costo adicional por deposito

### Variables obligatorias

```env
SYSTEM_USER_ID=
WHATSAPP_API_URL=
WHATSAPP_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
```

Notas:
- Si falta `SYSTEM_USER_ID`, se abortan los crons de costos adicionales y recordatorios.
- Si falta alguna de WhatsApp (`WHATSAPP_API_URL`, `WHATSAPP_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`), se aborta el envio de recordatorios por WhatsApp.

### Variables recomendadas/opcionales

```env
WHATSAPP_VERIFY_WEBHOOK_TOKEN=
```

Notas:
- `WHATSAPP_VERIFY_WEBHOOK_TOKEN` se usa para validar webhook de Meta.
- Los templates actuales de WhatsApp se mantienen fijos por codigo para este caso de uso.

### Procedimiento de carga

1. Copiar la plantilla:

```bash
cp .env.example .env
```

2. Completar en `.env`:
- `SYSTEM_USER_ID`: UUID de usuario activo que representara al sistema.
- Credenciales de WhatsApp Cloud API (`WHATSAPP_API_URL`, `WHATSAPP_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`).

3. Verificar que el `SYSTEM_USER_ID` exista y este activo en DB (ejemplo SQL):

```sql
select id, active, full_name
from users
where id = 'TU_SYSTEM_USER_ID';
```

4. Reiniciar backend para tomar cambios de entorno:

```bash
npm run start:dev
```

5. Validar en logs:
- Si esta bien configurado, no deben aparecer errores de:
  - `SYSTEM_USER_ID no esta configurado`
  - `Configuracion de WhatsApp no encontrada`
- Para prueba de recordatorio largo deposito puedes ejecutar:

```bash
npx ts-node src/packages/utils/test-long-deposit-notification.ts
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
