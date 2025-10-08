import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

// El decorador @WebSocketGateway() configura el gateway.
// Puedes pasarle un puerto y otras opciones.
// Para tu caso, es crucial configurar CORS para permitir la conexión desde tu frontend de Next.js.
@WebSocketGateway({
  cors: {
    // origin: process.env.FRONT_URL,
    origin: '*',
    // namespace: '/api/v1',
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;
  private logger = new Logger('EventsGateway');

  /**
   * Maneja el evento de conexión de un cliente.
   * Se ejecuta cada vez que un nuevo cliente se conecta.
   */
  handleConnection(client: Socket, ...args: any[]) {
    this.logger.log(`Websocket client connected: ${client.id}`);
    this.server.emit('clientConnected', { clientId: client.id });
  }

  /**
   * Maneja el evento de desconexión de un cliente.
   */
  handleDisconnect(client: Socket) {
    this.logger.warn(`Websocket client disconnected: ${client.id}`);
    this.server.emit('clientDisconnected', { clientId: client.id });
  }

  /**
   * Send Message to client
   */
  emitEvent(eventName: string) {
    this.logger.log(`Sending event ${eventName}`);
    this.server.emit(eventName, { message: 'New socket event' });
  }

  /**
   * Escucha el evento 'messageToServer'.
   * @SubscribeMessage es el decorador para recibir eventos de los clientes.
   * Es el equivalente a @Get() o @Post() en los controladores REST.
   */
  @SubscribeMessage('messageToServer')
  handleMessage(
    @MessageBody() data: { message: string },
    @ConnectedSocket() client: Socket,
  ): void {
    this.logger.log(`Message received from ${client.id}:`, data.message);

    this.server.emit('messageToClient', {
      sender: client.id,
      message: data.message,
    });
  }
}
