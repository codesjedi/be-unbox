import { registerAs } from '@nestjs/config';

const config = registerAs('config', () => {
  return {
    documenta: {
      user: process.env.DOCUMENTA_USER,
      password: process.env.DOCUMENTA_PASSWORD,
      trxRecaudador: process.env.DOCUMENTA_TRX_RECAUDADOR,
      apiUrl: process.env.API_URL,
    },
  };
});

export { config };
