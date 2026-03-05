import {
  buildWhatsAppPhone,
  normalizeWhatsAppPhone,
} from './phone-normalizer.util';

describe('phone-normalizer util', () => {
  it('normalizeWhatsAppPhone returns E.164 like +digits', () => {
    expect(normalizeWhatsAppPhone('595 981-123-456')).toBe('+595981123456');
  });

  it('buildWhatsAppPhone concatenates country code and local phone', () => {
    expect(buildWhatsAppPhone('595', '981123456')).toBe('+595981123456');
  });

  it('buildWhatsAppPhone avoids duplicating country code', () => {
    expect(buildWhatsAppPhone('595', '595981123456')).toBe('+595981123456');
  });

  it('buildWhatsAppPhone normalizes symbols and spaces', () => {
    expect(buildWhatsAppPhone('+595', '(0981) 123-456')).toBe(
      '+5950981123456',
    );
  });
});
