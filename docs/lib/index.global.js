"use strict";
var josaTag = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default,
    fix: () => fix,
    getBatchim: () => getBatchim,
    hasBatchim: () => hasBatchim,
    josa: () => josa,
    ko: () => ko,
    pick: () => pick
  });
  var PAIRS = [
    ["\uC774", "\uAC00"],
    ["\uC744", "\uB97C"],
    ["\uC740", "\uB294"],
    ["\uACFC", "\uC640"],
    ["\uC544", "\uC57C"],
    ["\uC774\uC5EC", "\uC5EC"],
    ["\uC774\uB791", "\uB791"],
    ["\uC774\uB098", "\uB098"],
    ["\uC774\uB780", "\uB780"],
    ["\uC774\uB4E0", "\uB4E0"],
    ["\uC774\uB4E0\uC9C0", "\uB4E0\uC9C0"],
    ["\uC774\uB4E0\uAC00", "\uB4E0\uAC00"],
    ["\uC774\uB77C\uB3C4", "\uB77C\uB3C4"],
    ["\uC774\uB77C\uC11C", "\uB77C\uC11C"],
    ["\uC774\uB77C\uB294", "\uB77C\uB294"],
    ["\uC774\uB77C\uACE0", "\uB77C\uACE0"],
    ["\uC774\uC57C\uB9D0\uB85C", "\uC57C\uB9D0\uB85C"],
    ["\uC774\uC5D0\uC694", "\uC608\uC694"],
    ["\uC774\uB77C\uBA74", "\uB77C\uBA74"],
    ["\uC774\uBA70", "\uBA70"],
    ["\uC774\uB098\uB9C8", "\uB098\uB9C8"],
    ["\uC774\uC5B4\uC11C", "\uC5EC\uC11C"],
    ["\uC774\uC2DC\uC5EC", "\uC2DC\uC5EC"],
    ["\uC740\uCEE4\uB155", "\uB294\uCEE4\uB155"],
    // (으)로 계열: ㄹ받침이면 받침 없는 쪽('로')을 쓴다
    ["\uC73C\uB85C", "\uB85C", "\uB85C"],
    ["\uC73C\uB85C\uC11C", "\uB85C\uC11C", "\uB85C\uC11C"],
    ["\uC73C\uB85C\uC368", "\uB85C\uC368", "\uB85C\uC368"],
    ["\uC73C\uB85C\uBD80\uD130", "\uB85C\uBD80\uD130", "\uB85C\uBD80\uD130"]
  ];
  var PAIR_INDEX = /* @__PURE__ */ new Map();
  PAIRS.forEach((pair, i) => {
    PAIR_INDEX.set(pair[0], i);
    PAIR_INDEX.set(pair[1], i);
    PAIR_INDEX.set(`${pair[0]}/${pair[1]}`, i);
    PAIR_INDEX.set(`${pair[1]}/${pair[0]}`, i);
  });
  var ALL_FORMS = [...new Set(PAIRS.flatMap((p) => [p[0], p[1]]))].sort(
    (a, b) => b.length - a.length
  );
  var DUAL_INDEX = /* @__PURE__ */ new Map();
  PAIRS.forEach((pair, i) => {
    const [a, b] = pair;
    for (const [x, y] of [
      [a, b],
      [b, a]
    ]) {
      DUAL_INDEX.set(`${x}(${y})`, i);
      DUAL_INDEX.set(`(${x})${y}`, i);
      if (x.endsWith(y)) DUAL_INDEX.set(`(${x.slice(0, -y.length)})${y}`, i);
    }
  });
  var DUAL_FORMS = [...DUAL_INDEX.keys()].sort((a, b) => b.length - a.length);
  var DUAL_RE = new RegExp(
    DUAL_FORMS.map((p) => p.replace(/[()]/g, "\\$&")).join("|"),
    "g"
  );
  var SKIP_TRAILING = /[)\]}>»›”’"'」』〉》.,!?~…\s]+$/;
  var DIGIT_BATCHIM = {
    "0": "other",
    // 영
    "1": "rieul",
    // 일
    "2": "none",
    // 이
    "3": "other",
    // 삼
    "4": "none",
    // 사
    "5": "none",
    // 오
    "6": "other",
    // 육
    "7": "rieul",
    // 칠
    "8": "rieul",
    // 팔
    "9": "none"
    // 구
  };
  var LETTER_BATCHIM = {
    l: "rieul",
    r: "rieul",
    m: "other",
    n: "other"
  };
  function getBatchim(word) {
    const trimmed = word.replace(SKIP_TRAILING, "");
    if (!trimmed) return "unknown";
    const ch = trimmed[trimmed.length - 1];
    const code = ch.charCodeAt(0);
    if (code >= 44032 && code <= 55203) {
      const jong = (code - 44032) % 28;
      if (jong === 0) return "none";
      if (jong === 8) return "rieul";
      return "other";
    }
    if (ch >= "0" && ch <= "9") return DIGIT_BATCHIM[ch];
    if (/[a-zA-Z]/.test(ch)) {
      let target = ch.toLowerCase();
      if (ch === "e" && trimmed.length >= 2) {
        const prev = trimmed[trimmed.length - 2].toLowerCase();
        if (prev === "l" || prev === "m" || prev === "n") target = prev;
      }
      return LETTER_BATCHIM[target] ?? "none";
    }
    return "unknown";
  }
  function hasBatchim(word) {
    const b = getBatchim(word);
    return b === "rieul" || b === "other";
  }
  function select(batchim, pairIdx) {
    const pair = PAIRS[pairIdx];
    const rieulForm = pair.length === 3 ? pair[2] : void 0;
    switch (batchim) {
      case "none":
        return pair[1];
      case "rieul":
        return rieulForm ?? pair[0];
      case "other":
        return pair[0];
      case "unknown":
        return pair[1];
    }
  }
  function pick(word, form) {
    const idx = PAIR_INDEX.get(form);
    if (idx === void 0) {
      throw new Error(`josa-tag: \uC54C \uC218 \uC5C6\uB294 \uC870\uC0AC\uC785\uB2C8\uB2E4: "${form}"`);
    }
    return select(getBatchim(word), idx);
  }
  function josa(word, form) {
    return word + pick(word, form);
  }
  function isBoundary(ch) {
    if (ch === void 0) return true;
    const code = ch.charCodeAt(0);
    if (code >= 44032 && code <= 55203) return false;
    if (code >= 4352 && code <= 4607) return false;
    if (code >= 12592 && code <= 12687) return false;
    return true;
  }
  function ko(strings, ...values) {
    let out = strings[0];
    for (let i = 0; i < values.length; i++) {
      const value = String(values[i]);
      out += value + correctLeadingJosa(value, strings[i + 1]);
    }
    return out;
  }
  function correctLeadingJosa(value, chunk) {
    const matched = ALL_FORMS.find(
      (form) => chunk.startsWith(form) && isBoundary(chunk[form.length])
    );
    if (matched === void 0) return chunk;
    const idx = PAIR_INDEX.get(matched);
    return select(getBatchim(value), idx) + chunk.slice(matched.length);
  }
  var UNRESOLVED_PLACEHOLDER = /\{[^{}]*\}$/;
  function fix(text, values) {
    let out = text;
    if (values !== void 0) {
      const parts = out.split(/\{([^{}]+)\}/);
      out = parts[0];
      for (let i = 1; i < parts.length; i += 2) {
        const key = parts[i];
        const literal = parts[i + 1] ?? "";
        if (key in values) {
          const value = String(values[key]);
          const chunk = DUAL_FORMS.some((d) => literal.startsWith(d)) ? literal : correctLeadingJosa(value, literal);
          out += value + chunk;
        } else {
          out += `{${key}}${literal}`;
        }
      }
    }
    return out.replace(DUAL_RE, (match, offset, str) => {
      const before = str.slice(0, offset);
      if (!before.replace(SKIP_TRAILING, "")) return match;
      if (UNRESOLVED_PLACEHOLDER.test(before)) return match;
      if (!isBoundary(str[offset + match.length])) return match;
      return select(getBatchim(before), DUAL_INDEX.get(match));
    });
  }
  var index_default = josa;
  return __toCommonJS(index_exports);
})();
