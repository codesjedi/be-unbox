// Respuesta OK al enviar el mensaje
const response = {
  messaging_product: 'whatsapp',
  contacts: [{ input: '595994633973', wa_id: '595994633973' }],
  messages: [
    {
      id: 'wamid.HBgMNTk1OTk0NjMzOTczFQIAERgSOURGMTkzOTEwRTBBQ0ZGMUZFAA==',
      message_status: 'accepted',
    },
  ],
};

// Error response (error.response.data)

const errorResponse = {
  error: {
    message: '(#132001) Template name does not exist in the translation',
    type: 'OAuthException',
    code: 132001,
    error_data: {
      messaging_product: 'whatsapp',
      details: 'template name (pkgs_asuncion) does not exist in es',
    },
    fbtrace_id: 'AKOZaU2_kN_PG9bcFxOf06t',
  },
};

// Webhook estado del mensaje - Whatsapp

const failed = {
  id: 'wamid.HBgMNTk1OTk0NjMzOTczFQIAERgSMEQ1NzlEOEExODJDRkIyQ0VBAA==',
  status: 'failed',
  timestamp: '1754481573',
  recipient_id: '595994633973',
  errors: [
    {
      code: 130472,
      title: "User's number is part of an experiment",
      message: "User's number is part of an experiment",
      error_data: {
        details:
          "Failed to send message because this user's phone number is part of an experiment",
      },
      href: 'https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes/',
    },
  ],
};

const failedExample2 = {
  id: 'wamid.HBgMNTk1OTgxMDQ5NzE5FQIAERgSQkY4QTlGRTBFMURCMkEyRkJGAA==',
  status: 'failed',
  timestamp: '1754653718',
  recipient_id: '595981049719',
  errors: [
    {
      code: 131026,
      title: 'Message undeliverable',
      message: 'Message undeliverable',
      error_data: { details: 'Message Undeliverable.' },
    },
  ],
};

const sent = {
  id: 'wamid.HBgMNTk1OTczNzU5NjE3FQIAERgSN0YyRjZBNkJFMDUwOTkzRTU5AA==',
  status: 'sent',
  timestamp: '1754653717',
  recipient_id: '595973759617',
  conversation: {
    id: 'e02077fcd5cc636f8c5db581ffd80f1b',
    expiration_timestamp: '1754653717',
    origin: { type: 'marketing' },
  },
  pricing: {
    billable: true,
    pricing_model: 'PMP',
    category: 'marketing',
    type: 'regular',
  },
};

const delivered = {
  id: 'wamid.HBgMNTk1OTgxMTYzMzk5FQIAERgSQzg5OUJGRUJBMDRFNEQ5QjVCAA==',
  status: 'delivered',
  timestamp: '1754653718',
  recipient_id: '595981163399',
  conversation: {
    id: '7b74c5065924e815869e7d781700ad76',
    origin: { type: 'marketing' },
  },
  pricing: {
    billable: true,
    pricing_model: 'PMP',
    category: 'marketing',
    type: 'regular',
  },
};

const read = {
  id: 'wamid.HBgMNTk1OTcyNDMyNTkxFQIAERgSQUU5OTAwRDIwN0I4MDNBMjlEAA==',
  status: 'read',
  timestamp: '1755880077',
  recipient_id: '595972432591',
};
