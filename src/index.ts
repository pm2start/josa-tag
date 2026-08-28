/**
 * josa-tag — 한국어 조사 자동 선택 라이브러리
 *
 * 마지막 글자의 받침 유무로 조사를 고른다.
 * 한글 음절뿐 아니라 숫자, 영어, 닫는 괄호/따옴표로 끝나는 단어도 처리한다.
 */

/** 받침 판정 결과 */
export type Batchim =
  /** 받침 없음 */
  | 'none'
  /** ㄹ 받침 — (으)로 계열에서 '로'를 쓴다 */
  | 'rieul'
  /** ㄹ 이외의 받침 */
  | 'other'
  /** 판정 불가 (한글/숫자/영어가 아닌 글자로 끝남) */
  | 'unknown';

/**
 * 조사 쌍 목록. [받침 있을 때, 받침 없을 때, ㄹ받침 전용(있으면)]
 * ko 태그의 최장일치 매칭을 위해 여기서 파생 테이블을 만든다.
 */
const PAIRS: ReadonlyArray<readonly [string, string] | readonly [string, string, string]> = [
  ['이', '가'],
  ['을', '를'],
  ['은', '는'],
  ['과', '와'],
  ['아', '야'],
  ['이여', '여'],
  ['이랑', '랑'],
  ['이나', '나'],
  ['이란', '란'],
  ['이든', '든'],
  ['이든지', '든지'],
  ['이든가', '든가'],
  ['이라도', '라도'],
  ['이라서', '라서'],
  ['이라는', '라는'],
  ['이라고', '라고'],
  ['이야말로', '야말로'],
  ['이에요', '예요'],
  ['이라면', '라면'],
  ['이며', '며'],
  ['이나마', '나마'],
  ['이어서', '여서'],
  ['이시여', '시여'],
  ['은커녕', '는커녕'],
  // (으)로 계열: ㄹ받침이면 받침 없는 쪽('로')을 쓴다
  ['으로', '로', '로'],
  ['으로서', '로서', '로서'],
  ['으로써', '로써', '로써'],
  ['으로부터', '로부터', '로부터'],
];

/** '을/를' 또는 '을' 단독 표기 → 해당 쌍 인덱스 */
const PAIR_INDEX = new Map<string, number>();
PAIRS.forEach((pair, i) => {
  PAIR_INDEX.set(pair[0], i);
  PAIR_INDEX.set(pair[1], i);
  PAIR_INDEX.set(`${pair[0]}/${pair[1]}`, i);
  PAIR_INDEX.set(`${pair[1]}/${pair[0]}`, i);
});

/** ko 태그 최장일치용: 조사 표기를 길이 내림차순으로 정렬 */
const ALL_FORMS = [...new Set(PAIRS.flatMap((p) => [p[0], p[1]]))].sort(
  (a, b) => b.length - a.length,
);

/**
 * fix()용 병기 표기 테이블: '이(가)', '(이)가', '(으)로' 같은 표기 → 쌍 인덱스.
 * 한쪽이 다른 쪽의 접미인 경우('으로'/'로', '이랑'/'랑')는 차이만 괄호에 넣는
 * '(으)로' 식 표기도 만든다.
 */
const DUAL_INDEX = new Map<string, number>();
PAIRS.forEach((pair, i) => {
  const [a, b] = pair;
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    DUAL_INDEX.set(`${x}(${y})`, i);
    DUAL_INDEX.set(`(${x})${y}`, i);
    if (x.endsWith(y)) DUAL_INDEX.set(`(${x.slice(0, -y.length)})${y}`, i);
  }
});

/** 병기 표기 목록, 길이 내림차순 (최장일치) */
const DUAL_FORMS = [...DUAL_INDEX.keys()].sort((a, b) => b.length - a.length);

const DUAL_RE = new RegExp(
  DUAL_FORMS.map((p) => p.replace(/[()]/g, '\\$&')).join('|'),
  'g',
);

/** 단어 끝의 닫는 괄호/따옴표 등은 건너뛰고 판정한다 */
const SKIP_TRAILING = /[)\]}>»›”’"'」』〉》.,!?~…\s]+$/;

/** 숫자 → 한국어 독음 기준 받침 (0영 1일 2이 3삼 4사 5오 6육 7칠 8팔 9구) */
const DIGIT_BATCHIM: Record<string, Batchim> = {
  '0': 'other', // 영
  '1': 'rieul', // 일
  '2': 'none', // 이
  '3': 'other', // 삼
  '4': 'none', // 사
  '5': 'none', // 오
  '6': 'other', // 육
  '7': 'rieul', // 칠
  '8': 'rieul', // 팔
  '9': 'none', // 구
};

/** 영문자 → 알파벳 이름의 독음 기준 받침 (L엘 M엠 N엔 R알) */
const LETTER_BATCHIM: Record<string, Batchim> = {
  l: 'rieul',
  r: 'rieul',
  m: 'other',
  n: 'other',
};

/**
 * 단어의 마지막 유효 글자를 기준으로 받침을 판정한다.
 *
 * @example
 * getBatchim('사과')   // 'none'
 * getBatchim('서울')   // 'rieul'
 * getBatchim('길동')   // 'other'
 * getBatchim('레벨 3') // 'other'  (삼)
 * getBatchim('Google') // 'rieul'  (엘)
 * getBatchim('철수(님)') // 'other' (괄호 무시 → 님)
 */
export function getBatchim(word: string): Batchim {
  const trimmed = word.replace(SKIP_TRAILING, '');
  if (!trimmed) return 'unknown';

  const ch = trimmed[trimmed.length - 1];
  const code = ch.charCodeAt(0);

  // 한글 음절 (가 ~ 힣)
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    if (jong === 0) return 'none';
    if (jong === 8) return 'rieul'; // ㄹ
    return 'other';
  }

  // 숫자
  if (ch >= '0' && ch <= '9') return DIGIT_BATCHIM[ch];

  // 영문자 — 마지막 글자의 알파벳 독음 기준 (L엘 M엠 N엔 R알)
  // 단, 소문자 묵음 e로 끝나고 그 앞이 l/m/n이면 그 자음 기준 (Google→글, game→임, phone→폰)
  // 대문자 E는 약어/전체대문자(README, CODE)일 가능성이 높아 묵음 처리하지 않는다
  if (/[a-zA-Z]/.test(ch)) {
    let target = ch.toLowerCase();
    if (ch === 'e' && trimmed.length >= 2) {
      const prev = trimmed[trimmed.length - 2].toLowerCase();
      if (prev === 'l' || prev === 'm' || prev === 'n') target = prev;
    }
    return LETTER_BATCHIM[target] ?? 'none';
  }

  return 'unknown';
}

/** 받침 유무만 boolean으로 */
export function hasBatchim(word: string): boolean {
  const b = getBatchim(word);
  return b === 'rieul' || b === 'other';
}

function select(batchim: Batchim, pairIdx: number): string {
  const pair = PAIRS[pairIdx];
  const rieulForm = pair.length === 3 ? pair[2] : undefined;

  switch (batchim) {
    case 'none':
      return pair[1];
    case 'rieul':
      return rieulForm ?? pair[0];
    case 'other':
      return pair[0];
    case 'unknown':
      // 판정 불가 시 받침 없는 형태를 기본값으로 쓴다 (외래 기호 등)
      return pair[1];
  }
}

/**
 * 단어에 맞는 조사만 돌려준다.
 *
 * @param word 단어
 * @param form 조사 표기 — '을', '를', '을/를' 모두 허용
 * @example
 * pick('사과', '을/를') // '를'
 * pick('서울', '으로')  // '로'
 */
export function pick(word: string, form: string): string {
  const idx = PAIR_INDEX.get(form);
  if (idx === undefined) {
    throw new Error(`josa-tag: 알 수 없는 조사입니다: "${form}"`);
  }
  return select(getBatchim(word), idx);
}

/**
 * 단어 + 알맞은 조사를 붙여 돌려준다.
 *
 * @example
 * josa('사과', '을/를') // '사과를'
 * josa('길동', '이')    // '길동이'
 * josa('서울', '으로')  // '서울로'
 */
export function josa(word: string, form: string): string {
  return word + pick(word, form);
}

/** 조사 뒤에 한글이 바로 이어지면 조사가 아니라 단어의 일부로 본다 (예: "은행", "이다") */
function isBoundary(ch: string | undefined): boolean {
  if (ch === undefined) return true;
  const code = ch.charCodeAt(0);
  // 한글 음절/자모가 이어지면 경계가 아니다
  if (code >= 0xac00 && code <= 0xd7a3) return false;
  if (code >= 0x1100 && code <= 0x11ff) return false;
  if (code >= 0x3130 && code <= 0x318f) return false;
  return true;
}

/**
 * 템플릿 태그 — 보간값 바로 뒤의 조사를 자동으로 교정한다.
 * 아무 형태나 쓰면 된다: 을/를 어느 쪽을 써도 알아서 맞춘다.
 *
 * @example
 * const name = '길동', item = '사과';
 * ko`${name}이 ${item}을 먹었다` // '길동이 사과를 먹었다'
 * ko`${item}은 ${name}가 샀다`   // '사과는 길동이 샀다'
 *
 * 조사 뒤에 한글이 바로 붙으면 건드리지 않는다:
 * ko`${name}이다`               // '길동이다' (그대로)
 */
export function ko(strings: TemplateStringsArray, ...values: unknown[]): string {
  let out = strings[0];

  for (let i = 0; i < values.length; i++) {
    const value = String(values[i]);
    out += value + correctLeadingJosa(value, strings[i + 1]);
  }

  return out;
}

/** chunk 맨 앞에 조사가 오면 value의 받침에 맞게 교정해서 돌려준다 */
function correctLeadingJosa(value: string, chunk: string): string {
  const matched = ALL_FORMS.find(
    (form) => chunk.startsWith(form) && isBoundary(chunk[form.length]),
  );
  if (matched === undefined) return chunk;

  const idx = PAIR_INDEX.get(matched)!;
  return select(getBatchim(value), idx) + chunk.slice(matched.length);
}

/** 값이 채워지지 않은 {placeholder} 뒤의 병기 표기는 건드리지 않는다 */
const UNRESOLVED_PLACEHOLDER = /\{[^{}]*\}$/;

/**
 * 문자열 속 병기 표기('이(가)', '을(를)', '(으)로' …)를 앞 단어에 맞게 교정한다.
 * values를 주면 {key} 플레이스홀더를 채운 뒤, 그 자리 뒤의 조사도 교정한다
 * (병기 표기가 아닌 단독 조사도 ko 태그처럼 맞춰준다).
 *
 * 기존 메시지 카탈로그를 그대로 살리는 용도다:
 *
 * @example
 * fix('철수이(가) 사과을(를) 먹었다');            // '철수가 사과를 먹었다'
 * fix('서울(으)로 간다');                          // '서울로 간다'
 * fix('{name}이(가) 입장했습니다', { name: '길동' }); // '길동이 입장했습니다'
 * fix('{name}은 어디에', { name: '사과' });        // '사과는 어디에'
 */
export function fix(text: string, values?: Record<string, unknown>): string {
  let out = text;

  if (values !== undefined) {
    // split의 캡처 그룹: 짝수 인덱스 = 리터럴, 홀수 인덱스 = 플레이스홀더 키
    const parts = out.split(/\{([^{}]+)\}/);
    out = parts[0];
    for (let i = 1; i < parts.length; i += 2) {
      const key = parts[i];
      const literal = parts[i + 1] ?? '';
      if (key in values) {
        const value = String(values[key]);
        // 병기 표기('이(가)' 등)로 시작하면 아래 병기 교정 패스에 맡긴다
        const chunk = DUAL_FORMS.some((d) => literal.startsWith(d))
          ? literal
          : correctLeadingJosa(value, literal);
        out += value + chunk;
      } else {
        out += `{${key}}${literal}`;
      }
    }
  }

  return out.replace(DUAL_RE, (match, offset: number, str: string) => {
    const before = str.slice(0, offset);
    // 앞에 판정할 단어가 없거나, 채워지지 않은 플레이스홀더 뒤면 그대로 둔다
    if (!before.replace(SKIP_TRAILING, '')) return match;
    if (UNRESOLVED_PLACEHOLDER.test(before)) return match;
    // 뒤에 한글이 바로 이어지면 조사 표기가 아니라고 본다
    if (!isBoundary(str[offset + match.length])) return match;

    return select(getBatchim(before), DUAL_INDEX.get(match)!);
  });
}

export default josa;
