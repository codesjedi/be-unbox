export function normalizeWhatsAppPhone(phoneNumber: string): string {
  const digitsOnly = (phoneNumber || '').replace(/\D/g, '');
  return digitsOnly ? `+${digitsOnly}` : '';
}

export function buildWhatsAppPhone(
  countryCode: string,
  phone: string,
): string {
  const cleanCountryCode = (countryCode || '').replace(/\D/g, '');
  const cleanPhone = (phone || '').replace(/\D/g, '');

  if (!cleanPhone && !cleanCountryCode) {
    return '';
  }

  const fullNumber =
    cleanCountryCode && cleanPhone.startsWith(cleanCountryCode)
      ? cleanPhone
      : `${cleanCountryCode}${cleanPhone}`;

  return normalizeWhatsAppPhone(fullNumber);
}
