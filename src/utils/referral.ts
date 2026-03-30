import crypto from 'crypto';

const referralAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const randomReferralCode = () =>
  Array.from(
    { length: 5 },
    () => referralAlphabet[crypto.randomInt(0, referralAlphabet.length)]
  ).join('');
