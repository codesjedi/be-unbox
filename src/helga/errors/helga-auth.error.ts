export class HelgaAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HelgaAuthError';
  }
}
