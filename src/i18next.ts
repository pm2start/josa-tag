/**
 * i18next 포스트프로세서 — 번역 결과의 병기 표기('이(가)' 등)를 자동 교정한다.
 *
 * i18next는 보간({{name}} 치환)을 끝낸 문자열을 포스트프로세서에 넘기므로,
 * 번역 파일에는 병기 표기로 적어두면 된다:
 *
 *   { "welcome": "{{name}}이(가) 입장했습니다" }
 *
 * @example
 * import i18next from 'i18next';
 * import { josaPostProcessor } from 'josa-tag/i18next';
 *
 * i18next.use(josaPostProcessor).init({ postProcess: ['josa'] });
 * i18next.t('welcome', { name: '길동' }); // '길동이 입장했습니다'
 */
import { fix } from './index';

/**
 * i18next의 PostProcessorModule과 구조적으로 호환되는 최소 형태.
 * i18next에 타입 의존을 만들지 않으려고 직접 선언한다.
 */
export interface JosaPostProcessor {
  type: 'postProcessor';
  name: string;
  process(value: string, key: string | string[], options: object, translator: unknown): string;
}

export const josaPostProcessor: JosaPostProcessor = {
  type: 'postProcessor',
  name: 'josa',
  process(value) {
    return fix(value);
  },
};

export default josaPostProcessor;
