export interface Comment {
  id: number;
  episodeId: number;
  novelId: number;
  episodeNumber: number;
  userId: number;
  userName: string;
  userAvatar?: string;
  userRank?: UserRank;
  content: string;
  createdAt: string;
  likes: number;
}

export interface UserRank {
  level: number;
  title: string;
  icon: string;
  color: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  isUnlocked: boolean;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  progress: number;
  maxProgress: number;
  badge?: Badge;
}

export interface User {
  id: number;
  email: string;
  name: string;
  avatar?: string;
  joinedAt: string;
  favoriteGenres: string[];
  bio?: string;
  rank?: UserRank;
  readCount?: number;
  visitCount?: number;
  commentCount?: number;
  consecutiveDays?: number;
}

export interface Novel {
  id: number;
  title: string;
  author: string;
  genre: string;
  cover: string;
  description: string;
  views: number;
  likes: number;
  episodes: number;
  status: 'ongoing' | 'completed';
  tags: string[];
  serialSchedule: {
    type: 'daily' | 'weekly' | 'free';
    days?: string[];
  };
}

export interface Episode {
  id: number;
  novelId: number;
  number: number;
  title: string;
  content: string;
  publishedAt: string;
  views: number;
  likes: number;
}

// 등급 시스템
export const userRanks: UserRank[] = [
  { level: 1, title: '새싹 독자', icon: '🌱', color: '#22c55e' },
  { level: 2, title: '일반 독자', icon: '📖', color: '#3b82f6' },
  { level: 3, title: '열정 독자', icon: '🔥', color: '#f59e0b' },
  { level: 4, title: '마스터 독자', icon: '👑', color: '#a855f7' },
  { level: 5, title: '전설 독자', icon: '⭐', color: '#fbbf24' },
  { level: 6, title: 'VIP 독자', icon: '💎', color: '#34F6F2' },
];

export const rankRequirements = [
  { level: 1, title: '새싹 독자', icon: '🌱', readCount: '10 미만', visitCount: '5 미만' },
  { level: 2, title: '일반 독자', icon: '📖', readCount: '10 이상', visitCount: '5 이상' },
  { level: 3, title: '열정 독자', icon: '🔥', readCount: '30 이상', visitCount: '10 이상' },
  { level: 4, title: '마스터 독자', icon: '👑', readCount: '50 이상', visitCount: '30 이상' },
  { level: 5, title: '전설 독자', icon: '⭐', readCount: '100 이상', visitCount: '50 이상' },
  { level: 6, title: 'VIP 독자', icon: '💎', readCount: '200 이상', visitCount: '100 이상' },
] as const;

export const getUserRank = (readCount: number = 0, visitCount: number = 0): UserRank => {
  if (readCount >= 200 && visitCount >= 100) return userRanks[5];
  if (readCount >= 100 && visitCount >= 50) return userRanks[4];
  if (readCount >= 50 && visitCount >= 30) return userRanks[3];
  if (readCount >= 30 && visitCount >= 10) return userRanks[2];
  if (readCount >= 10 && visitCount >= 5) return userRanks[1];
  return userRanks[0];
};

// 배지 및 도전과제
export const achievements: Achievement[] = [
  {
    id: 'first-read',
    name: '첫 걸음',
    description: '첫 작품을 읽어보세요',
    icon: '🎯',
    progress: 1,
    maxProgress: 1,
    badge: {
      id: 'badge-first-read',
      name: '첫 걸음',
      description: '첫 작품 읽기 완료',
      icon: '🎯',
      isUnlocked: true,
      unlockedAt: '2026-02-01',
    },
  },
  {
    id: 'read-10',
    name: '호기심 많은 독자',
    description: '10개의 작품을 읽으세요',
    icon: '📚',
    progress: 10,
    maxProgress: 10,
    badge: {
      id: 'badge-read-10',
      name: '호기심 많은 독자',
      description: '10개 작품 읽기 완료',
      icon: '📚',
      isUnlocked: true,
      unlockedAt: '2026-02-10',
    },
  },
  {
    id: 'read-50',
    name: '독서광',
    description: '50개의 작품을 읽으세요',
    icon: '🔖',
    progress: 24,
    maxProgress: 50,
    badge: {
      id: 'badge-read-50',
      name: '독서광',
      description: '50개 작품 읽기 완료',
      icon: '🔖',
      isUnlocked: false,
    },
  },
  {
    id: 'read-100',
    name: '작품 컬렉터',
    description: '100개의 작품을 읽으세요',
    icon: '🏆',
    progress: 24,
    maxProgress: 100,
    badge: {
      id: 'badge-read-100',
      name: '작품 컬렉터',
      description: '100개 작품 읽기 완료',
      icon: '🏆',
      isUnlocked: false,
    },
  },
  {
    id: 'first-comment',
    name: '첫 마디',
    description: '첫 댓글을 작성하세요',
    icon: '💬',
    progress: 1,
    maxProgress: 1,
    badge: {
      id: 'badge-first-comment',
      name: '첫 마디',
      description: '첫 댓글 작성 완료',
      icon: '💬',
      isUnlocked: true,
      unlockedAt: '2026-02-02',
    },
  },
  {
    id: 'comment-100',
    name: '수다쟁이',
    description: '100개의 댓글을 작성하세요',
    icon: '🗨️',
    progress: 45,
    maxProgress: 100,
    badge: {
      id: 'badge-comment-100',
      name: '수다쟁이',
      description: '100개 댓글 작성 완료',
      icon: '🗨️',
      isUnlocked: false,
    },
  },
  {
    id: 'streak-7',
    name: '주간 방문자',
    description: '연속 7일 동안 방문하세요',
    icon: '📅',
    progress: 5,
    maxProgress: 7,
    badge: {
      id: 'badge-streak-7',
      name: '주간 방문자',
      description: '7일 연속 방문 완료',
      icon: '📅',
      isUnlocked: false,
    },
  },
  {
    id: 'streak-30',
    name: '충성 독자',
    description: '연속 30일 동안 방문하세요',
    icon: '🎖️',
    progress: 5,
    maxProgress: 30,
    badge: {
      id: 'badge-streak-30',
      name: '충성 독자',
      description: '30일 연속 방문 완료',
      icon: '🎖️',
      isUnlocked: false,
    },
  },
  {
    id: 'write-novel',
    name: '작가 입문',
    description: '첫 작품을 작성하세요',
    icon: '✍️',
    progress: 0,
    maxProgress: 1,
    badge: {
      id: 'badge-write-novel',
      name: '작가 입문',
      description: '첫 작품 작성 완료',
      icon: '✍️',
      isUnlocked: false,
    },
  },
  {
    id: 'complete-novel',
    name: '완결 작가',
    description: '작품을 완결하세요',
    icon: '🎬',
    progress: 0,
    maxProgress: 1,
    badge: {
      id: 'badge-complete-novel',
      name: '완결 작가',
      description: '작품 완결 완료',
      icon: '🎬',
      isUnlocked: false,
    },
  },
];

export const genres = [
  '판타지',
  '로맨스',
  '무협',
  '현대판타지',
  'SF',
  '미스터리',
  '역사',
  '드라마',
];

export const novels: Novel[] = [
  {
    id: 1,
    title: '별이 빛나는 밤에',
    author: '김작가',
    genre: '판타지',
    cover: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=300&h=400&fit=crop',
    description: '평범한 대학생이었던 주인공이 어느 날 갑자기 이세계로 소환되면서 벌어지는 판타지 모험담. 별들의 힘을 빌려 세상을 구하는 장대한 서사시.',
    views: 1250000,
    likes: 45000,
    episodes: 247,
    status: 'ongoing',
    tags: ['이세계', '성장물', '먼치킨'],
    serialSchedule: {
      type: 'daily',
    },
  },
  {
    id: 2,
    title: '황제의 딸로 태어났습니다',
    author: '이로맨스',
    genre: '로맨스',
    cover: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=300&h=400&fit=crop',
    description: '로맨스 판타지 소설 속 악녀로 빙의한 주인공. 죽음의 운명을 피하기 위해 고군분투하는 이야기.',
    views: 2100000,
    likes: 78000,
    episodes: 189,
    status: 'ongoing',
    tags: ['로판', '빙의물', '계약결혼'],
    serialSchedule: {
      type: 'weekly',
      days: ['월', '수', '금'],
    },
  },
  {
    id: 3,
    title: '천하제일검',
    author: '무협왕',
    genre: '무협',
    cover: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400&fit=crop',
    description: '무림을 떠들썩하게 만들 천재 검사의 등장. 천하제일을 향한 끝없는 도전과 성장의 무협지.',
    views: 980000,
    likes: 32000,
    episodes: 312,
    status: 'ongoing',
    tags: ['정통무협', '강호', '복수'],
    serialSchedule: {
      type: 'free',
    },
  },
  {
    id: 4,
    title: '도시의 이능력자',
    author: '박현판',
    genre: '현대판타지',
    cover: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=300&h=400&fit=crop',
    description: '평범한 직장인이 어느 날 초능력에 눈을 뜨면서 시작되는 현대 판타지. 숨겨진 이능력자들의 세계를 그린다.',
    views: 1450000,
    likes: 52000,
    episodes: 156,
    status: 'ongoing',
    tags: ['현판', '이능력', '액션'],
    serialSchedule: {
      type: 'daily',
    },
  },
  {
    id: 5,
    title: '우주 전쟁 연대기',
    author: 'SF마스터',
    genre: 'SF',
    cover: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=300&h=400&fit=crop',
    description: '인류가 우주로 진출한 2450년, 외계 종족과의 대전쟁이 시작된다. 우주 함대의 함장이 되어 인류를 지키는 SF 서사시.',
    views: 750000,
    likes: 28000,
    episodes: 203,
    status: 'ongoing',
    tags: ['스페이스오페라', '밀리터리', '전략'],
    serialSchedule: {
      type: 'weekly',
      days: ['화', '목'],
    },
  },
  {
    id: 6,
    title: '금지된 사랑',
    author: '정로맨틱',
    genre: '로맨스',
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&h=400&fit=crop',
    description: '재벌 2세와 평범한 여대생의 신분을 초월한 사랑 이야기. 가족의 반대와 사회적 편견을 극복해가는 현대 로맨스.',
    views: 1820000,
    likes: 65000,
    episodes: 142,
    status: 'completed',
    tags: ['현대로맨스', '신분차이', '해피엔딩'],
    serialSchedule: {
      type: 'free',
    },
  },
  {
    id: 7,
    title: '살인마를 쫓는 형사',
    author: '추리작가',
    genre: '미스터리',
    cover: 'https://images.unsplash.com/photo-1470164623221-534c741e7c6f?w=300&h=400&fit=crop',
    description: '연쇄살인범을 쫓는 베테랑 형사의 이야기. 치밀한 추리와 반전이 가득한 범죄 미스터리.',
    views: 890000,
    likes: 41000,
    episodes: 98,
    status: 'completed',
    tags: ['스릴러', '추리', '범죄'],
    serialSchedule: {
      type: 'free',
    },
  },
  {
    id: 8,
    title: '조선의 명의',
    author: '역사러버',
    genre: '역사',
    cover: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=300&h=400&fit=crop',
    description: '조선시대로 환생한 현대 의사의 이야기. 현대 의학 지식으로 조선을 구하는 역사 판타지.',
    views: 1120000,
    likes: 38000,
    episodes: 178,
    status: 'ongoing',
    tags: ['환생', '조선', '의학'],
    serialSchedule: {
      type: 'weekly',
      days: ['월', '수', '금'],
    },
  },
  {
    id: 9,
    title: '회귀한 게임 마스터',
    author: '게임판타지',
    genre: '판타지',
    cover: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=300&h=400&fit=crop',
    description: '10년 후 미래에서 회귀한 프로게이머. 게임 같은 세계에서 최강자를 노린다.',
    views: 1980000,
    likes: 72000,
    episodes: 267,
    status: 'ongoing',
    tags: ['회귀', '게임', '레벨업'],
    serialSchedule: {
      type: 'daily',
    },
  },
  {
    id: 10,
    title: '너의 이름을 부른다',
    author: '감성작가',
    genre: '드라마',
    cover: 'https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?w=300&h=400&fit=crop',
    description: '고등학교 동창들의 20년 후 재회. 각자의 인생 이야기를 담은 감동적인 휴먼 드라마.',
    views: 670000,
    likes: 29000,
    episodes: 87,
    status: 'completed',
    tags: ['휴먼', '성장', '우정'],
    serialSchedule: {
      type: 'free',
    },
  },
  {
    id: 11,
    title: '마법학교의 낙제생',
    author: '매직판타지',
    genre: '판타지',
    cover: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
    description: '마법 재능이 없다고 낙인찍힌 주인공이 독특한 방식으로 최강이 되어가는 학원 판타지.',
    views: 1650000,
    likes: 58000,
    episodes: 195,
    status: 'ongoing',
    tags: ['학원', '마법', '역전'],
    serialSchedule: {
      type: 'weekly',
      days: ['화', '목'],
    },
  },
  {
    id: 12,
    title: '달빛 아래서',
    author: '달빛작가',
    genre: '로맨스',
    cover: 'https://images.unsplash.com/photo-1494500764479-0c8f2919a3d8?w=300&h=400&fit=crop',
    description: '늑대인간과 인간 소녀의 금지된 사랑. 판타지적 요소가 가미된 로맨스 판타지.',
    views: 1380000,
    likes: 49000,
    episodes: 134,
    status: 'ongoing',
    tags: ['판타지로맨스', '늑대인간', '금지된사랑'],
    serialSchedule: {
      type: 'daily',
    },
  },
];

export const episodes: Episode[] = [
  {
    id: 1,
    novelId: 1,
    number: 1,
    title: '프롤로그 - 별이 떨어진 날',
    content: `"이게... 어디지?"

눈을 뜨자 낯선 천장이 보였다. 아니, 천장이 아니라 밤하늘이었다. 수많은 별들이 반짝이는 광경이 눈앞에 펼쳐졌다.

"뭐야, 이거..."

분명히 나는 도서관에서 책을 읽다가 잠이 들었는데. 어째서 이런 곳에 누워있는 걸까?

몸을 일으켜 주변을 둘러봤다. 울창한 숲이었다. 그리고 하늘에는 내가 본 적 없는 별자리들이 떠 있었다.

"설마... 진짜로?"

방금 전까지 읽던 소설의 내용이 머릿속을 스쳐 지나갔다. 이세계 전이. 주인공이 다른 세계로 소환되는 흔한 설정.

"말도 안 돼. 그런 게 실제로 일어날 리가..."

그때였다. 숲 너머에서 이상한 소리가 들려왔다. 괴물의 울음소리 같았다.

"으아악!"

나는 본능적으로 몸을 일으켜 반대 방향으로 달리기 시작했다. 

이것이 내 이세계 생활의 시작이었다. 별들의 힘을 빌려 이 세계를 구하게 될 줄은, 그때의 나는 상상도 하지 못했다.

---

다음 날 아침, 나는 작은 마을에 도착했다. 

"저기요, 실례지만..."

한 중년 남성에게 말을 걸었다. 그는 나를 위아래로 훑어보더니 이상한 표정을 지었다.

"자네, 어디서 온 건가?"

"그게... 저도 잘 모르겠어요."

"흠. 옷차림을 보니 이방인인 것 같군. 여기는 스텔라 왕국의 동쪽 변방 마을일세."

스텔라 왕국. 그 이름을 듣는 순간 확신했다. 나는 정말로 다른 세계에 온 것이다.

"혹시... 별의 힘에 대해 들어본 적 있나요?"

내 질문에 남성의 눈이 커졌다.

"자네가 그것을 어떻게 아는가? 별의 힘은 오래전에 사라진 전설의 힘이야."

"전설이라..."

책에서 읽었던 내용이 맞았다. 이 세계에는 별의 힘이라는 고대 마법이 존재한다. 그리고 주인공은 그 힘을 각성하게 된다.

"혹시 모험가 길드가 어디 있나요?"

"마을 중앙 광장에 있네. 가려면 이 길을 따라 쭉 가면 돼."

"감사합니다!"

나는 서둘러 길드를 향해 걸어갔다. 이곳에서 살아남으려면, 강해져야 한다. 그리고 나에게 주어진 별의 힘을 깨워야 한다.

새로운 세계, 새로운 인생이 시작되는 순간이었다.`,
    publishedAt: '2026-02-20',
    views: 85000,
    likes: 3200,
  },
  {
    id: 2,
    novelId: 1,
    number: 2,
    title: '1화 - 모험가 길드',
    content: `모험가 길드의 문을 열자 시끄러운 소음이 들려왔다. 술을 마시며 떠들고 있는 모험가들, 의뢰 게시판을 확인하는 사람들, 접수대에서 등록을 하는 신입들.

"저기요."

접수대의 여성에게 다가가 말을 걸었다.

"어서오세요. 무엇을 도와드릴까요?"

"모험가 등록을 하고 싶은데요."

"신규 등록이시군요. 이름과 나이를 알려주시겠어요?"

"강민준, 22살입니다."

여성은 수정 구슬에 손을 대고 뭔가를 확인했다.

"음? 이상하네요..."

"뭐가요?"

"보통 사람들은 마나 수치가 나오는데, 당신은... 별의 기운이 감지되네요?"

"별의 기운이요?"

"매우 희귀한 속성이에요. 천 년에 한 명 나올까 말까 한 재능입니다."

주변 모험가들이 우리 대화를 듣고 수군거리기 시작했다.

"별의 기운이라고?"

"그게 정말이면 대단한데..."

"전설의 스타 마스터가 다시 나타나는 건가?"

접수원은 나에게 청동 배지를 건네주었다.

"일단 F랭크부터 시작이에요. 의뢰를 완수하면 랭크가 올라갑니다."

"감사합니다."

배지를 받아들고 의뢰 게시판을 확인했다. 

'슬라임 퇴치 - 보수 10실버'
'약초 채집 - 보수 5실버'  
'마을 경비 - 보수 15실버'

전형적인 초보 의뢰들이었다. 일단 슬라임 퇴치부터 시작해볼까.

"슬라임 퇴치 의뢰 받겠습니다."

"알겠어요. 동쪽 숲에 슬라임들이 번식하고 있어요. 10마리만 처치하면 됩니다."

의뢰서를 받고 길드를 나섰다. 동쪽 숲으로 향하면서 생각했다.

'별의 힘... 어떻게 사용하는 거지?'

아직은 잘 모르겠다. 하지만 분명 방법이 있을 것이다. 천천히 알아가면 된다.

숲에 도착하자 곧 파란색 슬라임을 발견했다.

"자, 시작해볼까?"

나의 첫 전투가 시작되었다.`,
    publishedAt: '2026-02-21',
    views: 78000,
    likes: 2900,
  },
];

export const comments: Comment[] = [
  {
    id: 1,
    episodeId: 1,
    novelId: 1,
    episodeNumber: 1,
    userId: 1,
    userName: '김철수',
    userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    content: '이세계 소설이 정말 흥미롭네요!',
    createdAt: '2026-02-20 10:30:00',
    likes: 15,
  },
  {
    id: 2,
    episodeId: 1,
    novelId: 1,
    episodeNumber: 1,
    userId: 2,
    userName: '이영희',
    userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    content: '별의 힘에 대해 궁금합니다. 어떻게 작동하는지 알려주세요.',
    createdAt: '2026-02-20 11:00:00',
    likes: 10,
  },
  {
    id: 3,
    episodeId: 2,
    novelId: 1,
    episodeNumber: 2,
    userId: 3,
    userName: '박민수',
    userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    content: '첫 전투가 정말 흥미롭네요. 다음 에피소드를 기대합니다.',
    createdAt: '2026-02-21 12:00:00',
    likes: 20,
  },
];

export const users: User[] = [
  {
    id: 1,
    email: 'kimchulsu@example.com',
    name: '김철수',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    joinedAt: '2026-01-01',
    favoriteGenres: ['판타지', '로맨스'],
    bio: '소설을 좋아하는 철수입니다.',
    rank: getUserRank(15),
    readCount: 15,
    commentCount: 1,
    consecutiveDays: 5,
  },
  {
    id: 2,
    email: 'leeunghui@example.com',
    name: '이영희',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    joinedAt: '2026-01-02',
    favoriteGenres: ['판타지', '미스터리'],
    bio: '영화와 소설을 좋아하는 영희입니다.',
    rank: getUserRank(10),
    readCount: 10,
    commentCount: 1,
    consecutiveDays: 3,
  },
  {
    id: 3,
    email: 'parkminsuh@example.com',
    name: '박민수',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=50&h=50&fit=crop',
    joinedAt: '2026-01-03',
    favoriteGenres: ['판타지', '드라마'],
    bio: '드라마를 좋아하는 민수입니다.',
    rank: getUserRank(20),
    readCount: 20,
    commentCount: 1,
    consecutiveDays: 7,
  },
];
