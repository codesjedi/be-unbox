import { registerAs } from '@nestjs/config';

const config = registerAs('config', () => {
  return {
    HTTP_PORT: process.env.HTTP_PORT,
    db: {
      DATABASE_URL: process.env.DATABASE_URL,
    },
    auth: {
      JWT_SECRET: process.env.JWT_SECRET,
      JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
      JWT_EXPIRES_IN_REFRESH: process.env.JWT_EXPIRES_IN_REFRESH,
    },
    helga: {
      appId: process.env.HELGA_APP_ID,
      secret: process.env.HELGA_SECRET,
      username: process.env.HELGA_USERNAME,
      clientId: process.env.HELGA_CLIENT_ID,
      password: process.env.HELGA_PASSWORD,
      host: process.env.HELGA_HOST,
    },
    whatsapp: {
      url: process.env.WHATSAPP_API_URL,
      numberId: process.env.WHATSAPP_NUMBER_ID,
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      webhookToken: process.env.WHATSAPP_VERIFY_WEBHOOK_TOKEN,
    },
    mail: {
      from: process.env.MAIL_FROM_EMAIL,
    },
  };
});

export { config };
