# Auth Finish Checklist

## 목적

이 문서는 `auth` 도메인을 `더이상 큰 수정 없이 고정 가능한 수준`으로 마무리하려면 무엇이 남아 있는지 정리한 체크리스트다.

현재 Twilight의 `auth`는 핵심 보안 정책과 세션 무효화까지 반영되었지만, 외부 연동과 운영 설정 검증은 아직 남아 있다.

즉 현재 상태는:

- 회원가입 / 로그인 / 로그아웃 / 토큰 재발급은 동작함
- OAuth 골격도 있음
- 추천코드 정책도 대부분 구현됨
- access token query 전달 제거, OAuth state 쿠키 바인딩, 세션 버전 무효화, 계정 상태 재검증까지 반영됨
- 하지만 실제 서비스 수준으로 보려면 외부 연동 검증과 운영 요소가 남아 있음

## 현재 구현 완료 범위

- 이메일 회원가입
- 이메일/비밀번호 로그인
- 로그아웃
- 리프레시 토큰 재발급
- 비밀번호 재설정 요청/확인
- 로그인 사용자 비밀번호 변경
- 구글/네이버/카카오 OAuth 시작/콜백 구조
- 소셜 로그인 내부 업서트
- 추천코드 5자리 생성/저장
- 추천인 코드 가입 시 입력 + 마이페이지 사후 등록
- 가입 당일 본인 인증 시 추천 보상 지급

## 고정 전에 반드시 끝내야 하는 항목

### 1. 이메일 인증 실제 발송

현재 백엔드는 아래까지 반영되어 있다.

- 일반 회원가입은 `PENDING_VERIFICATION` 상태로 생성
- 인증 메일 토큰 발급
- 인증 링크 클릭 처리
- 재발송 처리
- 기존 미사용 토큰 교체
- 이미 사용되었거나 만료된 토큰 차단

운영 기준으로 남은 일:

- SMTP 실환경 계정 연결
- 실제 메일 템플릿/브랜딩 확정
- 프론트 인증 완료 화면 연결 검증

### 2. OAuth 실환경 검증

구글/네이버/카카오 OAuth 엔드포인트와 프로필 파싱은 구현되어 있다.

하지만 실제 서비스 수준으로 보려면 아래가 검증돼야 한다.

- provider 콘솔 redirect URI 등록
- 실제 client id / secret 적용
- 신규 가입 성공
- 기존 계정 로그인 성공
- 로그인 중 취소/오류 처리
- SNS 연동 / 연동 해지
- provider별 이메일 미제공/이름 미제공 케이스 처리

### 3. 추천코드 / 추천 보상 회귀 검증

정책은 구현되어 있지만, freeze 하려면 케이스별 테스트가 필요하다.

- 일반 가입 시 추천코드 입력
- 일반 가입 후 마이페이지 등록
- 소셜 가입 후 마이페이지 등록
- 본인 코드 입력 차단
- 중복 등록 차단
- 가입 당일 본인 인증시에만 보상 지급
- 추천 보상 10명 제한
- 30일 만료 동작

### 4. 토큰 / 세션 정책 확정

현재는 쿠키와 localStorage가 같이 쓰인다.

운영 기준으로는 아래를 명확히 정해야 한다.

- access token 저장 위치
- refresh rotation 정책
- 다중 기기 세션 정책
- 로그아웃 시 토큰 제거 범위

현재 반영됨:

- refresh 시 기존 refresh token revoke 후 새 토큰 발급
- 비밀번호 변경 / 재설정 시 `sessionVersion` 증가로 기존 access/refresh 토큰 즉시 무효화
- 인증 미들웨어에서 DB 기준 현재 계정 상태 / 이메일 인증 여부 / 역할 / 세션 버전 재확인

### 5. 계정 상태 정책 정리

현재 `SUSPENDED`, `WITHDRAWN` 차단은 구현되어 있다.

하지만 최종적으로는 아래 정책이 필요하다.

- 탈퇴 플로우
- 휴면/잠금 여부
- 관리자 강제 로그아웃
- 소셜 전용 계정의 비밀번호 없음 상태 처리
- 이메일 변경 시 재인증 정책

### 6. 테스트 코드 추가

현재 auth는 최소 단위 테스트 베이스가 추가되었지만, API 통합 테스트는 아직 없다.

최소한 아래는 테스트가 필요하다.

- 회원가입 성공/실패
- 로그인 성공/실패
- refresh
- logout
- 비밀번호 재설정
- 추천코드 등록/보상
- OAuth callback 에러 처리

현재 추가됨:

- OAuth redirect sanitization / state 검증 단위 테스트
- 이메일 인증 시 상태 전이 단위 테스트
- 이전 세션 버전 refresh 차단 단위 테스트

### 7. 환경 변수 / 배포 설정 확정

로컬에서만 맞는 수준이면 auth는 끝난 것이 아니다.

최종적으로 아래를 고정해야 한다.

- `BASE_URL`
- `CLIENT_URL`
- cookie 보안 정책
- CORS
- OAuth provider redirect URL
- JWT issuer / audience

실무 기준으로는 아래처럼 나눠서 보면 된다.

- 기본 실행용: `DATABASE_URL`, `PORT`, `NODE_ENV`, `BASE_URL`, `CLIENT_URL`
- JWT/토큰용: `ACCESS_SECRET`, `REFRESH_SECRET`, `ACCESS_EXPIRES_IN`, `REFRESH_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`
- 메일 발송용: `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`
- OAuth용: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET`

정리:

- 이메일 auth는 위 env가 채워지면 백엔드 도메인 로직을 더 크게 수정할 가능성이 낮다.
- Google OAuth는 env + provider 콘솔 설정 + 실로그인 검증이 끝나면 큰 코드 수정 가능성은 낮다.
- Naver/Kakao OAuth는 env 외에도 심사/권한/동의항목/실제 반환 프로필 검증이 필요해서 운영 직전 실연동 확인이 필요하다.

## 우선순위

운영 직전 기준 우선순위는 아래가 맞다.

1. 실제 이메일 인증 연결
2. OAuth 실환경 검증
3. 추천코드 / 추천 보상 회귀 테스트
4. 토큰 저장 전략 확정
5. 계정 상태 / 탈퇴 정책 정리
6. auth 통합 테스트 추가
7. env / 배포 설정 최종 확정

## 현재 판단

현재 auth는:

- 핵심 보안/세션 정책은 배포 직전 수준까지 정리됨
- 다른 도메인 개발을 막지 않음
- 운영 배포 전에는 외부 연동/환경값/통합 테스트만 다시 확인하면 됨

즉 지금 단계에서는 `개발용으로 충분`을 넘어서, `외부 연동 검증만 남은 배포 직전 상태`에 가깝다.

## 관련 문서

- [development.md](/Users/leon/twilight/docs/development.md)
- [auth.md](/Users/leon/twilight/docs/api/auth.md)
- [architecture.md](/Users/leon/twilight/docs/architecture.md)
