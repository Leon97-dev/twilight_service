# Like API

## 개요

현재 좋아요 관련 백엔드 로직은 `like` 모듈에서 담당한다.

- 작품 좋아요 토글
- 회차 좋아요 토글
- 댓글 좋아요 토글

모든 엔드포인트는 인증 필요.

## 엔드포인트

- `POST /api/novels/:novelId/like`
- `POST /api/chapters/:chapterId/like`
- `POST /api/comments/:commentId/like`

## 동작 방식

현재는 토글 방식이다.

- 이미 좋아요가 있으면 취소
- 좋아요가 없으면 등록

응답:

- `liked`: 현재 좋아요 상태
- `likeCount`: 토글 이후 현재 좋아요 수

## 카운트 동기화

- 작품 좋아요 토글 시 `Novel.likeCount` 갱신
- 회차 좋아요 토글 시 `Chapter.likeCount` 갱신
- 댓글 좋아요 토글 시 `Comment.likeCount` 갱신

## 프론트 사용처

- 작품 상세 화면의 작품 좋아요 버튼
- 회차 리더 화면의 회차 좋아요 버튼
- 회차 리더 화면의 댓글 좋아요 버튼

## 현재 한계 / TODO

- 좋아요 여부 조회 전용 API는 아직 없음
- 홈/목록 카드에서 사용자별 liked 상태를 표시하는 기능은 아직 없음
