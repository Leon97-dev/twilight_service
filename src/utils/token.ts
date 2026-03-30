export const parseJwtExpiryToDate = (token: string) => {
  const [, payloadPart] = token.split('.');
  if (!payloadPart) {
    throw new Error('토큰 payload를 읽을 수 없습니다.');
  }

  const decoded = JSON.parse(
    Buffer.from(payloadPart, 'base64url').toString('utf8')
  ) as { exp?: number };

  if (!decoded.exp) {
    throw new Error('토큰 만료시간을 읽지 못했습니다.');
  }

  return new Date(decoded.exp * 1000);
};
