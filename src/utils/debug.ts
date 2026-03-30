// TODO) Debug: 디버그 전용 유틸 (배포 환경에서는 반드시 꺼야 함)
// ?) DEBUG_MODE = true 일 때만 모든 디버그 출력이 동작
const DEBUG_MODE = process.env.DEBUG_MODE === 'true';

/**
 * 1) debugLog()
 * 일반 디버그 로그 출력 (console.log)
 * 개발 환경에서 API 흐름/변수 확인에 사용
 */
export const debugLog = (...args: unknown[]) => {
  if (DEBUG_MODE) {
    console.log('[DEBUG]', ...args);
  }
};

/**
 * 2) debugError()
 * 에러 상황을 디버그 모드에서만 출력 (console.error)
 * error-handler.js 내부에서 활용
 */
export const debugError = (...args: unknown[]) => {
  if (DEBUG_MODE) {
    console.error('[DEBUG ERROR]', ...args);
  }
};

/**
 * 3) debugWarn()
 * 경고성 메시지 출력 (console.warn)
 */
export const debugWarn = (...args: unknown[]) => {
  if (DEBUG_MODE) {
    console.warn('[DEBUG WARN]', ...args);
  }
};

/**
 * 4) isDebugMode()
 * 현재 디버그 모드인지 여부를 Boolean으로 반환
 */
export const isDebugMode = () => DEBUG_MODE;
