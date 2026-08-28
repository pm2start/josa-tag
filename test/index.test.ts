import { describe, it, expect } from 'vitest';
import { josa, pick, ko, fix, getBatchim, hasBatchim } from '../src/index';

describe('getBatchim', () => {
  it('한글 음절의 받침을 판정한다', () => {
    expect(getBatchim('사과')).toBe('none');
    expect(getBatchim('길동')).toBe('other');
    expect(getBatchim('서울')).toBe('rieul');
    expect(getBatchim('달')).toBe('rieul');
  });

  it('숫자는 독음 기준으로 판정한다', () => {
    expect(getBatchim('레벨 3')).toBe('other'); // 삼
    expect(getBatchim('버전 2')).toBe('none'); // 이
    expect(getBatchim('1')).toBe('rieul'); // 일
    expect(getBatchim('0')).toBe('other'); // 영
    expect(getBatchim('7')).toBe('rieul'); // 칠
    expect(getBatchim('9')).toBe('none'); // 구
  });

  it('영어는 마지막 알파벳 이름 기준으로 판정한다', () => {
    expect(getBatchim('Google')).toBe('rieul'); // 구글
    expect(getBatchim('vim')).toBe('other'); // 빔
    expect(getBatchim('json')).toBe('other'); // 제이슨
    expect(getBatchim('Java')).toBe('none'); // 자바
    expect(getBatchim('C')).toBe('none'); // 시
    expect(getBatchim('game')).toBe('other'); // 게임 (묵음 e)
    expect(getBatchim('phone')).toBe('other'); // 폰 (묵음 e)
    expect(getBatchim('fire')).toBe('none'); // 파이어
    expect(getBatchim('README')).toBe('none'); // 리드미 — 대문자 E는 묵음 처리 안 함
    expect(getBatchim('CODE')).toBe('none'); // 코드
  });

  it('닫는 괄호/따옴표/문장부호는 건너뛴다', () => {
    expect(getBatchim('철수(님)')).toBe('other'); // 님
    expect(getBatchim('"사과"')).toBe('none');
    expect(getBatchim('서울!')).toBe('rieul');
    expect(getBatchim('『겨울』')).toBe('rieul');
  });

  it('판정 불가 문자는 unknown', () => {
    expect(getBatchim('★')).toBe('unknown');
    expect(getBatchim('')).toBe('unknown');
  });

  it('hasBatchim은 boolean을 준다', () => {
    expect(hasBatchim('길동')).toBe(true);
    expect(hasBatchim('사과')).toBe(false);
    expect(hasBatchim('서울')).toBe(true);
  });
});

describe('pick / josa', () => {
  it('기본 조사 쌍을 고른다', () => {
    expect(josa('사과', '을/를')).toBe('사과를');
    expect(josa('길동', '을/를')).toBe('길동을');
    expect(josa('사과', '이/가')).toBe('사과가');
    expect(josa('길동', '이/가')).toBe('길동이');
    expect(josa('사과', '은/는')).toBe('사과는');
    expect(josa('길동', '은/는')).toBe('길동은');
    expect(josa('사과', '과/와')).toBe('사과와');
    expect(josa('길동', '과/와')).toBe('길동과');
  });

  it('한쪽 표기만 줘도 된다', () => {
    expect(josa('사과', '을')).toBe('사과를');
    expect(josa('사과', '를')).toBe('사과를');
    expect(josa('길동', '가')).toBe('길동이');
    expect(pick('길동', '는')).toBe('은');
  });

  it('(으)로 계열: ㄹ받침이면 "로"', () => {
    expect(josa('서울', '으로')).toBe('서울로');
    expect(josa('부산', '으로')).toBe('부산으로');
    expect(josa('학교', '으로')).toBe('학교로');
    expect(josa('서울', '으로부터')).toBe('서울로부터');
    expect(josa('현금', '으로써')).toBe('현금으로써');
  });

  it('긴 조사도 처리한다', () => {
    expect(josa('사과', '이라도')).toBe('사과라도');
    expect(josa('길동', '이라도')).toBe('길동이라도');
    expect(josa('사과', '이에요')).toBe('사과예요');
    expect(josa('길동', '이에요')).toBe('길동이에요');
    expect(josa('노력', '이야말로')).toBe('노력이야말로');
  });

  it('추가 조사: 이라면/이며/이나마/이어서/은커녕', () => {
    expect(josa('개발자', '이라면')).toBe('개발자라면');
    expect(josa('학생', '이라면')).toBe('학생이라면');
    expect(josa('시인', '이며')).toBe('시인이며');
    expect(josa('학자', '이며')).toBe('학자며');
    expect(josa('조금', '이나마')).toBe('조금이나마');
    expect(josa('잠시', '이나마')).toBe('잠시나마');
    expect(josa('사슴', '이어서')).toBe('사슴이어서');
    expect(josa('호랑이', '이어서')).toBe('호랑이여서');
    expect(josa('물', '은커녕')).toBe('물은커녕');
    expect(josa('커피', '은커녕')).toBe('커피는커녕');
    expect(josa('하늘', '이시여')).toBe('하늘이시여');
    expect(josa('부처', '이시여')).toBe('부처시여');
  });

  it('호격 조사', () => {
    expect(josa('길동', '아/야')).toBe('길동아');
    expect(josa('철수', '아/야')).toBe('철수야');
  });

  it('숫자/영어로 끝나는 단어', () => {
    expect(josa('레벨 3', '이/가')).toBe('레벨 3이');
    expect(josa('아이폰 17', '은/는')).toBe('아이폰 17은');
    expect(josa('Google', '을/를')).toBe('Google을');
    expect(josa('Java', '을/를')).toBe('Java를');
  });

  it('모르는 조사는 에러', () => {
    expect(() => josa('사과', '멍멍')).toThrow();
  });
});

describe('ko 템플릿 태그', () => {
  it('보간값 뒤의 조사를 자동 교정한다', () => {
    const name = '길동';
    const item = '사과';
    expect(ko`${name}이 ${item}을 먹었다`).toBe('길동이 사과를 먹었다');
  });

  it('반대로 써도 맞춰준다', () => {
    const name = '길동';
    const item = '사과';
    expect(ko`${item}은 ${name}가 샀다`).toBe('사과는 길동이 샀다');
  });

  it('긴 조사를 최장일치로 잡는다', () => {
    const a = '사과';
    expect(ko`${a}이라도 먹자`).toBe('사과라도 먹자');
    const b = '길동';
    expect(ko`${b}으로부터 온 편지`).toBe('길동으로부터 온 편지');
  });

  it('(으)로 + ㄹ받침', () => {
    const city = '서울';
    expect(ko`${city}으로 가자`).toBe('서울로 가자');
    const city2 = '부산';
    expect(ko`${city2}로 가자`).toBe('부산으로 가자');
  });

  it('조사 뒤에 한글이 바로 붙으면 건드리지 않는다', () => {
    const name = '길동';
    expect(ko`${name}이다`).toBe('길동이다');
    const bank = 'X';
    expect(ko`${bank}은행`).toBe('X은행');
  });

  it('조사가 없는 보간은 그대로 둔다', () => {
    const n = 42;
    expect(ko`정답은 ${n} 입니다`).toBe('정답은 42 입니다');
  });

  it('문장 끝 조사도 처리한다', () => {
    const name = '철수';
    expect(ko`범인은 ${name}야`).toBe('범인은 철수야');
  });

  it('숫자/영어 보간', () => {
    const level = 3;
    expect(ko`${level}이 최고 레벨이다`).toBe('3이 최고 레벨이다');
    const tool = 'Google';
    expect(ko`${tool}을 검색했다`).toBe('Google을 검색했다');
  });
});

describe('fix — 병기 표기 교정', () => {
  it('이(가)/을(를) 병기를 앞 단어에 맞게 교정한다', () => {
    expect(fix('철수이(가) 사과을(를) 먹었다')).toBe('철수가 사과를 먹었다');
    expect(fix('길동이(가) 입장했습니다')).toBe('길동이 입장했습니다');
    expect(fix('사과은(는) 맛있다')).toBe('사과는 맛있다');
  });

  it('반대 순서 병기도 교정한다', () => {
    expect(fix('철수가(이) 왔다')).toBe('철수가 왔다');
    expect(fix('길동를(을) 봤다')).toBe('길동을 봤다');
  });

  it('(이)가 식 표기도 교정한다', () => {
    expect(fix('철수(이)가 왔다')).toBe('철수가 왔다');
    expect(fix('길동(이)가 왔다')).toBe('길동이 왔다');
  });

  it('(으)로 표기: ㄹ받침 처리 포함', () => {
    expect(fix('서울(으)로 간다')).toBe('서울로 간다');
    expect(fix('부산(으)로 간다')).toBe('부산으로 간다');
    expect(fix('학교(으)로 간다')).toBe('학교로 간다');
  });

  it('(이)랑 같은 접미 표기도 교정한다', () => {
    expect(fix('물(이)랑 커피')).toBe('물이랑 커피');
    expect(fix('커피(이)랑 물')).toBe('커피랑 물');
  });

  it('숫자/영어/괄호 단어 뒤에서도 동작한다', () => {
    expect(fix('레벨 3이(가) 열렸다')).toBe('레벨 3이 열렸다');
    expect(fix('Google을(를) 검색했다')).toBe('Google을 검색했다');
    expect(fix('철수(님)이(가) 입장')).toBe('철수(님)이 입장');
  });

  it('병기가 여러 개여도 각각 교정한다', () => {
    expect(fix('길동은(는) 사과을(를) 서울(으)로 보냈다')).toBe(
      '길동은 사과를 서울로 보냈다',
    );
  });

  it('앞에 단어가 없으면 그대로 둔다', () => {
    expect(fix('이(가) 조사는 어렵다')).toBe('이(가) 조사는 어렵다');
  });

  it('병기 표기가 없는 문장은 그대로', () => {
    expect(fix('그냥 평범한 문장이다')).toBe('그냥 평범한 문장이다');
  });

  it('values로 {key} 플레이스홀더를 채우고 교정한다', () => {
    expect(fix('{name}이(가) {item}을(를) 먹었다', { name: '길동', item: '사과' })).toBe(
      '길동이 사과를 먹었다',
    );
    expect(fix('{name}이(가) 입장', { name: '사과' })).toBe('사과가 입장');
  });

  it('플레이스홀더 뒤의 단독 조사도 ko처럼 교정한다', () => {
    expect(fix('{name}은 어디에', { name: '사과' })).toBe('사과는 어디에');
    expect(fix('{city}로 가자', { city: '부산' })).toBe('부산으로 가자');
  });

  it('값이 없는 플레이스홀더는 건드리지 않는다', () => {
    expect(fix('{name}이(가) 입장', {})).toBe('{name}이(가) 입장');
    expect(fix('{a}은 {b}이(가) 좋다', { b: '길동' })).toBe('{a}은 길동이 좋다');
  });

  it('values 없이 호출하면 플레이스홀더 뒤 병기는 보존한다', () => {
    expect(fix('{name}이(가) 입장했습니다')).toBe('{name}이(가) 입장했습니다');
  });

  it('병기 뒤에 한글이 바로 붙으면 건드리지 않는다', () => {
    expect(fix('철수이(가)는')).toBe('철수이(가)는');
  });
});
