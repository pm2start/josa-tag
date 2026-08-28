// 전수 검사 + 실전 예문 배터리
// 1) 한글 음절 11,172자 전체에 대해 이/가, 을/를, 으로 선택이 받침 규칙과 일치하는지 전수 확인
// 2) 실전 단어 목록으로 기대값 대조
import { josa, pick, ko, getBatchim } from '../dist/index.js';

let fail = 0;
const bad = [];

// ---- 1) 한글 전수 검사 (가 ~ 힣, 11172자) ----
for (let code = 0xac00; code <= 0xd7a3; code++) {
  const ch = String.fromCharCode(code);
  const jong = (code - 0xac00) % 28;

  const expIga = jong === 0 ? '가' : '이';
  const expEulReul = jong === 0 ? '를' : '을';
  const expRo = jong === 0 || jong === 8 ? '로' : '으로';

  if (pick(ch, '이/가') !== expIga) { fail++; bad.push([ch, '이/가', pick(ch, '이/가'), expIga]); }
  if (pick(ch, '을/를') !== expEulReul) { fail++; bad.push([ch, '을/를', pick(ch, '을/를'), expEulReul]); }
  if (pick(ch, '으로') !== expRo) { fail++; bad.push([ch, '으로', pick(ch, '으로'), expRo]); }
}
console.log(`[1] 한글 11,172자 × 3개 조사 전수 검사: ${fail === 0 ? '전부 통과 ✅' : `${fail}건 실패 ❌`}`);
if (bad.length) console.log(bad.slice(0, 10));

// ---- 2) 실전 예문 배터리 ----
const cases = [
  // [단어, 조사, 기대값]
  ['길동', '이/가', '길동이'], ['나비', '이/가', '나비가'],
  ['무지개게임즈', '은/는', '무지개게임즈는'], ['텔레비전', '을/를', '텔레비전을'],
  ['수박', '이/가', '수박이'], ['포도', '은/는', '포도는'],
  ['서울', '으로', '서울로'], ['일본', '으로', '일본으로'], ['도쿄', '으로', '도쿄로'],
  ['하늘', '을/를', '하늘을'], ['바다', '을/를', '바다를'],
  ['형', '아/야', '형아'], ['누나', '아/야', '누나야'],
  ['커피', '이나', '커피나'], ['물', '이나', '물이나'],
  ['개발자', '이라면', '개발자라면'], ['학생', '이라면', '학생이라면'],
  ['멍멍', '왈왈', null], // 미지원 조사 → throw 기대
  ['사장님', '과/와', '사장님과'], ['директор', '이/가', 'директор가'], // unknown → 받침 없음 처리
  ['Node.js', '은/는', 'Node.js는'], // 마지막 유효문자 s → none... 실제 발음 '제이에스' → 없음 ✅
  ['npm', '이/가', 'npm이'], ['GitHub', '을/를', 'GitHub를'], // 깃허브 → 브 → 받침 없음
  ['README', '을/를', 'README를'],
  ['레벨 10', '이/가', '레벨 10이'], ['챕터 5', '은/는', '챕터 5는'],
  ['2026', '이/가', '2026이'], ['84', '이/가', '84가'],
  ['"바나나"', '을/를', '"바나나"를'], ['〈테트리스〉', '은/는', '〈테트리스〉는'],
];

let fail2 = 0;
for (const [word, form, expected] of cases) {
  if (expected === null) {
    try { josa(word, form); console.log(`❌ ${word}+${form}: throw 기대했는데 통과함`); fail2++; }
    catch { /* ok */ }
    continue;
  }
  const got = josa(word, form);
  const mark = got === expected ? '✅' : '❌';
  if (got !== expected) fail2++;
  console.log(`${mark} josa('${word}', '${form}') = ${got}${got !== expected ? ` (기대: ${expected})` : ''}`);
}
console.log(`[2] 실전 배터리: ${fail2 === 0 ? '전부 통과 ✅' : `${fail2}건 실패 ❌`}`);

// ---- 3) ko 태그 실전 문장 ----
const name = '길동', game = '테트리스', city = '서울', tool = 'Google', n = 3;
const sents = [
  [ko`${name}이 ${game}를 출시했다`, '길동이 테트리스를 출시했다'],
  [ko`${city}로 출장을 간다`, '서울로 출장을 간다'],
  [ko`${tool}에서 ${name}을 검색하면 ${game}가 나온다`, 'Google에서 길동을 검색하면 테트리스가 나온다'],
  [ko`${n}은 행운의 숫자다`, '3은 행운의 숫자다'],
  [ko`${name}이다`, '길동이다'],
  [ko`${name}입니다`, '길동입니다'],
];
let fail3 = 0;
for (const [got, expected] of sents) {
  const mark = got === expected ? '✅' : '❌';
  if (got !== expected) fail3++;
  console.log(`${mark} ${got}${got !== expected ? ` (기대: ${expected})` : ''}`);
}
console.log(`[3] ko 태그 문장: ${fail3 === 0 ? '전부 통과 ✅' : `${fail3}건 실패 ❌`}`);

process.exit(fail + fail2 + fail3 > 0 ? 1 : 0);
