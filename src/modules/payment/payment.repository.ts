import prisma from '../../config/prisma.js';

export const paymentRepository = {
  findUserById(userId: number) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        chargedMoney: true,
      },
    });
  },

  createMoneyCharge(userId: number, paymentId: string, amount: number) {
    return prisma.moneyCharge.create({
      data: {
        userId,
        paymentId,
        amount,
        orderName: `${amount.toLocaleString('ko-KR')} 머니 충전`,
      },
    });
  },

  createCompletedMoneyCharge(
    userId: number,
    paymentId: string,
    amount: number,
    rawResponse: unknown
  ) {
    return prisma.$transaction(async (tx) => {
      const charge = await tx.moneyCharge.create({
        data: {
          userId,
          paymentId,
          amount,
          orderName: `[로컬 테스트] ${amount.toLocaleString('ko-KR')} 머니 충전`,
          status: 'PAID',
          paidAt: new Date(),
          rawResponse: rawResponse as never,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          chargedMoney: { increment: amount },
        },
      });

      return charge;
    });
  },

  findMoneyCharge(paymentId: string, userId: number) {
    return prisma.moneyCharge.findFirst({
      where: {
        paymentId,
        userId,
      },
    });
  },

  listMoneyCharges(userId: number) {
    return prisma.moneyCharge.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  },

  listExpiringFreeMoneyGrants(userId: number) {
    return prisma.freeMoneyGrant.findMany({
      where: {
        userId,
        remainingAmount: { gt: 0 },
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        sourceType: true,
        amount: true,
        remainingAmount: true,
        expiresAt: true,
        description: true,
        createdAt: true,
      },
      orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
    });
  },

  async completeMoneyCharge(
    paymentId: string,
    rawResponse: unknown,
    receiptUrl: string | null
  ) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.moneyCharge.findUniqueOrThrow({
        where: { paymentId },
        select: {
          id: true,
          userId: true,
          amount: true,
          status: true,
        },
      });

      if (current.status !== 'PAID') {
        await tx.moneyCharge.update({
          where: { paymentId },
          data: {
            status: 'PAID',
            paidAt: new Date(),
            receiptUrl,
            rawResponse: rawResponse as never,
          },
        });

        await tx.user.update({
          where: { id: current.userId },
          data: {
            chargedMoney: { increment: current.amount },
          },
        });
      }

      return tx.moneyCharge.findUniqueOrThrow({
        where: { paymentId },
      });
    });
  },

  async cancelMoneyCharge(paymentId: string, rawResponse: unknown) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.moneyCharge.findUniqueOrThrow({
        where: { paymentId },
        select: {
          id: true,
          userId: true,
          amount: true,
          status: true,
        },
      });

      if (current.status !== 'CANCELED') {
        await tx.moneyCharge.update({
          where: { paymentId },
          data: {
            status: 'CANCELED',
            canceledAt: new Date(),
            rawResponse: rawResponse as never,
          },
        });

        await tx.user.update({
          where: { id: current.userId },
          data: {
            chargedMoney: { decrement: current.amount },
          },
        });
      }

      return tx.moneyCharge.findUniqueOrThrow({
        where: { paymentId },
      });
    });
  },
};
