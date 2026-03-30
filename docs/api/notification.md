# Notification API

## 개요

현재 알림 관련 백엔드 로직은 `notification` 모듈에서 담당한다.

- 관심 작품 새 화 알림 저장
- 내 알림 목록 조회
- 알림 읽음 처리
- 전체 읽음 처리

현재 단계에서는 `좋아요` 또는 `북마크`한 작품에 새 화가 공개되면 알림을 생성한다.

## 엔드포인트

- `GET /api/users/me/notifications`
- `POST /api/users/me/notifications/:notificationId/read`
- `POST /api/users/me/notifications/read-all`

모든 엔드포인트는 인증 필요.

## 알림 생성 기준

- 작품을 `좋아요`했거나 `북마크`한 사용자
- 사용자 전역 설정 `novelUpdateNotificationEnabled = true`
- 작가 본인은 제외
- 회차가 처음 `PUBLISHED` 상태가 되는 시점에만 생성

## `GET /api/users/me/notifications`

응답 필드:

- `id`
- `type`
- `title`
- `message`
- `link`
- `isRead`
- `createdAt`
- `readAt`

현재 `type`은 `NOVEL_NEW_CHAPTER` 한 종류만 사용한다.

## `POST /api/users/me/notifications/:notificationId/read`

- 본인 알림만 읽음 처리 가능
- 이미 읽은 알림이어도 중복 부작용 없이 처리 가능

## `POST /api/users/me/notifications/read-all`

- 현재 사용자의 읽지 않은 알림을 한 번에 읽음 처리

## 현재 한계 / TODO

- 알림함 프론트 리스트 UI는 아직 최소 상태
- 작품별 개별 알림 ON/OFF는 아직 없음
- 댓글/답글/공지 알림은 아직 미구현
- 이메일/푸시 발송은 아직 미구현
