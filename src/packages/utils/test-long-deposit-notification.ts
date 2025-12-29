import { notifyLongDepositPackages } from './long-deposit-notification.cron';

async function test() {
  console.log('=== Iniciando prueba de notificaciones de paquetes en depósito ===\n');
  
  try {
    await notifyLongDepositPackages();
    console.log('\n=== Prueba completada ===');
  } catch (error) {
    console.error('\n=== Error en la prueba ===', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

test();

