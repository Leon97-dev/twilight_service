# Auth API

## 개요

현재 인증 관련 백엔드 로직은 `auth` 모듈에서 담당한다.

- 이메일 회원가입
- 이메일/비밀번호 로그인
- 리프레시 토큰 재발급
- 로그아웃
- 비밀번호 재설정 요청/확인
- 로그인 상태 비밀번호 변경
- 소셜 로그인 직접 요청용 `POST /social-login`
- 실제 OAuth 시작/콜백 엔드포인트

## 현재 구현 상태

### 회원가입

- [x] 이메일 중복 검사
- [x] 이름 필수 입력
- [x] 생년월일 8자리 입력 검증
- [x] 성별 `NONE | MALE | FEMALE`
- [x] 추천코드 선택 입력
- [x] 비밀번호 8~32자, 영문/숫자/특수문자 조합 검증
- [x] 마케팅 수신 동의, 개인정보 수집 동의 저장
- [x] 회원가입 시 고유 추천코드 자동 생성
- [x] 일반 가입 / 소셜 가입 모두 마이페이지에서 추천인 코드 사후 등록 가능
- [x] 기본 닉네임 자동 생성
- [x] 가입 성공 시 로그인 페이지 이동용 응답 반환

### 로그인

- [x] 이메일/비밀번호 검증
- [x] 액세스 토큰 발급
- [x] 리프레시 토큰 발급 및 DB 저장
- [x] 자동 로그인 여부 저장
- [x] 방문 횟수는 KST 날짜 기준으로 1일 1회 증가
- [x] 인증 요청 시 DB 기준 계정 상태 / 이메일 인증 여부 / 세션 버전 재검증

### 소셜 로그인

- [x] `POST /api/auth/social-login` 내부 업서트 로직 존재
- [x] `GET /api/auth/oauth/:provider/start`
- [x] `GET /api/auth/oauth/:provider/callback`
- [x] 지원 provider: `google`, `naver`, `kakao`
- [x] OAuth 성공 시 기존 세션 발급 로직 재사용
- [x] 소셜 계정이 없으면 신규 생성, 있으면 기존 계정 로그인
- [x] OAuth state는 서명 + httpOnly 쿠키 바인딩으로 검증
- [x] OAuth 성공 후 access token을 query string으로 전달하지 않음
- [ ] 실제 운영 테스트는 각 provider client id / secret 등록 필요

### 이메일 인증

- [x] 이메일 인증 토큰 모델 존재
- [x] `GET /api/auth/verify-email` 구현
- [x] `POST /api/auth/verify-email/resend` 구현
- [x] 인증 완료 시 `isEmailVerified`, `emailVerifiedAt` 갱신
- [x] 회원가입 시 이메일 인증 토큰 생성 및 메일 발송
- [x] 미인증 계정 로그인 차단
- [x] 기존 미사용 인증 토큰 무효화 후 재발송
- [x] 이메일 인증 시 `PENDING_VERIFICATION` 계정만 `ACTIVE`로 전환하고, 정지/탈퇴 상태는 복구하지 않음
설명: `SMTP_*`, `EMAIL_FROM` 환경 변수가 없으면 실제 메일 대신 `emailPreview` 응답을 반환한다.
프론트는 회원가입 직후 `/signup/verify` 화면에서 인증 안내, 재발송, 개발용 미리보기 링크 열기를 제공한다.

### 비밀번호 재설정 / 변경

- [x] 비밀번호 재설정 요청
- [x] 6자리 코드 기반 비밀번호 재설정 확인
- [x] 로그인 사용자 비밀번호 변경
- [x] 비밀번호 변경 후 기존 인증 쿠키 제거

### 로그아웃 / 재발급

- [x] 로그아웃 시 refresh token revoke
- [x] 액세스/리프레시 쿠키 제거
- [x] 리프레시 토큰 재발급 API 구현

## 엔드포인트

### 공개 엔드포인트

- `POST /api/auth/signup`
- `GET /api/auth/verify-email`
- `POST /api/auth/verify-email/resend`
- `POST /api/auth/login`
- `GET /api/auth/oauth/:provider/start`
- `GET /api/auth/oauth/:provider/callback`
- `POST /api/auth/social-login`
- `POST /api/auth/refresh`
- `POST /api/auth/password-reset/request`
- `POST /api/auth/password-reset/confirm`
- `POST /api/auth/logout`

### 인증 필요 엔드포인트

- `POST /api/auth/change-password`

## OAuth 환경 변수

실제 OAuth 사용 시 아래 값이 필요하다.

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NAVER_CLIENT_ID`
- `NAVER_CLIENT_SECRET`
- `KAKAO_CLIENT_ID`
- `KAKAO_CLIENT_SECRET`

값이 없으면 기존 이메일 로그인/회원가입은 영향을 받지 않고, OAuth 기능만 실패한다.

## 세션 / 토큰

- 액세스 토큰과 리프레시 토큰은 쿠키로도 저장된다.
- 현재 프론트는 인증 쿠키 기반으로 세션을 유지하고, 사용자 정보만 로컬 스토리지에 캐시한다.
- 인증 미들웨어는 `Authorization: Bearer` 또는 인증 쿠키 둘 다 허용한다.
- refresh API는 refresh 토큰만 허용한다.
- 모든 인증 요청은 JWT 검증 뒤 DB에서 현재 `status`, `role`, `isEmailVerified`, `sessionVersion`을 다시 확인한다.
- 비밀번호 변경/재설정 시 `sessionVersion`이 증가하므로 기존 access/refresh 토큰은 즉시 무효화된다.
- OAuth 로그인 완료는 백엔드 쿠키 세팅 후 프론트가 `GET /api/users/me`로 세션을 확인하는 방식이다.

## 인증 요청 제한

- 로그인 / 소셜 로그인: 15분 5회, 성공 요청 제외
- 회원가입: 15분 10회
- 이메일 재발송 / 비밀번호 재설정: 15분 5회
- refresh: 5분 30회

## 사용자 생성 시 기본값

- `status = PENDING_VERIFICATION`
- `role = USER`
- `isEmailVerified = false`
- `emailVerifiedAt = null`
- `referralCode = 고유 랜덤 5자리 (대문자 영문 + 숫자)`
- `nickName = 독자NNNNNN`

## 추천코드 정책

- 모든 가입자는 가입 즉시 `내 고유 추천코드`를 가진다.
- 일반 회원가입은 가입 시 추천코드를 선택 입력할 수 있다.
- 일반 가입 / 소셜 가입 모두 마이페이지에서 추천코드를 나중에 등록할 수 있다.
- 추천인 등록은 계정당 1회만 가능하다.
- 본인 추천코드는 등록할 수 없다.
- 추천 보상은 추천받은 사용자가 가입 당일 본인 인증을 완료한 경우에만 지급된다.
- 추천코드 소유자는 최대 10명까지 추천 보상을 받을 수 있다.
- 추천 보상은 `무료 머니 3,000`이며 지급일 기준 30일 뒤 만료된다.

## 현재 한계 / TODO

- SMTP 실환경 계정 연결 필요
- Google OAuth 운영 redirect URI / client 설정 검증 필요
- Naver / Kakao OAuth는 실제 운영 콘솔 설정과 프로필 동의항목 검증 필요
- 본인 인증 / 성인 인증은 현재 `user` 모듈 상태 저장만 구현되어 있고, 외부 인증사 연동은 아직 미완료
