import { of } from 'rxjs';
import { WhatsappService } from './whatsapp.service';

describe('WhatsappService templates', () => {
  it('sends the regular in-deposit template with differentiated totals by payment method', async () => {
    const http = {
      post: jest.fn().mockReturnValue(
        of({
          data: {
            messages: [{ id: 'wamid-1' }],
          },
        }),
      ),
    };
    const whatsappRepository = {
      createMessage: jest.fn().mockResolvedValue({ id: 'message-1' }),
      updateMessage: jest.fn().mockResolvedValue({}),
    };
    const env = {
      whatsapp: {
        url: 'https://graph.example.com/v1',
        numberId: 'number-id',
        accessToken: 'token',
      },
    };
    const service = Reflect.construct(WhatsappService, [
      http,
      whatsappRepository,
      env,
    ]);
    const recipient = {
      id: 'user-1',
      fullName: 'Ana Regular',
    };
    const sender = {
      id: 'admin-1',
    };

    await service.sendInDepositTemplateWithFallback(
      recipient,
      '+595981111111',
      3,
      {
        totalNormalGs: 165000,
        totalDiscountGs: 145000,
      },
      sender,
    );

    expect(http.post).toHaveBeenCalledWith(
      'https://graph.example.com/v1/number-id/messages',
      expect.objectContaining({
        template: {
          name: 'pkgs_arrived',
          language: { code: 'es' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: 'Ana Regular' },
                { type: 'text', text: '3' },
                { type: 'text', text: '165.000' },
                { type: 'text', text: '145.000' },
              ],
            },
          ],
        },
      }),
      expect.any(Object),
    );
  });

  it('sends the dedicated auto-delivery template with consolidated schedule and differentiated totals by payment method', async () => {
    const http = {
      post: jest.fn().mockReturnValue(
        of({
          data: {
            messages: [{ id: 'wamid-1' }],
          },
        }),
      ),
    };
    const whatsappRepository = {
      createMessage: jest.fn().mockResolvedValue({ id: 'message-1' }),
      updateMessage: jest.fn().mockResolvedValue({}),
    };
    const env = {
      whatsapp: {
        url: 'https://graph.example.com/v1',
        numberId: 'number-id',
        accessToken: 'token',
      },
    };
    const service = Reflect.construct(WhatsappService, [
      http,
      whatsappRepository,
      env,
    ]);
    const recipient = {
      id: 'user-1',
      fullName: 'Ana Auto',
    };
    const sender = {
      id: 'admin-1',
    };

    await Reflect.get(service, 'sendAutoDeliveryCreatedTemplate').call(
      service,
      recipient,
      '+595981111111',
      {
        packagesCount: 2,
        address: 'Av. Siempre Viva 123',
        scheduleDate: '20/03/2026',
        scheduleTimeRange: '13:00 a 17:00',
        totalNormalGs: 203000,
        totalDiscountGs: 196000,
      },
      sender,
    );

    expect(whatsappRepository.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        templateName: 'pkgs_arrived_auto_delivery',
        recipientNumber: '+595981111111',
      }),
      sender,
    );

    expect(http.post).toHaveBeenCalledWith(
      'https://graph.example.com/v1/number-id/messages',
      expect.objectContaining({
        template: {
          name: 'pkgs_arrived_auto_delivery',
          language: { code: 'es_AR' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: 'Ana Auto' },
                { type: 'text', text: '2' },
                { type: 'text', text: 'Av. Siempre Viva 123' },
                { type: 'text', text: '20/03/2026' },
                { type: 'text', text: '13:00 a 17:00' },
                { type: 'text', text: '203.000' },
                { type: 'text', text: '196.000' },
              ],
            },
          ],
        },
      }),
      expect.any(Object),
    );
  });
});
