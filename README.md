# Twilight

Twilight는 웹소설 플랫폼 프로젝트입니다. 현재 저장소는 Express + Prisma + PostgreSQL 백엔드와 Next.js 프론트를 함께 관리합니다.

## Stack

- Backend: Node.js, TypeScript, Express, Prisma, PostgreSQL
- Frontend: Next.js 15, React 18
- CI/CD: GitHub Actions
- Container: Docker, Docker Compose

## Local Setup

### 1. Backend

```bash
cp .env.sample .env
npm ci
npm run prisma:generate
npm run dev
```

백엔드는 기본적으로 `http://localhost:3113`에서 실행됩니다.

### 2. Frontend

```bash
cp public/twilight_front_app/.env.example public/twilight_front_app/.env.local
npm --prefix public/twilight_front_app install
npm run front:dev
```

프론트는 기본적으로 `http://localhost:3000`에서 실행됩니다.

## Docker

로컬에서 전체 스택을 컨테이너로 실행할 수 있습니다.

```bash
docker compose up --build
```

구성:

- `postgres`: PostgreSQL 16
- `api`: Express API + Prisma migrate deploy
- `web`: Next.js frontend

기본 포트:

- `3000`: frontend
- `3113`: backend
- `5432`: PostgreSQL

원격 서버에서 같은 compose 파일을 쓸 경우에는 `docker-compose.yml`의 `NEXT_PUBLIC_API_*`, `BASE_URL`, `CLIENT_URL` 값을 실제 도메인 기준으로 바꿔야 합니다.

## GitHub Actions

### CI

`.github/workflows/ci.yml`

- backend `npm ci`
- backend `prisma generate`
- backend `typecheck`
- backend `build`
- backend `test`
- frontend `npm install`
- frontend `build`
- frontend `typecheck`

### CD

`.github/workflows/cd.yml`

- `main` 브랜치 push 시 Docker 이미지를 빌드합니다.
- API 이미지는 `ghcr.io/<OWNER>/twilight-api`
- Frontend 이미지는 `ghcr.io/<OWNER>/twilight-web`

프론트 이미지 빌드 시 아래 GitHub Actions Variables를 설정하면 배포 환경 URL을 반영할 수 있습니다.

- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_API_ORIGIN`

## GitHub Push

```bash
git init
git add .
git commit -m "chore: bootstrap repository infrastructure"
git branch -M main
git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
git push -u origin main
```

## Notes

- `.env`, 업로드 파일, 빌드 산출물, 로컬 로그는 Git에서 제외됩니다.
- `docs/`는 이제 추적되므로 프로젝트 문서도 함께 저장소에 올릴 수 있습니다.
- 실제 배포 자동화는 GHCR 이미지 푸시까지 포함하며, 서버 반영 단계는 대상 인프라에 맞춰 추가하면 됩니다.
