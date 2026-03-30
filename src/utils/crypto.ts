import crypto from 'crypto';

export const sha256 = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');

export const makeResetCode = () =>
  String(crypto.randomInt(0, 1000000)).padStart(6, '0');
