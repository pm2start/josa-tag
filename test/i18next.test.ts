import { describe, it, expect, beforeAll } from 'vitest';
import { createInstance, type i18n } from 'i18next';
import { josaPostProcessor } from '../src/i18next';

describe('josaPostProcessor — i18next 통합', () => {
  let i18next: i18n;

  beforeAll(async () => {
    i18next = createInstance();
    await i18next.use(josaPostProcessor).init({
      lng: 'ko',
      postProcess: ['josa'],
      resources: {
        ko: {
          translation: {
            welcome: '{{name}}이(가) 입장했습니다',
            eat: '{{name}}은(는) {{item}}을(를) 먹었다',
            move: '{{city}}(으)로 이동합니다',
            plain: '조사가 없는 문장',
          },
        },
      },
    });
  });

  it('보간값에 맞게 병기 표기를 교정한다', () => {
    expect(i18next.t('welcome', { name: '길동' })).toBe('길동이 입장했습니다');
    expect(i18next.t('welcome', { name: '사과' })).toBe('사과가 입장했습니다');
  });

  it('한 문장에 여러 병기가 있어도 각각 교정한다', () => {
    expect(i18next.t('eat', { name: '길동', item: '사과' })).toBe('길동은 사과를 먹었다');
    expect(i18next.t('eat', { name: '사과', item: '길동' })).toBe('사과는 길동을 먹었다');
  });

  it('(으)로 표기: ㄹ받침 처리 포함', () => {
    expect(i18next.t('move', { city: '서울' })).toBe('서울로 이동합니다');
    expect(i18next.t('move', { city: '부산' })).toBe('부산으로 이동합니다');
  });

  it('병기 표기가 없는 번역은 그대로 둔다', () => {
    expect(i18next.t('plain')).toBe('조사가 없는 문장');
  });

  it('t() 호출별 postProcess 지정으로도 동작한다', async () => {
    const inst = createInstance();
    await inst.use(josaPostProcessor).init({
      lng: 'ko',
      resources: {
        ko: { translation: { welcome: '{{name}}이(가) 입장했습니다' } },
      },
    });
    // init에 postProcess를 안 줘도 호출 시점에 지정할 수 있다
    expect(inst.t('welcome', { name: '길동', postProcess: 'josa' })).toBe(
      '길동이 입장했습니다',
    );
    expect(inst.t('welcome', { name: '길동' })).toBe('길동이(가) 입장했습니다');
  });
});
