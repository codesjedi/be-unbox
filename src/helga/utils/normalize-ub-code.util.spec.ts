import { normalizeUbCode } from './normalize-ub-code.util';

describe('normalizeUbCode', () => {
  it('should return clean UB code as-is', () => {
    expect(normalizeUbCode('UB42806')).toBe('UB42806');
  });

  it('should extract UB code from "NAME UBXXXXX" format', () => {
    expect(normalizeUbCode('SEBASTIAN VELAZQUEZ UB52389')).toBe('UB52389');
  });

  it('should extract UB code from smashed name format', () => {
    expect(normalizeUbCode('HUGOGONZALEZ UB38433')).toBe('UB38433');
  });

  it('should handle short digit codes', () => {
    expect(normalizeUbCode('DAHIANNA INSFRAN UB514')).toBe('UB514');
  });

  it('should handle UB with spaces before digits', () => {
    expect(normalizeUbCode('UB 16206')).toBe('UB16206');
  });

  it('should handle trailing dash', () => {
    expect(normalizeUbCode('UB72487 -')).toBe('UB72487');
  });

  it('should handle lowercase input', () => {
    expect(normalizeUbCode('ub42806')).toBe('UB42806');
  });

  it('should handle UB with dash separator', () => {
    expect(normalizeUbCode('UB-69328')).toBe('UB69328');
  });

  it('should return null for empty string', () => {
    expect(normalizeUbCode('')).toBeNull();
  });

  it('should return null for UB without digits', () => {
    expect(normalizeUbCode('LARISSA LOPEZ UB')).toBeNull();
  });

  it('should return null for missing B prefix', () => {
    expect(normalizeUbCode('U59622')).toBeNull();
  });

  it('should return null for text without UB pattern', () => {
    expect(normalizeUbCode('SIN CODIGO')).toBeNull();
  });

  it('should return null for falsy values at runtime', () => {
    // The function uses String(value || '') internally, making it safe for any falsy input
    const values = [null, undefined, 0, false, ''];
    for (const value of values) {
      expect(normalizeUbCode(value as never)).toBeNull();
    }
  });
});
