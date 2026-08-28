# josa-tag

> 한국어 조사, 이제 아무거나 쓰세요. 알아서 맞춰드립니다.
>
> Korean particles (josa), auto-corrected — with a template literal tag.

[![npm](https://img.shields.io/npm/v/josa-tag)](https://www.npmjs.com/package/josa-tag)
[![CI](https://github.com/pm2start/josa-tag/actions/workflows/ci.yml/badge.svg)](https://github.com/pm2start/josa-tag/actions)
[![license](https://img.shields.io/npm/l/josa-tag)](./LICENSE)

```ts
import { ko } from "josa-tag";

const name = "길동";
const item = "사과";

ko`${name}이 ${item}을 먹었다`;
// → '길동이 사과를 먹었다'

ko`${item}은 ${name}가 샀다`;
// → '사과는 길동이 샀다'   ← 틀리게 써도 고쳐준다
```

## Why

`` `${name}이(가) 로그인했습니다` `` — 이런 메시지, 그만 보고 싶지 않으세요?

동적으로 들어오는 단어 뒤의 조사는 받침에 따라 달라집니다. `josa-tag`는 템플릿 리터럴 태그 하나로 이걸 해결합니다. **어느 쪽 조사를 쓰든 상관없습니다** — 받침을 보고 알아서 교정합니다.

- **기존 문자열도 살립니다** — `fix("철수이(가) 왔다")` → `"철수가 왔다"`. 이미 깔려있는 `이(가)` 병기 메시지를 그대로 교정
- **Zero dependencies** — 코어는 받침 계산 한 줄 `(code - 0xAC00) % 28`
- **ㄹ받침 + (으)로**: `서울로` ✅ `서울으로` ❌
- **숫자로 끝나도**: `레벨 3이`, `아이폰 17은` (독음 기준)
- **영어로 끝나도**: `Google을`, `Java를`, `iPhone은` (묵음 e 처리 포함)
- **괄호/따옴표 무시**: `철수(님)이` — 닫는 괄호를 건너뛰고 판정
- **i18next 플러그인 내장**: `i18next.use(josaPostProcessor)` 한 줄로 번역 JSON 자동 교정
- TypeScript, ESM + CJS

**[🕹️ 플레이그라운드에서 바로 써보기](https://pm2start.github.io/josa-tag/)**

## Install

```sh
npm install josa-tag
```

## Usage

### `ko` — 템플릿 태그 (추천)

보간값(`${}`) 바로 뒤에 오는 조사를 자동으로 교정합니다.

```ts
import { ko } from "josa-tag";

ko`${user}은 ${city}로 이사했다`;
// user='길동', city='서울' → '길동은 서울로 이사했다'
// user='유나', city='부산' → '유나는 부산으로 이사했다'
```

조사 뒤에 한글이 바로 이어지면 조사가 아니라고 보고 건드리지 않습니다:

```ts
ko`${name}이다`; // '길동이다' — 그대로 (서술격 조사)
ko`${x}은행`; // 'X은행' — 그대로
```

### `fix` — 기존 문자열의 병기 표기 교정

새로 쓰는 코드가 아니라 **이미 존재하는 메시지**를 고치고 싶을 때 씁니다. `이(가)`, `을(를)`, `(으)로` 같은 병기 표기를 찾아 앞 단어에 맞게 바꿔줍니다.

```ts
import { fix } from "josa-tag";

fix("철수이(가) 사과을(를) 먹었다"); // '철수가 사과를 먹었다'
fix("서울(으)로 간다"); // '서울로 간다'
```

`{key}` 플레이스홀더가 있는 메시지 카탈로그도 그대로 씁니다. 값을 채운 뒤 병기 표기는 물론, 단독 조사도 교정합니다:

```ts
// i18n JSON에 이런 문자열이 있다면
// { "welcome": "{name}이(가) 입장했습니다" }

fix("{name}이(가) 입장했습니다", { name: "길동" }); // '길동이 입장했습니다'
fix("{name}은 어디에", { name: "사과" }); // '사과는 어디에' — 단독 조사도 교정
fix("{name}이(가) 입장했습니다"); // 값이 없으면 그대로 보존
```

지원 표기: `이(가)` `가(이)` `(이)가` `을(를)` `은(는)` `과(와)` `(으)로` `(이)랑` `(이)나` … (아래 [지원 조사](#지원-조사)의 모든 쌍)

### i18next 플러그인

번역 JSON은 그대로 두고, 포스트프로세서 한 줄만 끼우면 됩니다. i18next가 `{{name}}` 보간을 끝낸 결과에서 병기 표기를 교정합니다.

```jsonc
// ko/translation.json — 지금 쓰던 그대로
{ "welcome": "{{name}}이(가) 입장했습니다" }
```

```ts
import i18next from "i18next";
import { josaPostProcessor } from "josa-tag/i18next";

i18next.use(josaPostProcessor).init({ postProcess: ["josa"] });

i18next.t("welcome", { name: "길동" }); // '길동이 입장했습니다'
i18next.t("welcome", { name: "사과" }); // '사과가 입장했습니다'
```

전역 대신 호출별로 `t('welcome', { name, postProcess: 'josa' })`로 켤 수도 있습니다. 플러그인은 i18next에 의존하지 않는 순수 객체라 여전히 zero dependencies입니다.

### `josa` / `pick` — 함수형

```ts
import { josa, pick } from "josa-tag";

josa("사과", "을/를"); // '사과를'
josa("길동", "이"); // '길동이'  ← 한쪽만 써도 됨
josa("서울", "으로"); // '서울로'

pick("길동", "은/는"); // '은'  ← 조사만
```

### `hasBatchim` / `getBatchim` — 저수준 API

```ts
import { hasBatchim, getBatchim } from "josa-tag";

hasBatchim("길동"); // true
getBatchim("서울"); // 'rieul'  ('none' | 'rieul' | 'other' | 'unknown')
```

## 지원 조사

이/가 · 을/를 · 은/는 · 과/와 · 아/야 · 이여/여 · 이랑/랑 · 이나/나 · 이란/란 · 이든/든 · 이든지/든지 · 이든가/든가 · 이라도/라도 · 이라서/라서 · 이라는/라는 · 이라고/라고 · 이라면/라면 · 이며/며 · 이나마/나마 · 이어서/여서 · 이시여/시여 · 은커녕/는커녕 · 이야말로/야말로 · 이에요/예요 · 으로/로 · 으로서/로서 · 으로써/로써 · 으로부터/로부터

## 판정 규칙

| 끝 글자 | 규칙                                                      | 예                   |
| ------- | --------------------------------------------------------- | -------------------- |
| 한글    | `(code - 0xAC00) % 28` 받침 인덱스                        | 사과→없음, 서울→ㄹ   |
| 숫자    | 독음 기준 (0영 1일 2이 3삼 …)                             | `레벨 3이`           |
| 영어    | 마지막 글자 독음 (l엘 m엠 n엔 r알), 묵음 e는 앞 자음 기준 | `Google을`, `game이` |
| 그 외   | 받침 없음으로 처리                                        | `★가`                |

숫자·영어 판정은 휴리스틱입니다. 완벽한 발음 판정은 불가능하므로, 흔한 케이스를 정확히 맞추는 데 집중했습니다.

---

## English

Korean particles (조사) change form depending on whether the preceding word ends in a final consonant (받침). This library picks the right one — including for words ending in digits, Latin letters, or closing brackets — and ships a template literal tag so you can write either form and have it corrected automatically.

```ts
import { ko, josa, fix } from "josa-tag";

josa("Seoul", "으로"); // 'Seoul로'
ko`${name}이 로그인했습니다`; // works for any name
fix("{name}이(가) 입장", { name }); // fixes existing "dual notation" message catalogs
```

Zero dependencies, TypeScript, ESM + CJS, Node ≥ 18.

## License

MIT
