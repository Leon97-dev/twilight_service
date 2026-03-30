# Novel API

## 개요

현재 작품 관련 백엔드 로직은 `novel` 모듈에서 담당한다.

- 공개 작품 목록 조회
- 홈 섹션용 작품 목록 조회
- 공개 작품 단건 조회
- 선호작(좋아요/북마크) 목록 조회
- 내 작품 목록 조회
- 내 작품 단건 조회
- 작품 등록
- 작품 수정
- 작품 삭제

공개 엔드포인트와 작가 관리 엔드포인트가 분리되어 있다.

## 공개 엔드포인트

- `GET /api/novels`
- `GET /api/novels/home`
- `GET /api/novels/:novelId`
- `GET /api/me/favorites`

## `GET /api/novels`

쿼리:

- `genre?`
- `sort=popular|likes|recent`

정렬 기준:

- `popular`: 조회수 내림차순
- `likes`: 좋아요 수 내림차순
- `recent`: 발행일 내림차순

공개 조건:

- `deletedAt = null`
- `visibility in (PUBLIC, UNLISTED)`
- `status in (ONGOING, HIATUS, COMPLETED)`

## `GET /api/novels/home`

홈 화면에서 사용하는 섹션 응답을 반환한다.

- `sections.popular`
- `sections.recent`
- `sections.ranking`
- `genres`

현재 프론트 `Home`, `NovelList`가 이 응답을 사용한다.

## `GET /api/novels/:novelId`

- 공개 작품 단건 조회
- 현재 프론트에서 확장용으로 사용할 수 있도록 추가됨

## 엔드포인트

- `GET /api/me/favorites`
- `GET /api/me/novels`
- `GET /api/me/novels/:novelId`
- `POST /api/me/novels`
- `PATCH /api/me/novels/:novelId`
- `DELETE /api/me/novels/:novelId`

## 권한 정책

- 기본적으로 작품 작성자 본인만 관리 가능
- `ADMIN`, `SUPER_ADMIN`은 모든 작품 관리 가능
- 일반 사용자(`USER`)도 작품 작성 및 관리 가능

## `GET /api/me/novels`

응답에는 아래 정보가 포함된다.

- 작품 ID
- 제목, slug
- 대표 장르 / 장르 목록
- 태그 목록
- 설명 / 요약
- 표지 이미지 URL
- 상태 / 공개 범위
- 작품 유료화 구분(`monetizationType`)
- 연재 일정
- 연령 등급
- 총 회차 수 / 공개 회차 수
- 조회수 / 좋아요 / 북마크 / 댓글 수
- 작성자 정보
- 생성일 / 수정일 / 발행일 / 완결일

현재 프론트 `내 작품` 화면은 이 응답을 기반으로 행형 리스트를 렌더링한다.

- 제목 클릭 시 회차 관리 화면으로 이동
- 목록에서는 작품 요약/통계/관리 액션만 노출
- 관계도 진입은 목록이 아니라 회차 관리 화면의 `상세 정보` 영역에서 제공

## `GET /api/me/novels/:novelId`

- 작가용 작품 단건 조회
- 프론트 작품 수정 화면, 회차 관리 화면 진입 시 사용

## `POST /api/me/novels`

입력 필드:

- `title`
- `genre`
- `description`
- `coverImageUrl?`
- `tags?` 최대 5개
- `serialScheduleType`: `FREE | DAILY | WEEKLY`
- `serialScheduleDays?`
- `status`: `DRAFT | ONGOING | HIATUS | COMPLETED | HIDDEN`
- `visibility`: `PUBLIC | UNLISTED | PRIVATE`
- `ageRating`

전제 조건:

- 로그인된 사용자 계정이 실제 DB에 존재해야 함
- DB 리셋 또는 시드 변경 후 예전 토큰을 계속 쓰는 경우 다시 로그인 필요

저장 정책:

- `slug`는 제목 기반으로 고유하게 생성
- `summary`는 `description` 앞부분으로 자동 생성
- `genre`는 `Genre`, `NovelGenre`를 통해 연결
- `tags`는 `NovelTag`로 저장
- `visibility != PRIVATE`인데 `status = DRAFT`로 들어오면 저장 시 `ONGOING`으로 정규화
- `status = COMPLETED`면 `isCompleted = true`, `completedAt = now()`
- 표지는 프론트에서 `POST /api/uploads`로 이미지 업로드 후 반환된 URL을 `coverImageUrl`에 저장
- 표지를 업로드하지 않으면 DB에는 `null`로 저장하고, 프론트에서 작품 제목 기반 기본 표지를 렌더링
- 현재는 작품 단위 유료화 필드가 없으므로 `monetizationType`은 항상 `FREE`
- 회차별 `price`는 회차 구매 과금용이며 작품 유무료 상태와는 별개

## `PATCH /api/me/novels/:novelId`

수정 가능한 필드:

- `title`
- `genre`
- `description`
- `coverImageUrl`
- `tags`
- `serialScheduleType`
- `serialScheduleDays`
- `status`
- `visibility`
- `ageRating`

정책:

- 제목 변경 시 `slug`도 충돌 없이 재생성
- 장르/태그 수정 시 기존 연결을 교체

## `DELETE /api/me/novels/:novelId`

- 실제 삭제가 아니라 soft delete
- `deletedAt`을 기록
- `visibility`를 `PRIVATE`로 변경

## 표지 이미지 정책

- 등록 방식: 작품 등록 화면에서 로컬 파일 바로 선택 업로드
- 허용 포맷: `JPG`, `PNG`
- 최대 용량: `2MB`
- 권장/필수 크기: `400 x 572px`
- 업로드하지 않으면 Twilight 기본 표지에 작품 제목이 자동으로 들어감

## 현재 한계 / TODO

- 작품 상세에서 초기 좋아요/북마크 활성 상태를 조회하는 별도 상태 API는 아직 없다
## `GET /api/me/favorites`

인증된 사용자가 좋아요하거나 북마크한 작품 목록을 반환한다.

응답:

- `likedNovels`
- `bookmarkedNovels`

각 항목에는 공개 작품 카드 렌더링에 필요한 정보와 `addedAt`, `source`가 포함된다.

설명:

- 현재 프론트 `선호작` 메뉴가 이 응답을 사용한다.
- 작품 상세의 하트/북마크 버튼과 연결된다.
