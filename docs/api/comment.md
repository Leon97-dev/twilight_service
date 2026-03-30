# Comment API

## 개요

현재 댓글 관련 백엔드 로직은 `comment` 모듈에서 담당한다.

- 회차 댓글 목록 조회
- 회차 댓글 등록
- 댓글 수정
- 댓글 삭제
- 댓글 신고
- 댓글 차단 / 차단 해제
- 관리자 댓글 삭제

현재 정책:

- 댓글은 `평면 구조`만 지원한다.
- 대댓글은 지원하지 않는다.

## 엔드포인트

- `GET /api/chapters/:chapterId/comments`
- `POST /api/chapters/:chapterId/comments`
- `PATCH /api/comments/:commentId`
- `DELETE /api/comments/:commentId`
- `POST /api/comments/:commentId/report`
- `POST /api/comments/:commentId/block`
- `DELETE /api/comments/:commentId/block`
- `GET /api/admin/comment-reports`
- `PATCH /api/admin/comment-reports/:reportId`
- `DELETE /api/admin/comments/:commentId`

인증 필요:

- `POST /api/chapters/:chapterId/comments`
- `PATCH /api/comments/:commentId`
- `DELETE /api/comments/:commentId`
- `POST /api/comments/:commentId/report`
- `POST /api/comments/:commentId/block`
- `DELETE /api/comments/:commentId/block`
- `GET /api/admin/comment-reports`
- `PATCH /api/admin/comment-reports/:reportId`
- `DELETE /api/admin/comments/:commentId`

## `GET /api/chapters/:chapterId/comments`

반환 필드:

- `id`
- `episodeId`
- `novelId`
- `episodeNumber`
- `userId`
- `userName`
- `userAvatar`
- `userRank`
- `content`
- `createdAt`
- `updatedAt`
- `likes`
- `isDeleted`
- `isLiked`
- `canEdit`
- `canDelete`

정책:

- 생성일 오름차순 정렬
- 삭제된 댓글은 기본 목록에서 제외
- 로그인 상태면 현재 사용자 기준 좋아요 여부 포함
- 로그인 상태면 현재 사용자가 차단한 댓글은 목록에서 제외

## `POST /api/chapters/:chapterId/comments`

입력:

- `content`

동작:

- 댓글 생성
- `Chapter.commentCount` 1 증가
- `Novel.commentCount` 1 증가

## `PATCH /api/comments/:commentId`

입력:

- `content`

정책:

- 작성자 본인만 수정 가능
- `ADMIN`, `SUPER_ADMIN`은 관리 권한 기준으로 수정 가능
- 삭제된 댓글은 수정 불가

## `DELETE /api/comments/:commentId`

정책:

- 작성자 본인 삭제 가능
- `ADMIN`, `SUPER_ADMIN` 삭제 가능
- hard delete가 아니라 soft delete
- `content`는 `삭제된 댓글입니다.`로 치환
- `Chapter.commentCount`, `Novel.commentCount` 감소

## `POST /api/comments/:commentId/report`

입력:

- `reason`

정책:

- 본인 댓글은 신고 불가
- 이미 신고한 댓글은 upsert로 reason 갱신
- 신고 상태는 `PENDING | RESOLVED | REJECTED`

## `POST /api/comments/:commentId/block`

정책:

- 현재 사용자 기준 댓글 차단
- 차단 후 목록 조회 시 해당 댓글 비노출

## `DELETE /api/comments/:commentId/block`

- 현재 사용자 기준 댓글 차단 해제

## `GET /api/admin/comment-reports`

권한:

- `ADMIN`
- `SUPER_ADMIN`

쿼리:

- `status? = PENDING | RESOLVED | REJECTED`

응답:

- 신고 정보
- 신고자 정보
- 대상 댓글 정보
- 댓글 작성자 정보
- 회차 정보

## `PATCH /api/admin/comment-reports/:reportId`

권한:

- `ADMIN`
- `SUPER_ADMIN`

입력:

- `status = RESOLVED | REJECTED`

동작:

- 신고 상태 변경
- `resolvedAt` 기록

## `DELETE /api/admin/comments/:commentId`

권한:

- `ADMIN`
- `SUPER_ADMIN`

동작:

- 관리자 soft delete
- 내부적으로 일반 댓글 삭제와 같은 정책 적용
- 댓글 수 동기화 유지

## 프론트 사용처

- `EpisodeReader` 댓글 목록
- `EpisodeReader` 댓글 등록 / 수정 / 삭제
- `EpisodeReader` 댓글 신고 / 차단

## 현재 한계 / TODO

- 댓글 차단 목록 조회 / 일괄 관리 화면은 아직 없음
- 댓글 작성자 자체 차단은 아직 미구현
- 신고 처리 이력 메모 기능은 아직 없음
