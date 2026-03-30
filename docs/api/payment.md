# Payment API

## 개요

현재 결제/충전 관련 백엔드 로직은 `payment` 모듈에서 담당한다.

- 충전 머니 결제 준비
- PortOne 결제 완료 검증
- 충전 머니 적립

현재 구현 범위:

- `PortOne` 브라우저 SDK를 사용한 결제 시작
- 서버에서 PortOne 결제 단건 조회로 실제 결제 검증
- 검증 성공 시 `User.chargedMoney` 적립

## 엔드포인트

- `POST /api/payments/money/prepare`
- `POST /api/payments/money/complete`
- `POST /api/payments/money/admin-credit`
- `GET /api/payments/money/charges`
- `POST /api/payments/money/cancel`

모든 엔드포인트는 인증 필요.

## `POST /api/payments/money/prepare`

입력:

- `amount`
- `payMethod` (`CARD | MOBILE`)

정책:

- 최소 충전 금액 검증
- 현재 지원 결제수단은 `신용카드(CARD)`, `휴대폰(MOBILE)` 두 가지
- `MoneyCharge`를 `PENDING` 상태로 생성
- 프론트에서 바로 PortOne SDK 호출에 사용할 설정값 반환

응답:

- `charge.paymentId`
- `charge.amount`
- `charge.orderName`
- `portone.storeId`
- `portone.channelKey`
- `portone.paymentId`
- `portone.orderName`
- `portone.totalAmount`
- `portone.currency`
- `portone.payMethod`
- `portone.customer`

## `POST /api/payments/money/complete`

입력:

- `paymentId`

정책:

- 현재 사용자 기준 `MoneyCharge` 조회
- 이미 `PAID` 상태면 중복 적립 없이 그대로 반환
- PortOne 서버 API로 결제 상태 검증
- `status = PAID` 검증
- 실제 결제 금액과 준비 금액 일치 검증
- 성공 시 `MoneyCharge.status = PAID`
- 성공 시 `User.chargedMoney` 증가

응답:

- 완료된 `charge`
- 완료 메시지

## `POST /api/payments/money/admin-credit`

입력:

- `amount`

정책:

- `ADMIN | SUPER_ADMIN`만 호출 가능
- `production` 환경에서는 호출 불가
- 로컬 개발 환경에서 실제 결제 없이 테스트용 충전 머니를 즉시 적립
- 충전 내역에는 `[로컬 테스트]` 주문명으로 기록

설명:

- PortOne 실결제 키가 없거나 로컬에서 UI 흐름만 검증할 때 사용하는 관리자 전용 테스트 엔드포인트다.
- 실제 서비스 운영 환경에서는 비활성화된다.

## `GET /api/payments/money/charges`

- 현재 로그인 사용자의 충전 내역 조회
- 최신 생성일 기준 내림차순 반환
- 만료 예정인 무료머니 원장도 함께 반환

핵심 필드:

- `paymentId`
- `orderName`
- `amount`
- `status`
- `paidAt`
- `canceledAt`
- `receiptUrl`
- `createdAt`

추가 필드:

- `expiringFreeMoneyGrants`
  - `remainingAmount`
  - `expiresAt`
  - `description`
  - 가까운 만료일 순으로 반환

## `POST /api/payments/money/cancel`

입력:

- `paymentId`
- `reason`

정책:

- 현재 로그인 사용자의 충전 건만 취소 가능
- `PAID` 상태만 취소 가능
- 현재 `chargedMoney`가 결제 금액 이상일 때만 전액 환불 허용
- PortOne 취소 API 성공 후 `MoneyCharge.status = CANCELED`
- 취소 성공 시 `User.chargedMoney` 차감

설명:

현재 구조에서는 이미 사용한 충전 머니가 섞여 있으면 부분 환불 정합성이 복잡해지므로, 전액 환불 가능 조건을 보수적으로 제한한다.

## 사용 테이블

- `MoneyCharge`
- `FreeMoneyGrant`

핵심 필드:

- `paymentId`
- `provider`
- `amount`
- `status`
- `paidAt`
- `receiptUrl`
- `rawResponse`

## 환경 변수

PortOne 연동 시 아래 값이 필요하다.

- `PORTONE_STORE_ID`
- `PORTONE_CHANNEL_KEY`
- `PORTONE_API_SECRET`

값이 없으면 일반 서비스 기능은 영향을 받지 않고, 실결제 충전 기능만 실패한다.
이 경우 로컬 개발 환경에서는 관리자 테스트 충전만 사용할 수 있다.

## 머니 정책

- 충전 완료 금액은 `chargedMoney`로 적립
- 이벤트/보상/선물은 `freeMoney`와 `FreeMoneyGrant` 원장으로 관리
- 추천 보상 무료 머니는 지급일 기준 30일 뒤 만료된다.
- 유료 회차 결제 시 만료되지 않은 무료 머니를 먼저 차감하고, 부족한 금액만 `chargedMoney`에서 차감

## 현재 한계 / TODO

- 추가 결제수단은 현재 `휴대폰`, `신용카드` 외에는 아직 제공하지 않음
- 결제 실패/취소 웹훅 기반 동기화는 아직 없음
- 부분 환불 / 부분 취소는 아직 미구현
