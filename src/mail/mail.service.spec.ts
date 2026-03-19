import { MailService } from './mail.service';

describe('MailService email traceability', () => {
  function createService() {
    const mailRepository = {
      create: jest.fn(),
    };
    const mailerService = {
      sendMail: jest.fn().mockResolvedValue({
        response: '250 Ok trace-message-id',
      }),
    };
    const prisma = {
      emailTemplate: {
        findUnique: jest.fn().mockResolvedValue({
          slug: 'package-in-deposit',
        }),
      },
    };
    const contextResolver = {
      resolve: jest.fn().mockResolvedValue({
        customer: 'Lizzie Feris',
      }),
    };
    const env = {
      mail: {
        from: 'no-reply@unbox.test',
      },
    };

    const service = Reflect.construct(MailService, [
      mailRepository,
      mailerService,
      prisma,
      contextResolver,
      env,
    ]);

    Object.defineProperty(service, 'compileTemplate', {
      value: jest.fn().mockResolvedValue({
        subject: 'Su paquete ha llegado a Asuncion!',
        html: '<p>hola</p>',
      }),
    });

    return {
      service,
      dependencies: {
        mailRepository,
        mailerService,
        prisma,
        contextResolver,
      },
    };
  }

  it('stores template and functional traceability fields in the email log', async () => {
    const { service, dependencies } = createService();
    const sender = {
      id: 'sender-1',
    };

    await Reflect.get(service, 'sendMail').call(
      service,
      'customer@example.com',
      'package-in-deposit',
      sender,
      {
        userId: 'user-1',
        packageId: 'pkg-1',
        flowType: 'PACKAGE_IN_DEPOSIT',
        triggerSource: 'PACKAGE_STATE_CHANGE',
      },
    );

    expect(dependencies.contextResolver.resolve).toHaveBeenCalledWith({
      otp: undefined,
      packageId: 'pkg-1',
      deliveryId: undefined,
      userId: 'user-1',
      deletedBy: undefined,
      deletedAt: undefined,
      additionalCostId: undefined,
    });
    expect(dependencies.mailRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        messageId: 'trace-message-id',
        recipient: 'customer@example.com',
        subject: 'Su paquete ha llegado a Asuncion!',
        templateSlug: 'package-in-deposit',
        flowType: 'PACKAGE_IN_DEPOSIT',
        triggerSource: 'PACKAGE_STATE_CHANGE',
        sentByUser: {
          connect: { id: 'sender-1' },
        },
        user: {
          connect: { id: 'user-1' },
        },
        package: {
          connect: { id: 'pkg-1' },
        },
      }),
    );
  });
});
