import { env } from '../../config/env.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../middleware/error-handler.js';
import { paymentRepository } from './payment.repository.js';
import type {
  AdminCreditMoneyInput,
  CancelMoneyChargeInput,
  CompleteMoneyChargeInput,
  PrepareMoneyChargeInput,
} from './payment.validator.js';
import { Role } from '@prisma/client';

type RequestUser = {
  id: number;
  role: Role;
};

type PortOnePaymentResponse = {
  status?: string;
  amount?: {
    total?: number;
  };
  receiptUrl?: string | null;
};

type PortOneCancelResponse = {
  cancellation?: {
    status?: string;
  } | null;
};

const generatePaymentId = (userId: number) => `money_${userId}_${Date.now()}`;

const ensurePortOneConfigured = () => {
  if (!env.portoneStoreId || !env.portoneChannelKey || !env.portoneApiSecret) {
    throw new ValidationError('PortOne 결제 설정이 완료되지 않았습니다.');
  }
};

const fetchPortOnePayment = async (paymentId: string) => {
  ensurePortOneConfigured();

  const response = await fetch(`https://api.portone.io/payments/${paymentId}`, {
    headers: {
      Authorization: `PortOne ${env.portoneApiSecret!}`,
    },
  });

  if (!response.ok) {
    throw new ValidationError('PortOne 결제 정보 검증에 실패했습니다.');
  }

  return (await response.json()) as PortOnePaymentResponse;
};

const cancelPortOnePayment = async (paymentId: string, reason: string) => {
  ensurePortOneConfigured();

  const response = await fetch(`https://api.portone.io/payments/${paymentId}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `PortOne ${env.portoneApiSecret!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reason }),
  });

  if (!response.ok) {
    throw new ValidationError('PortOne 결제 취소 요청에 실패했습니다.');
  }

  return (await response.json()) as PortOneCancelResponse;
};

export const paymentService = {
  async prepareMoneyCharge(user: RequestUser, input: PrepareMoneyChargeInput) {
    ensurePortOneConfigured();

    const profile = await paymentRepository.findUserById(user.id);
    if (!profile) {
      throw new NotFoundError('사용자를 찾을 수 없습니다.');
    }

    const paymentId = generatePaymentId(user.id);
    const charge = await paymentRepository.createMoneyCharge(
      user.id,
      paymentId,
      input.amount
    );

    return {
      message: '머니 충전 결제를 준비했습니다.',
      charge: {
        paymentId: charge.paymentId,
        amount: charge.amount,
        orderName: charge.orderName,
      },
      portone: {
        storeId: env.portoneStoreId,
        channelKey: env.portoneChannelKey,
        paymentId: charge.paymentId,
        orderName: charge.orderName,
        totalAmount: charge.amount,
        currency: 'CURRENCY_KRW',
        payMethod: input.payMethod,
        customer: {
          fullName: profile.name,
          email: profile.email,
        },
      },
    };
  },

  async completeMoneyCharge(user: RequestUser, input: CompleteMoneyChargeInput) {
    const charge = await paymentRepository.findMoneyCharge(input.paymentId, user.id);

    if (!charge) {
      throw new NotFoundError('결제 준비 정보를 찾을 수 없습니다.');
    }

    if (charge.status === 'PAID') {
      return {
        message: '이미 충전이 완료된 결제입니다.',
        charge,
      };
    }

    const payment = await fetchPortOnePayment(input.paymentId);
    if (payment.status !== 'PAID') {
      throw new ValidationError('아직 결제가 완료되지 않았습니다.');
    }

    if ((payment.amount?.total ?? 0) !== charge.amount) {
      throw new ValidationError('결제 금액 검증에 실패했습니다.');
    }

    const completed = await paymentRepository.completeMoneyCharge(
      input.paymentId,
      payment,
      payment.receiptUrl ?? null
    );

    return {
      message: '머니 충전이 완료되었습니다.',
      charge: completed,
    };
  },

  async listMoneyCharges(user: RequestUser) {
    const [charges, expiringFreeMoneyGrants] = await Promise.all([
      paymentRepository.listMoneyCharges(user.id),
      paymentRepository.listExpiringFreeMoneyGrants(user.id),
    ]);

    return {
      message: '충전 내역 조회에 성공했습니다.',
      charges,
      expiringFreeMoneyGrants,
    };
  },

  async adminCreditMoney(user: RequestUser, input: AdminCreditMoneyInput) {
    if (env.nodeEnv === 'production') {
      throw new ForbiddenError('테스트 충전은 로컬 개발 환경에서만 사용할 수 있습니다.');
    }

    if (user.role !== Role.ADMIN && user.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenError('관리자만 테스트 충전을 할 수 있습니다.');
    }

    const profile = await paymentRepository.findUserById(user.id);
    if (!profile) {
      throw new NotFoundError('사용자를 찾을 수 없습니다.');
    }

    const paymentId = `admin_test_${user.id}_${Date.now()}`;
    const charge = await paymentRepository.createCompletedMoneyCharge(
      user.id,
      paymentId,
      input.amount,
      {
        source: 'ADMIN_LOCAL_TEST',
        grantedByUserId: user.id,
      }
    );

    return {
      message: '관리자 로컬 테스트 충전이 완료되었습니다.',
      charge,
    };
  },

  async cancelMoneyCharge(user: RequestUser, input: CancelMoneyChargeInput) {
    const charge = await paymentRepository.findMoneyCharge(input.paymentId, user.id);

    if (!charge) {
      throw new NotFoundError('충전 내역을 찾을 수 없습니다.');
    }

    if (charge.status !== 'PAID') {
      throw new ValidationError('결제 완료 상태의 충전만 취소할 수 있습니다.');
    }

    const profile = await paymentRepository.findUserById(user.id);
    if (!profile) {
      throw new NotFoundError('사용자를 찾을 수 없습니다.');
    }

    if (profile.chargedMoney < charge.amount) {
      throw new ValidationError(
        '이미 사용된 충전 머니가 있어 전액 환불할 수 없습니다.'
      );
    }

    const canceled = await cancelPortOnePayment(input.paymentId, input.reason);
    const updated = await paymentRepository.cancelMoneyCharge(
      input.paymentId,
      canceled
    );

    return {
      message: '충전 결제가 취소되었습니다.',
      charge: updated,
    };
  },
};
