# Chapter API

## 개요

현재 회차 관련 백엔드 로직은 `chapter` 모듈에서 담당한다.

- 공개 회차 목록 조회
- 공개 회차 상세 조회
- 유료 회차 구매
- 작가용 회차 목록 조회
- 작가용 회차 상세 조회
- 회차 생성
- 회차 수정
- 회차 삭제

## 공개 엔드포인트

- `GET /api/novels/:novelId/chapters`
- `GET /api/novels/:novelId/chapters/:chapterNumber`
- `POST /api/chapters/:chapterId/purchase`

## 인증 필요 엔드포인트

- `POST /api/chapters/:chapterId/purchase`
- `GET /api/me/novels/:novelId/chapters`
- `GET /api/me/chapters/:chapterId`
- `POST /api/me/novels/:novelId/chapters`
- `PATCH /api/me/chapters/:chapterId`
- `DELETE /api/me/chapters/:chapterId`

## 공개 조회 정책

공개 API는 아래 조건을 만족하는 회차만 조회한다.

- `deletedAt = null`
- `status = PUBLISHED`
- `publishedAt != null`
- 소설 `visibility`가 `PUBLIC` 또는 `UNLISTED`
- 소설 `status`가 `HIDDEN`이 아님

## `GET /api/novels/:novelId/chapters`

쿼리:

- `sort=latest|oldest`

응답:

- 작품 요약 정보
- 공개 회차 목록

회차 목록 필드:

- `id`
- `novelId`
- `number`
- `title`
- `summary`
- `isFree`
- `price`
- `status`
- `publishedAt`
- `createdAt`
- `updatedAt`
- `views`
- `likes`
- `comments`

## `GET /api/novels/:novelId/chapters/:chapterNumber`

응답:

- 작품 요약 정보
- 회차 상세
- 구매 정보(`purchase`)
- 이전 화 / 다음 화 번호

부가 동작:

- 회차 조회 시 `Chapter.viewCount` 1 증가
- 동시에 `Novel.viewCount` 1 증가
- 유료 회차는 로그인 사용자 기준으로 구매 여부를 판별
- 미구매 유료 회차는 `locked=true`, `isUnlocked=false`, `canPurchase=true`로 반환
- 미구매 유료 회차는 본문 `content`를 빈 문자열로 반환

## `POST /api/chapters/:chapterId/purchase`

정책:

- 로그인 필요
- 무료 회차는 구매 불가
- 본인 작품은 구매 불가
- 이미 구매한 회차는 중복 구매하지 않음
- 무료 머니를 먼저 차감하고, 부족분만 충전 머니에서 차감

응답:

- `purchasedAt`
- `price`
- `freeUsed`
- `chargedUsed`

## 작가용 관리 정책

- 작성자 본인만 관리 가능
- `ADMIN`, `SUPER_ADMIN`은 모든 작품 회차 관리 가능
- 일반 사용자(`USER`)도 본인 작품 회차를 작성하고 관리할 수 있음

## `GET /api/me/novels/:novelId/chapters`

- 작가용 회차 목록 조회
- 초안 / 예약 / 발행 / 보관 상태 모두 포함

## `GET /api/me/chapters/:chapterId`

- 작가용 회차 상세 조회
- 수정 화면 진입 시 사용
- 프론트 회차 작성/수정 화면 상단은 작품 제목만 표시하고, 클릭 시 회차 관리 목록으로 이동
- 프론트 편집 화면은 제목, 본문, 기본 액션 중심의 단순 편집기 UI를 사용하고, 요약/썸네일/예약 공개 같은 옵션은 현재 기본값으로 내부 처리한다
- 프론트 회차 편집기는 로컬 임시저장을 지원하며, 제목/본문이 입력된 상태에서 5분 간격 자동 저장, 7일 만료, 최대 10개 보관, 수동 삭제/복원을 제공한다

## `POST /api/me/novels/:novelId/chapters`

입력 필드:

- `title`
- `content`
- `summary?`
- `thumbnailImageUrl?`
- `isFree?`
- `price?`
- `status?`: `DRAFT | SCHEDULED | PUBLISHED | ARCHIVED`
- `scheduledAt?`
- `number?`

정책:

- `wordCount`는 본문 기준 자동 계산
- `number`가 없으면 마지막 회차 번호 다음 값 자동 배정
- `status = PUBLISHED`면 `publishedAt = now()`
- `status = SCHEDULED`면 `scheduledAt` 필수
- `isFree = false`면 `price` 필요
- 현재 프론트 기본 작성 흐름은 무료 즉시 공개 또는 임시저장 기준으로 동작한다

## `PATCH /api/me/chapters/:chapterId`

수정 가능한 필드:

- `title`
- `content`
- `summary`
- `thumbnailImageUrl`
- `isFree`
- `price`
- `status`
- `scheduledAt`
- `number`

정책:

- 내용 수정 시 `wordCount` 재계산
- 처음 발행되는 경우 `publishedAt` 자동 기록
- `status = SCHEDULED`면 `scheduledAt` 필수
- `isFree = false`면 `price` 필요
- 현재 프론트 수정 화면도 단순 편집기 UI를 사용하며, 추가 옵션 노출은 최소화되어 있다

## `DELETE /api/me/chapters/:chapterId`

- soft delete 처리
- `deletedAt` 기록

## 작품 통계 동기화

회차 생성/수정/삭제 시 아래 필드를 재계산한다.

- `Novel.chapterCount`
- `Novel.publishedChapterCount`
- `Novel.lastChapterPublishedAt`

## 현재 한계 / TODO

- 회차 가격 정책은 현재 작가 입력값 기준
- 충전 머니는 PortOne 기반 충전 API와 연결되며, 실제 운영 검증에는 PG 설정값이 필요
- 예약 발행 스케줄러는 아직 미구현
