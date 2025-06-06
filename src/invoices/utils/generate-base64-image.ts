import * as QRCode from 'qrcode';

export async function generateBase64Image(content: string): Promise<string> {
  try {
    const qrBase64 = await QRCode.toDataURL(content, {
      errorCorrectionLevel: 'H',
      type: 'image/webp',
      width: 200,
      margin: 1,
    });
    return qrBase64;
  } catch (err) {
    console.error('Error generando QR:', err);
    throw err;
  }
}
