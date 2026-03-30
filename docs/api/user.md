# User API

## 개요

현재 사용자 관련 백엔드 로직은 `user` 모듈에서 담당한다.

- 내 프로필 조회
- 프로필 수정
- 프로필 이미지 업로드
- 본인 인증 상태 저장
- 성인 인증 상태 저장
- SNS 연동 상태 저장 / 해제

## 엔드포인트

- `GET /api/users/me`
- `PATCH /api/users/me`
- `DELETE /api/users/me`
- `POST /api/users/me/avatar`
- `POST /api/users/me/identity-verification`
- `POST /api/users/me/adult-verification`
- `POST /api/users/me/referral-code`
- `POST /api/users/me/social-accounts/:provider`
- `DELETE /api/users/me/social-accounts/:provider`

모든 엔드포인트는 인증 필요.

## `GET /api/users/me`

현재 응답에는 아래 정보가 포함된다.

- 기본 계정 정보
- 닉네임
- 프로필 이미지 URL
- 자기소개
- 생년월일, 성별
- 마케팅 / 개인정보 동의 상태
- 이메일 인증 상태
- 추천코드
- 추천인 연결 여부
- 추천 보상 지급 여부
- 추천 보상 수령 인원과 남은 보상 가능 인원
- 충전 머니 / 무료 머니 / 총 보유 머니
- 관심 작품 새 화 알림 설정 여부
- 방문 횟수 / 읽은 작품 수 / 좋아요 수
- 선호 장르
- 배지 계산 결과
- SNS 연동 목록
- 본인 인증 상태
- 성인 인증 상태

머니 정책:
- `chargedMoney`: 실제 결제로 충전한 머니
- `freeMoney`: 이벤트, 보상, 선물 등으로 지급된 무료 머니
- `money.total`: 현재 보유 머니 총합 (`chargedMoney + freeMoney`)
- 추후 유료 회차 결제 로직에서는 무료 머니를 먼저 차감한 뒤, 부족한 금액만 충전 머니에서 차감

## `PATCH /api/users/me`

현재 수정 가능한 필드:

- `nickName`
- `bio`
- `favoriteGenres`
- `marketingConsent`
- `novelUpdateNotificationEnabled`

수정 후에는 최신 사용자 정보 전체를 다시 반환한다.

## `DELETE /api/users/me`

입력:

- `confirmationText`: 정확히 `탈퇴`

현재 동작:

- 사용자 상태를 `WITHDRAWN`으로 변경
- 이메일, 닉네임, 추천코드 등 개인정보를 비식별화
- 보유 머니를 0으로 정리
- SNS 연동 제거
- refresh token 전부 revoke
- 인증 쿠키 제거

설명:

- 현재 단계에서는 hard delete 대신 soft delete + anonymize 정책을 사용한다.
- 작성한 작품, 댓글, 좋아요 기록은 즉시 물리 삭제하지 않고 `탈퇴한 회원` 정보로 남을 수 있다.
- 관리자 계정은 이 엔드포인트로 탈퇴할 수 없다.

## `POST /api/users/me/avatar`

- multipart 업로드
- 필드명: `avatar`
- 업로드된 이미지는 로컬 스토리지에 저장
- 저장 후 `UploadAsset` 생성
- `User.profileImageUrl`, `User.profileImageAssetId` 갱신

## 본인 인증 / 성인 인증 상태

### `POST /api/users/me/identity-verification`

- 현재는 사용자 레코드의 `identityVerifiedAt`를 현재 시각으로 갱신
- 응답에는 `isIdentityVerified = true`가 포함된다
- 추천인 코드가 이미 등록되어 있고 가입 당일 본인 인증이면, 추천인에게 `무료 머니 3,000`을 지급한다.

### `POST /api/users/me/adult-verification`

- 현재는 사용자 레코드의 `adultVerifiedAt`를 현재 시각으로 갱신
- 응답에는 `isAdultVerified = true`가 포함된다

설명:
실제 외부 본인인증사와의 연동은 아직 미완료이며, 현재 단계에서는 서비스 내부 상태 저장까지 구현된 상태다.

## 추천인 코드 등록

### `POST /api/users/me/referral-code`

입력:

- `referralCode`

정책:

- 가입 시 입력하지 못한 추천인 코드를 마이페이지에서 사후 등록할 수 있다.
- 일반 가입 / 소셜 가입 공통 정책이다.
- 계정당 1회만 등록 가능하다.
- 본인 추천코드는 등록할 수 없다.
- 이미 등록된 사용자는 변경할 수 없다.
- 등록 시점에 이미 본인 인증이 완료되어 있고 가입 당일이면, 추천 보상이 즉시 지급될 수 있다.
- 추천 보상은 코드 소유자 기준 최대 10명까지만 지급된다.

## SNS 연동

### `POST /api/users/me/social-accounts/:provider`

- provider: `GOOGLE | NAVER | KAKAO`
- 현재는 사용자 계정에 해당 provider 소셜 계정을 연결
- 수동 연결 엔드포인트와 OAuth 콜백 연결 둘 다 지원할 수 있도록 repository 메서드가 분리되어 있음

### `DELETE /api/users/me/social-accounts/:provider`

- 사용자 계정에 연결된 해당 provider 소셜 계정 제거

## 프로필 화면에서 사용하는 계산값

- 배지:
  `readCount`, `visitCount` 기준 계산
- 방문 횟수:
  인증 모듈 로그인 성공 시 KST 날짜 기준 하루 1회 증가
- 좋아요한 작품 수:
  `novelLikes` count 사용

## 현재 한계 / TODO

- 프로필 수정 항목 확대 필요
- SNS 연동 시 provider별 access token / refresh token 활용 로직은 아직 최소 수준
- 본인 인증 / 성인 인증 실제 외부 플로우 연결 필요
- 머니 충전 자체는 `payment` 모듈에서 처리하며, 사용자 조회 응답에는 충전 결과만 반영됨
- 작성 데이터 정리 정책(작품/댓글/좋아요)의 운영 기준 세분화는 아직 미완료
