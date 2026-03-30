import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

type EmailPreview = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type VerificationMailInput = {
  to: string;
  name: string;
  verificationUrl: string;
};

type PasswordResetMailInput = {
  to: string;
  name: string;
  code: string;
};

const hasSmtpConfig = () =>
  Boolean(env.emailFrom && env.smtpHost && env.smtpPort);

const createTransport = () =>
  nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    ...(env.smtpUser || env.smtpPass
      ? {
          auth: {
            user: env.smtpUser,
            pass: env.smtpPass,
          },
        }
      : {}),
  });

const sendEmail = async (input: SendEmailInput) => {
  if (!hasSmtpConfig()) {
    const preview = {
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    };

    logger.warn('SMTP 환경 변수가 없어 메일 미리보기만 생성했습니다.', {
      to: input.to,
      subject: input.subject,
    });

    return {
      delivered: false,
      preview,
    };
  }

  const transport = createTransport();
  const info = await transport.sendMail({
    from: env.emailFrom,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });

  return {
    delivered: true,
    messageId: info.messageId,
  };
};

export const authMailService = {
  async sendVerificationEmail(input: VerificationMailInput) {
    const subject = '[Twilight] 이메일 인증을 완료해 주세요.';
    const text = [
      `${input.name}님, Twilight 이메일 인증을 진행해 주세요.`,
      `인증 링크: ${input.verificationUrl}`,
      '링크가 열리지 않으면 고객센터에 문의해 주세요.',
    ].join('\n');
    const html = [
      `<p>${input.name}님, Twilight 이메일 인증을 진행해 주세요.</p>`,
      `<p><a href="${input.verificationUrl}">이메일 인증 완료하기</a></p>`,
      '<p>링크가 열리지 않으면 고객센터에 문의해 주세요.</p>',
    ].join('');

    return sendEmail({
      to: input.to,
      subject,
      text,
      html,
    });
  },

  async sendPasswordResetEmail(input: PasswordResetMailInput) {
    const subject = '[Twilight] 비밀번호 재설정 코드입니다.';
    const text = [
      `${input.name}님, 비밀번호 재설정 코드는 ${input.code} 입니다.`,
      '코드는 10분 뒤 만료됩니다.',
    ].join('\n');
    const html = [
      `<p>${input.name}님, 비밀번호 재설정 코드입니다.</p>`,
      `<p><strong>${input.code}</strong></p>`,
      '<p>코드는 10분 뒤 만료됩니다.</p>',
    ].join('');

    return sendEmail({
      to: input.to,
      subject,
      text,
      html,
    });
  },
};

export type { EmailPreview };
