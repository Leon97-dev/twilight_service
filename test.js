import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  // 부하 강하게 하려면 vus와 duration을 몇으로 늘려야할까?
  // 예시: 100명의 가상 사용자가 30초 동안 테스트를 실행하도록 설정
  vus: 100,
  duration: '30s',
};

const BASE_URL = 'http://localhost:3113';
const LIST_URL = `${BASE_URL}/api/novels?sort=popular`;

export default function () {
  const response = http.get(LIST_URL, {
    headers: { Accept: 'application/json' },
  });

  check(response, {
    'status is 200': (res) => res.status === 200,
  });
}
