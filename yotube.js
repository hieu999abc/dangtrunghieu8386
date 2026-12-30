/**
 * YouTube Enhance Proxy Script (http-response)
 *
 * Giải mã, chỉnh sửa và đóng gói lại payload Protobuf nhị phân từ YouTube InnerTube API
 * (youtubei.googleapis.com): chặn quảng cáo Feed/Search/Next/Player/Shorts, bật PiP,
 * phát trong nền, dịch phụ đề, dịch lời bài hát YouTube Music, ẩn tab điều hướng và mở menu cài đặt nền.
 *
 * @author dth2927
 * @updated 2026-12-29
 * @supported Shadowrocket, Surge, Loon, Quantumult X
 */
(() => {
  "use strict";

  // ==========================================================================
  // 1. GENERAL CONFIG & CONSTANTS
  // ==========================================================================

  const STORAGE_KEY = "YouTubeAdvertiseInfo";
  const STORAGE_VERSION = "1.0";

  const DEFAULT_ARGUMENTS = {
    lyricLang: "off",
    captionLang: "off",
    blockUpload: true,
    blockImmersive: true,
    blockShorts: false,
    debug: false
  };

  const DEFAULT_BLACK_EML = ["inline_injection_entrypoint_layout.eml"];

  // ASCII bytes of "pagead" used to detect ad payloads inside unknown protobuf fields
  const AD_SIGNATURE_BYTES = [112, 97, 103, 101, 97, 100];
  const MIN_AD_BUFFER_SIZE = 1000;

  // Match Shorts EML layouts to remove Shorts shelves/cards while preserving "shorts_pivot_item"
  const SHORTS_EML_REGEX = /shorts(?!_pivot_item)/;

  const GUIDE_BLOCK_IDS = {
    PREMIUM: "SPunlimited",
    UPLOAD: "FEuploads",
    IMMERSIVE: "FEmusic_immersive",
    SHORTS: "FEshorts"
  };

  // YouTube InnerTube IconType enum mappings for topbar header logo replacement
  const LOGO_ICON_MAP = {
    158: 537,   // YOUTUBE_LOGO -> YOUTUBE_PREMIUM_LOGO
    1144: 1146, // YOUTUBE_LOGO_CAIRO_PLACEHOLDER -> YOUTUBE_PREMIUM_LOGO_CAIRO_PLACEHOLDER
    1145: 1147  // YOUTUBE_LOGO_CAIRO_PLACEHOLDER_DARK -> YOUTUBE_PREMIUM_LOGO_CAIRO_PLACEHOLDER_DARK
  };

  // YouTube InnerTube internal setting IDs:
  // - 10135: General settings category where the PiP toggle lives
  // - 151:   Client setting enum ID for Picture-in-Picture (PiP)
  // - 1093:  Icon type ID for the Background & Downloads settings entry
  const SETTING_IDS = {
    GENERAL_CATEGORY: 10135,
    PIP_SETTING_ENUM: 151,
    BACKGROUND_ICON_TYPE: 1093
  };

  // YouTube Music lyrics browse_id prefix and translated lyrics footer suffix
  const TRANSLATE_LYRICS_BROWSE_PREFIX = "MPLYt";
  const TRANSLATE_FOOTER_SUFFIX = " & Translated by Google";

  // Google Translate unofficial single endpoint and token (tk) constants
  const TRANSLATE_API_BASE = "https://translate.google.com/translate_a/single";
  const TRANSLATE_TK_SEED = 406644;
  const TRANSLATE_TK_XOR = 3293161072;
  const TRANSLATE_TK_SALT_1 = "+-a^+6";
  const TRANSLATE_TK_SALT_2 = "+-3^+b+-f";

  const TRANSLATION_LANGUAGES = {
    de: "Deutsch",
    ru: "Русский",
    fr: "Français",
    fil: "Filipino",
    ko: "한국어",
    ja: "日本語",
    en: "English",
    vi: "Tiếng Việt",
    "zh-Hant": "中文（繁體）",
    "zh-Hans": "中文（简体）",
    und: "@dth2927"
  };

  const UPDATE_REQUIRED_NOTICE = {
    title: "YouTube Enhance",
    subtitle: "脚本需要更新",
    body: "外部资源 -> 全部更新"
  };

  // ==========================================================================
  // 2. POLYFILLS & HELPER FUNCTIONS
  // ==========================================================================

  // --- TextEncoder / TextDecoder Polyfill (for iOS JavaScriptCore) ---
  (function(l) {
      function e() {}

      function t() {}
      var n = String.fromCharCode,
          i = {}.toString,
          r = i.call(l.SharedArrayBuffer),
          c = i(),
          a = l.Uint8Array,
          o = a || Array,
          s = a ? ArrayBuffer : o,
          d = s.isView || function(B) {
              return B && "length" in B
          },
          g = i.call(s.prototype);
      s = t.prototype;
      var b = l.TextEncoder,
          m = new(a ? Uint16Array : o)(32);
      e.prototype.decode = function(B) {
          if (!d(B)) {
              var D = i.call(B);
              if (D !== g && D !== r && D !== c) throw TypeError("Failed to execute 'decode' on 'TextDecoder': The provided value is not of type '(ArrayBuffer or ArrayBufferView)'");
              B = a ? new o(B) : B || []
          }
          for (var S = D = "", k = 0, T = B.length | 0, le = T - 32 | 0, C, x, L = 0, _ = 0, A, $ = 0, j = -1; k < T;) {
              for (C = k <= le ? 32 : T - k | 0; $ < C; k = k + 1 | 0, $ = $ + 1 | 0) {
                  switch (x = B[k] & 255, x >> 4) {
                      case 15:
                          if (A = B[k = k + 1 | 0] & 255, A >> 6 !== 2 || 247 < x) {
                              k = k - 1 | 0;
                              break
                          }
                          L = (x & 7) << 6 | A & 63, _ = 5, x = 256;
                      case 14:
                          A = B[k = k + 1 | 0] & 255, L <<= 6, L |= (x & 15) << 6 | A & 63, _ = A >> 6 === 2 ? _ + 4 | 0 : 24, x = x + 256 & 768;
                      case 13:
                      case 12:
                          A = B[k = k + 1 | 0] & 255, L <<= 6, L |= (x & 31) << 6 | A & 63, _ = _ + 7 | 0, k < T && A >> 6 === 2 && L >> _ && 1114112 > L ? (x = L, L = L - 65536 | 0, 0 <= L && (j = (L >> 10) + 55296 | 0, x = (L & 1023) + 56320 | 0, 31 > $ ? (m[$] = j, $ = $ + 1 | 0, j = -1) : (A = j, j = x, x = A))) : (x >>= 8, k = k - x - 1 | 0, x = 65533), L = _ = 0, C = k <= le ? 32 : T - k | 0;
                      default:
                          m[$] = x;
                          continue;
                      case 11:
                      case 10:
                      case 9:
                      case 8:
                  }
                  m[$] = 65533
              }
              if (S += n(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], m[12], m[13], m[14], m[15], m[16], m[17], m[18], m[19], m[20], m[21], m[22], m[23], m[24], m[25], m[26], m[27], m[28], m[29], m[30], m[31]), 32 > $ && (S = S.slice(0, $ - 32 | 0)), k < T) {
                  if (m[0] = j, $ = ~j >>> 31, j = -1, S.length < D.length) continue
              } else j !== -1 && (S += n(j));
              D += S, S = ""
          }
          return D
      }, s.encode = function(B) {
          B = B === void 0 ? "" : "" + B;
          var D = B.length | 0,
              S = new o((D << 1) + 8 | 0),
              k, T = 0,
              le = !a;
          for (k = 0; k < D; k = k + 1 | 0, T = T + 1 | 0) {
              var C = B.charCodeAt(k) | 0;
              if (127 >= C) S[T] = C;
              else {
                  if (2047 >= C) S[T] = 192 | C >> 6;
                  else {
                      e: {
                          if (55296 <= C)
                              if (56319 >= C) {
                                  var x = B.charCodeAt(k = k + 1 | 0) | 0;
                                  if (56320 <= x && 57343 >= x) {
                                      if (C = (C << 10) + x - 56613888 | 0, 65535 < C) {
                                          S[T] = 240 | C >> 18, S[T = T + 1 | 0] = 128 | C >> 12 & 63, S[T = T + 1 | 0] = 128 | C >> 6 & 63, S[T = T + 1 | 0] = 128 | C & 63;
                                          continue
                                      }
                                      break e
                                  }
                                  C = 65533
                              } else 57343 >= C && (C = 65533);!le && k << 1 < T && k << 1 < (T - 7 | 0) && (le = !0, x = new o(3 * D), x.set(S), S = x)
                      }
                      S[T] = 224 | C >> 12,
                      S[T = T + 1 | 0] = 128 | C >> 6 & 63
                  }
                  S[T = T + 1 | 0] = 128 | C & 63
              }
          }
          return a ? S.subarray(0, T) : S.slice(0, T)
      }, b || (l.TextDecoder = e, l.TextEncoder = t)
  })(globalThis);

  // --- Base64 Encode / Decode ---
  const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split("");
  const BASE64_LOOKUP = [];
  for (let i = 0; i < BASE64_CHARS.length; i++) {
    BASE64_LOOKUP[BASE64_CHARS[i].charCodeAt(0)] = i;
  }
  BASE64_LOOKUP["-".charCodeAt(0)] = BASE64_CHARS.indexOf("+");
  BASE64_LOOKUP["_".charCodeAt(0)] = BASE64_CHARS.indexOf("/");

  function base64Decode(input) {
    let outLen = (input.length * 3) / 4;
    if (input[input.length - 2] === "=") {
      outLen -= 2;
    } else if (input[input.length - 1] === "=") {
      outLen -= 1;
    }
    const bytes = new Uint8Array(outLen);
    let byteIndex = 0;
    let state = 0;
    let code;
    let prev = 0;
    for (let i = 0; i < input.length; i++) {
      code = BASE64_LOOKUP[input.charCodeAt(i)];
      if (code === undefined) {
        switch (input[i]) {
          case "=":
            state = 0;
          case "\n":
          case "\r":
          case "\t":
          case " ":
            continue;
          default:
            throw Error("invalid base64 string.");
        }
      }
      switch (state) {
        case 0:
          prev = code;
          state = 1;
          break;
        case 1:
          bytes[byteIndex++] = (prev << 2) | ((code & 48) >> 4);
          prev = code;
          state = 2;
          break;
        case 2:
          bytes[byteIndex++] = ((prev & 15) << 4) | ((code & 60) >> 2);
          prev = code;
          state = 3;
          break;
        case 3:
          bytes[byteIndex++] = ((prev & 3) << 6) | code;
          state = 0;
          break;
      }
    }
    if (state === 1) {
      throw Error("invalid base64 string.");
    }
    return bytes.subarray(0, byteIndex);
  }

  function base64Encode(bytes) {
    let result = "";
    let state = 0;
    let byte;
    let carry = 0;
    for (let i = 0; i < bytes.length; i++) {
      byte = bytes[i];
      switch (state) {
        case 0:
          result += BASE64_CHARS[byte >> 2];
          carry = (byte & 3) << 4;
          state = 1;
          break;
        case 1:
          result += BASE64_CHARS[carry | (byte >> 4)];
          carry = (byte & 15) << 2;
          state = 2;
          break;
        case 2:
          result += BASE64_CHARS[carry | (byte >> 6)];
          result += BASE64_CHARS[byte & 63];
          state = 0;
          break;
      }
    }
    if (state) {
      result += BASE64_CHARS[carry];
      result += "=";
      if (state === 1) {
        result += "=";
      }
    }
    return result;
  }

  // --- Binary Pattern Search (Sunday / Boyer-Moore-Horspool) ---
  function containsByteSequence(buffer, pattern) {
    const bufferLen = buffer.length;
    const patternLen = pattern.length;
    if (patternLen === 0 || bufferLen < patternLen) {
      return false;
    }
    const shiftTable = new Int32Array(256).fill(patternLen + 1);
    for (let i = 0; i < patternLen; i++) {
      shiftTable[pattern[i]] = patternLen - i;
    }
    let pos = 0;
    while (pos <= bufferLen - patternLen) {
      let matched = true;
      for (let j = 0; j < patternLen; j++) {
        if (buffer[pos + j] !== pattern[j]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return true;
      }
      pos += shiftTable[buffer[pos + patternLen]] || patternLen + 1;
    }
    return false;
  }

  // --- Google Translate Token (tk) & URL Builder ---
  function transformTranslateToken(hash, salt) {
    const charA = "a";
    const plus = "+";
    for (let i = 0; i < salt.length - 2; i += 3) {
      let step = salt.charAt(i + 2);
      step = step >= charA ? step.charCodeAt(0) - 87 : Number(step);
      step = salt.charAt(i + 1) === plus ? hash >>> step : hash << step;
      hash = salt.charAt(i) === plus ? (hash + step) & 4294967295 : hash ^ step;
    }
    return hash;
  }

  function generateTranslateToken(text) {
    const utf8Bytes = [];
    let byteCount = 0;
    for (let i = 0; i < text.length; i++) {
      let code = text.charCodeAt(i);
      if (code < 128) {
        utf8Bytes[byteCount++] = code;
      } else {
        if (code < 2048) {
          utf8Bytes[byteCount++] = (code >> 6) | 192;
        } else {
          if (
            (code & 64512) === 55296 &&
            i + 1 < text.length &&
            (text.charCodeAt(i + 1) & 64512) === 56320
          ) {
            code = 65536 + ((code & 1023) << 10) + (text.charCodeAt(++i) & 1023);
            utf8Bytes[byteCount++] = (code >> 18) | 240;
            utf8Bytes[byteCount++] = ((code >> 12) & 63) | 128;
          } else {
            utf8Bytes[byteCount++] = (code >> 12) | 224;
          }
          utf8Bytes[byteCount++] = ((code >> 6) & 63) | 128;
        }
        utf8Bytes[byteCount++] = (code & 63) | 128;
      }
    }

    let hash = TRANSLATE_TK_SEED;
    for (let i = 0; i < utf8Bytes.length; i++) {
      hash += utf8Bytes[i];
      hash = transformTranslateToken(hash, TRANSLATE_TK_SALT_1);
    }
    hash = transformTranslateToken(hash, TRANSLATE_TK_SALT_2);
    hash ^= TRANSLATE_TK_XOR;
    if (hash < 0) {
      hash = (hash & 2147483647) + 2147483648;
    }
    hash %= 1e6;
    return `${hash}.${hash ^ TRANSLATE_TK_SEED}`;
  }

  function buildTranslateUrl(text, targetLang) {
    return `${TRANSLATE_API_BASE}?client=gtx&sl=auto&tl=${targetLang}&hl=zh-CN&dt=at&dt=bd&dt=ex&dt=ld&dt=md&dt=qca&dt=rw&dt=rm&dt=ss&dt=t&source=bh&ssel=0&tsel=0&kc=1&tk=${generateTranslateToken(text)}&q=${encodeURIComponent(text)}`;
  }

  // --- Depth-First Object Tree Traversal (null-safe) ---
  function iterate(root = {}, targetKey, callback) {
    const stack = root !== null && typeof root === "object" ? [root] : [];
    while (stack.length) {
      const current = stack.pop();
      const keys = Object.keys(current);
      for (const key of keys) {
        if (key === targetKey && callback(current)) {
          return;
        }
        const value = current[key];
        if (value !== null && typeof value === "object") {
          stack.push(value);
        }
      }
    }
  }

  // ==========================================================================
  // 3. PROTOBUF RUNTIME (protobuf-ts) & YOUTUBE INNERTUBE SCHEMAS
  // ==========================================================================

  // --- protobuf-ts Core Runtime ---
  function typeofJsonValue(l) {
      let e = typeof l;
      if (e == "object") {
          if (Array.isArray(l)) return "array";
          if (l === null) return "null"
      }
      return e
  }

  function isJsonObject(l) {
      return l !== null && typeof l == "object" && !Array.isArray(l)
  }
  var UnknownFieldHandler;
  (function(l) {
      l.symbol = Symbol.for("protobuf-ts/unknown"), l.onRead = (t, n, i, r, c) => {
          (e(n) ? n[l.symbol] : n[l.symbol] = []).push({
              no: i,
              wireType: r,
              data: c
          })
      }, l.onWrite = (t, n, i) => {
          for (let {
                  no: r,
                  wireType: c,
                  data: a
              }
              of l.list(n)) i.tag(r, c).raw(a)
      }, l.list = (t, n) => {
          if (e(t)) {
              let i = t[l.symbol];
              return n ? i.filter(r => r.no == n) : i
          }
          return []
      }, l.last = (t, n) => l.list(t, n).slice(-1)[0];
      let e = t => t && Array.isArray(t[l.symbol])
  })(UnknownFieldHandler || (UnknownFieldHandler = {}));
  var WireType;
  (function(l) {
      l[l.Varint = 0] = "Varint", l[l.Bit64 = 1] = "Bit64", l[l.LengthDelimited = 2] = "LengthDelimited", l[l.StartGroup = 3] = "StartGroup", l[l.EndGroup = 4] = "EndGroup", l[l.Bit32 = 5] = "Bit32"
  })(WireType || (WireType = {}));

  function varint64read() {
      let l = 0,
          e = 0;
      for (let n = 0; n < 28; n += 7) {
          let i = this.buf[this.pos++];
          if (l |= (i & 127) << n, !(i & 128)) return this.assertBounds(), [l, e]
      }
      let t = this.buf[this.pos++];
      if (l |= (t & 15) << 28, e = (t & 112) >> 4, !(t & 128)) return this.assertBounds(), [l, e];
      for (let n = 3; n <= 31; n += 7) {
          let i = this.buf[this.pos++];
          if (e |= (i & 127) << n, !(i & 128)) return this.assertBounds(), [l, e]
      }
      throw new Error("invalid varint")
  }

  function varint64write(l, e, t) {
      for (let r = 0; r < 28; r = r + 7) {
          let c = l >>> r,
              a = !(!(c >>> 7) && e == 0),
              o = (a ? c | 128 : c) & 255;
          if (t.push(o), !a) return
      }
      let n = l >>> 28 & 15 | (e & 7) << 4,
          i = !!(e >> 3);
      if (t.push((i ? n | 128 : n) & 255), !!i) {
          for (let r = 3; r < 31; r = r + 7) {
              let c = e >>> r,
                  a = !!(c >>> 7),
                  o = (a ? c | 128 : c) & 255;
              if (t.push(o), !a) return
          }
          t.push(e >>> 31 & 1)
      }
  }
  var TWO_PWR_32_DBL = (1 << 16) * (1 << 16);

  function int64fromString(l) {
      let e = l[0] == "-";
      e && (l = l.slice(1));
      let t = 1e6,
          n = 0,
          i = 0;

      function r(c, a) {
          let o = Number(l.slice(c, a));
          i *= t, n = n * t + o, n >= TWO_PWR_32_DBL && (i = i + (n / TWO_PWR_32_DBL | 0), n = n % TWO_PWR_32_DBL)
      }
      return r(-24, -18), r(-18, -12), r(-12, -6), r(-6), [e, n, i]
  }

  function int64toString(l, e) {
      if (e >>> 0 <= 2097151) return "" + (TWO_PWR_32_DBL * e + (l >>> 0));
      let t = l & 16777215,
          n = (l >>> 24 | e << 8) >>> 0 & 16777215,
          i = e >> 16 & 65535,
          r = t + n * 6777216 + i * 6710656,
          c = n + i * 8147497,
          a = i * 2,
          o = 1e7;
      r >= o && (c += Math.floor(r / o), r %= o), c >= o && (a += Math.floor(c / o), c %= o);

      function s(d, g) {
          let b = d ? String(d) : "";
          return g ? "0000000".slice(b.length) + b : b
      }
      return s(a, 0) + s(c, a) + s(r, 1)
  }

  function varint32write(l, e) {
      if (l >= 0) {
          for (; l > 127;) e.push(l & 127 | 128), l = l >>> 7;
          e.push(l)
      } else {
          for (let t = 0; t < 9; t++) e.push(l & 127 | 128), l = l >> 7;
          e.push(1)
      }
  }

  function varint32read() {
      let l = this.buf[this.pos++],
          e = l & 127;
      if (!(l & 128)) return this.assertBounds(), e;
      if (l = this.buf[this.pos++], e |= (l & 127) << 7, !(l & 128)) return this.assertBounds(), e;
      if (l = this.buf[this.pos++], e |= (l & 127) << 14, !(l & 128)) return this.assertBounds(), e;
      if (l = this.buf[this.pos++], e |= (l & 127) << 21, !(l & 128)) return this.assertBounds(), e;
      l = this.buf[this.pos++], e |= (l & 15) << 28;
      for (let t = 5; l & 128 && t < 10; t++) l = this.buf[this.pos++];
      if (l & 128) throw new Error("invalid varint");
      return this.assertBounds(), e >>> 0
  }
  var BI;

  function detectBi() {
      let l = new DataView(new ArrayBuffer(8));
      BI = globalThis.BigInt !== void 0 && typeof l.getBigInt64 == "function" && typeof l.getBigUint64 == "function" && typeof l.setBigInt64 == "function" && typeof l.setBigUint64 == "function" ? {
          MIN: BigInt("-9223372036854775808"),
          MAX: BigInt("9223372036854775807"),
          UMIN: BigInt("0"),
          UMAX: BigInt("18446744073709551615"),
          C: BigInt,
          V: l
      } : void 0
  }
  detectBi();

  function assertBi(l) {
      if (!l) throw new Error("BigInt unavailable, see https://github.com/timostamm/protobuf-ts/blob/v1.0.8/MANUAL.md#bigint-support")
  }
  var DECIMAL_REGEX = /^-?[0-9]+$/,
      TWO_PWR_32 = 4294967296,
      TWO_PWR_31 = 2147483648,
      SharedPbLong = class {
          constructor(e, t) {
              this.lo = e | 0, this.hi = t | 0
          }
          isZero() {
              return this.lo == 0 && this.hi == 0
          }
          toNumber() {
              let e = this.hi * TWO_PWR_32 + (this.lo >>> 0);
              if (!Number.isSafeInteger(e)) throw new Error("cannot convert to safe number");
              return e
          }
      },
      PbULong = class extends SharedPbLong {
          static from(e) {
              if (BI) switch (typeof e) {
                  case "string":
                      if (e == "0") return this.ZERO;
                      if (e == "") throw new Error("string is no integer");
                      e = BI.C(e);
                  case "number":
                      if (e === 0) return this.ZERO;
                      e = BI.C(e);
                  case "bigint":
                      if (!e) return this.ZERO;
                      if (e < BI.UMIN) throw new Error("signed value for ulong");
                      if (e > BI.UMAX) throw new Error("ulong too large");
                      return BI.V.setBigUint64(0, e, !0), new PbULong(BI.V.getInt32(0, !0), BI.V.getInt32(4, !0))
              } else switch (typeof e) {
                  case "string":
                      if (e == "0") return this.ZERO;
                      if (e = e.trim(), !DECIMAL_REGEX.test(e)) throw new Error("string is no integer");
                      let [t, n, i] = int64fromString(e);
                      if (t) throw new Error("signed value for ulong");
                      return new PbULong(n, i);
                  case "number":
                      if (e == 0) return this.ZERO;
                      if (!Number.isSafeInteger(e)) throw new Error("number is no integer");
                      if (e < 0) throw new Error("signed value for ulong");
                      return new PbULong(e, e / TWO_PWR_32)
              }
              throw new Error("unknown value " + typeof e)
          }
          toString() {
              return BI ? this.toBigInt().toString() : int64toString(this.lo, this.hi)
          }
          toBigInt() {
              return assertBi(BI), BI.V.setInt32(0, this.lo, !0), BI.V.setInt32(4, this.hi, !0), BI.V.getBigUint64(0, !0)
          }
      };
  PbULong.ZERO = new PbULong(0, 0);
  var PbLong = class extends SharedPbLong {
      static from(e) {
          if (BI) switch (typeof e) {
              case "string":
                  if (e == "0") return this.ZERO;
                  if (e == "") throw new Error("string is no integer");
                  e = BI.C(e);
              case "number":
                  if (e === 0) return this.ZERO;
                  e = BI.C(e);
              case "bigint":
                  if (!e) return this.ZERO;
                  if (e < BI.MIN) throw new Error("signed long too small");
                  if (e > BI.MAX) throw new Error("signed long too large");
                  return BI.V.setBigInt64(0, e, !0), new PbLong(BI.V.getInt32(0, !0), BI.V.getInt32(4, !0))
          } else switch (typeof e) {
              case "string":
                  if (e == "0") return this.ZERO;
                  if (e = e.trim(), !DECIMAL_REGEX.test(e)) throw new Error("string is no integer");
                  let [t, n, i] = int64fromString(e);
                  if (t) {
                      if (i > TWO_PWR_31 || i == TWO_PWR_31 && n != 0) throw new Error("signed long too small")
                  } else if (i >= TWO_PWR_31) throw new Error("signed long too large");
                  let r = new PbLong(n, i);
                  return t ? r.negate() : r;
              case "number":
                  if (e == 0) return this.ZERO;
                  if (!Number.isSafeInteger(e)) throw new Error("number is no integer");
                  return e > 0 ? new PbLong(e, e / TWO_PWR_32) : new PbLong(-e, -e / TWO_PWR_32).negate()
          }
          throw new Error("unknown value " + typeof e)
      }
      isNegative() {
          return (this.hi & TWO_PWR_31) !== 0
      }
      negate() {
          let e = ~this.hi,
              t = this.lo;
          return t ? t = ~t + 1 : e += 1, new PbLong(t, e)
      }
      toString() {
          if (BI) return this.toBigInt().toString();
          if (this.isNegative()) {
              let e = this.negate();
              return "-" + int64toString(e.lo, e.hi)
          }
          return int64toString(this.lo, this.hi)
      }
      toBigInt() {
          return assertBi(BI), BI.V.setInt32(0, this.lo, !0), BI.V.setInt32(4, this.hi, !0), BI.V.getBigInt64(0, !0)
      }
  };
  PbLong.ZERO = new PbLong(0, 0);
  var binaryReadDefaults = {
      readUnknownField: !0,
      readerFactory: l => new BinaryReader(l)
  };

  function binaryReadOptions(l) {
      return l ? Object.assign(Object.assign({}, binaryReadDefaults), l) : binaryReadDefaults
  }
  var BinaryReader = class {
      constructor(e, t) {
          this.varint64 = varint64read, this.uint32 = varint32read, this.buf = e, this.len = e.length, this.pos = 0, this.view = new DataView(e.buffer, e.byteOffset, e.byteLength), this.textDecoder = t ?? new TextDecoder("utf-8", {
              fatal: !0,
              ignoreBOM: !0
          })
      }
      tag() {
          let e = this.uint32(),
              t = e >>> 3,
              n = e & 7;
          if (t <= 0 || n < 0 || n > 5) throw new Error("illegal tag: field no " + t + " wire type " + n);
          return [t, n]
      }
      skip(e) {
          let t = this.pos;
          switch (e) {
              case WireType.Varint:
                  for (; this.buf[this.pos++] & 128;);
                  break;
              case WireType.Bit64:
                  this.pos += 4;
              case WireType.Bit32:
                  this.pos += 4;
                  break;
              case WireType.LengthDelimited:
                  let n = this.uint32();
                  this.pos += n;
                  break;
              case WireType.StartGroup:
                  let i;
                  for (;
                      (i = this.tag()[1]) !== WireType.EndGroup;) this.skip(i);
                  break;
              default:
                  throw new Error("cant skip wire type " + e)
          }
          return this.assertBounds(), this.buf.subarray(t, this.pos)
      }
      assertBounds() {
          if (this.pos > this.len) throw new RangeError("premature EOF")
      }
      int32() {
          return this.uint32() | 0
      }
      sint32() {
          let e = this.uint32();
          return e >>> 1 ^ -(e & 1)
      }
      int64() {
          return new PbLong(...this.varint64())
      }
      uint64() {
          return new PbULong(...this.varint64())
      }
      sint64() {
          let [e, t] = this.varint64(), n = -(e & 1);
          return e = (e >>> 1 | (t & 1) << 31) ^ n, t = t >>> 1 ^ n, new PbLong(e, t)
      }
      bool() {
          let [e, t] = this.varint64();
          return e !== 0 || t !== 0
      }
      fixed32() {
          return this.view.getUint32((this.pos += 4) - 4, !0)
      }
      sfixed32() {
          return this.view.getInt32((this.pos += 4) - 4, !0)
      }
      fixed64() {
          return new PbULong(this.sfixed32(), this.sfixed32())
      }
      sfixed64() {
          return new PbLong(this.sfixed32(), this.sfixed32())
      }
      float() {
          return this.view.getFloat32((this.pos += 4) - 4, !0)
      }
      double() {
          return this.view.getFloat64((this.pos += 8) - 8, !0)
      }
      bytes() {
          let e = this.uint32(),
              t = this.pos;
          return this.pos += e, this.assertBounds(), this.buf.subarray(t, t + e)
      }
      string() {
          return this.textDecoder.decode(this.bytes())
      }
  };

  function pbAssert(l, e) {
      if (!l) throw new Error(e)
  }
  var FLOAT32_MAX = 34028234663852886e22,
      FLOAT32_MIN = -34028234663852886e22,
      UINT32_MAX = 4294967295,
      INT32_MAX = 2147483647,
      INT32_MIN = -2147483648;

  function assertInt32(l) {
      if (typeof l != "number") throw new Error("invalid int 32: " + typeof l);
      if (!Number.isInteger(l) || l > INT32_MAX || l < INT32_MIN) throw new Error("invalid int 32: " + l)
  }

  function assertUInt32(l) {
      if (typeof l != "number") throw new Error("invalid uint 32: " + typeof l);
      if (!Number.isInteger(l) || l > UINT32_MAX || l < 0) throw new Error("invalid uint 32: " + l)
  }

  function assertFloat32(l) {
      if (typeof l != "number") throw new Error("invalid float 32: " + typeof l);
      if (Number.isFinite(l) && (l > FLOAT32_MAX || l < FLOAT32_MIN)) throw new Error("invalid float 32: " + l)
  }
  var binaryWriteDefaults = {
      writeUnknownFields: !0,
      writerFactory: () => new BinaryWriter
  };

  function binaryWriteOptions(l) {
      return l ? Object.assign(Object.assign({}, binaryWriteDefaults), l) : binaryWriteDefaults
  }
  var BinaryWriter = class {
      constructor(e) {
          this.stack = [], this.textEncoder = e ?? new TextEncoder, this.chunks = [], this.buf = []
      }
      finish() {
          this.chunks.push(new Uint8Array(this.buf));
          let e = 0;
          for (let i = 0; i < this.chunks.length; i++) e += this.chunks[i].length;
          let t = new Uint8Array(e),
              n = 0;
          for (let i = 0; i < this.chunks.length; i++) t.set(this.chunks[i], n), n += this.chunks[i].length;
          return this.chunks = [], t
      }
      fork() {
          return this.stack.push({
              chunks: this.chunks,
              buf: this.buf
          }), this.chunks = [], this.buf = [], this
      }
      join() {
          let e = this.finish(),
              t = this.stack.pop();
          if (!t) throw new Error("invalid state, fork stack empty");
          return this.chunks = t.chunks, this.buf = t.buf, this.uint32(e.byteLength), this.raw(e)
      }
      tag(e, t) {
          return this.uint32((e << 3 | t) >>> 0)
      }
      raw(e) {
          return this.buf.length && (this.chunks.push(new Uint8Array(this.buf)), this.buf = []), this.chunks.push(e), this
      }
      uint32(e) {
          for (assertUInt32(e); e > 127;) this.buf.push(e & 127 | 128), e = e >>> 7;
          return this.buf.push(e), this
      }
      int32(e) {
          return assertInt32(e), varint32write(e, this.buf), this
      }
      bool(e) {
          return this.buf.push(e ? 1 : 0), this
      }
      bytes(e) {
          return this.uint32(e.byteLength), this.raw(e)
      }
      string(e) {
          let t = this.textEncoder.encode(e);
          return this.uint32(t.byteLength), this.raw(t)
      }
      float(e) {
          assertFloat32(e);
          let t = new Uint8Array(4);
          return new DataView(t.buffer).setFloat32(0, e, !0), this.raw(t)
      }
      double(e) {
          let t = new Uint8Array(8);
          return new DataView(t.buffer).setFloat64(0, e, !0), this.raw(t)
      }
      fixed32(e) {
          assertUInt32(e);
          let t = new Uint8Array(4);
          return new DataView(t.buffer).setUint32(0, e, !0), this.raw(t)
      }
      sfixed32(e) {
          assertInt32(e);
          let t = new Uint8Array(4);
          return new DataView(t.buffer).setInt32(0, e, !0), this.raw(t)
      }
      sint32(e) {
          return assertInt32(e), e = (e << 1 ^ e >> 31) >>> 0, varint32write(e, this.buf), this
      }
      sfixed64(e) {
          let t = new Uint8Array(8),
              n = new DataView(t.buffer),
              i = PbLong.from(e);
          return n.setInt32(0, i.lo, !0), n.setInt32(4, i.hi, !0), this.raw(t)
      }
      fixed64(e) {
          let t = new Uint8Array(8),
              n = new DataView(t.buffer),
              i = PbULong.from(e);
          return n.setInt32(0, i.lo, !0), n.setInt32(4, i.hi, !0), this.raw(t)
      }
      int64(e) {
          let t = PbLong.from(e);
          return varint64write(t.lo, t.hi, this.buf), this
      }
      sint64(e) {
          let t = PbLong.from(e),
              n = t.hi >> 31,
              i = t.lo << 1 ^ n,
              r = (t.hi << 1 | t.lo >>> 31) ^ n;
          return varint64write(i, r, this.buf), this
      }
      uint64(e) {
          let t = PbULong.from(e);
          return varint64write(t.lo, t.hi, this.buf), this
      }
  };
  var jsonWriteDefaults = {
          emitDefaultValues: !1,
          enumAsInteger: !1,
          useProtoFieldName: !1,
          prettySpaces: 0
      },
      jsonReadDefaults = {
          ignoreUnknownFields: !1
      };

  function jsonReadOptions(l) {
      return l ? Object.assign(Object.assign({}, jsonReadDefaults), l) : jsonReadDefaults
  }

  function jsonWriteOptions(l) {
      return l ? Object.assign(Object.assign({}, jsonWriteDefaults), l) : jsonWriteDefaults
  }
  var MESSAGE_TYPE_SYMBOL = Symbol.for("protobuf-ts/message-type");

  function lowerCamelCase(l) {
      let e = !1,
          t = [];
      for (let n = 0; n < l.length; n++) {
          let i = l.charAt(n);
          i == "_" ? e = !0 : /\d/.test(i) ? (t.push(i), e = !0) : e ? (t.push(i.toUpperCase()), e = !1) : n == 0 ? t.push(i.toLowerCase()) : t.push(i)
      }
      return t.join("")
  }
  var ScalarType;
  (function(l) {
      l[l.DOUBLE = 1] = "DOUBLE", l[l.FLOAT = 2] = "FLOAT", l[l.INT64 = 3] = "INT64", l[l.UINT64 = 4] = "UINT64", l[l.INT32 = 5] = "INT32", l[l.FIXED64 = 6] = "FIXED64", l[l.FIXED32 = 7] = "FIXED32", l[l.BOOL = 8] = "BOOL", l[l.STRING = 9] = "STRING", l[l.BYTES = 12] = "BYTES", l[l.UINT32 = 13] = "UINT32", l[l.SFIXED32 = 15] = "SFIXED32", l[l.SFIXED64 = 16] = "SFIXED64", l[l.SINT32 = 17] = "SINT32", l[l.SINT64 = 18] = "SINT64"
  })(ScalarType || (ScalarType = {}));
  var LongType;
  (function(l) {
      l[l.BIGINT = 0] = "BIGINT", l[l.STRING = 1] = "STRING", l[l.NUMBER = 2] = "NUMBER"
  })(LongType || (LongType = {}));
  var RepeatType;
  (function(l) {
      l[l.NO = 0] = "NO", l[l.PACKED = 1] = "PACKED", l[l.UNPACKED = 2] = "UNPACKED"
  })(RepeatType || (RepeatType = {}));

  function normalizeFieldInfo(l) {
      var e, t, n, i;
      return l.localName = (e = l.localName) !== null && e !== void 0 ? e : lowerCamelCase(l.name), l.jsonName = (t = l.jsonName) !== null && t !== void 0 ? t : lowerCamelCase(l.name), l.repeat = (n = l.repeat) !== null && n !== void 0 ? n : RepeatType.NO, l.opt = (i = l.opt) !== null && i !== void 0 ? i : l.repeat || l.oneof ? !1 : l.kind == "message", l
  }

  function isOneofGroup(l) {
      if (typeof l != "object" || l === null || !l.hasOwnProperty("oneofKind")) return !1;
      switch (typeof l.oneofKind) {
          case "string":
              return l[l.oneofKind] === void 0 ? !1 : Object.keys(l).length == 2;
          case "undefined":
              return Object.keys(l).length == 1;
          default:
              return !1
      }
  }
  var ReflectionTypeCheck = class {
      constructor(e) {
          var t;
          this.fields = (t = e.fields) !== null && t !== void 0 ? t : []
      }
      prepare() {
          if (this.data) return;
          let e = [],
              t = [],
              n = [];
          for (let i of this.fields)
              if (i.oneof) n.includes(i.oneof) || (n.push(i.oneof), e.push(i.oneof), t.push(i.oneof));
              else switch (t.push(i.localName), i.kind) {
                  case "scalar":
                  case "enum":
                      (!i.opt || i.repeat) && e.push(i.localName);
                      break;
                  case "message":
                      i.repeat && e.push(i.localName);
                      break;
                  case "map":
                      e.push(i.localName);
                      break
              }
          this.data = {
              req: e,
              known: t,
              oneofs: Object.values(n)
          }
      }
      is(e, t, n = !1) {
          if (t < 0) return !0;
          if (e == null || typeof e != "object") return !1;
          this.prepare();
          let i = Object.keys(e),
              r = this.data;
          if (i.length < r.req.length || r.req.some(c => !i.includes(c)) || !n && i.some(c => !r.known.includes(c))) return !1;
          if (t < 1) return !0;
          for (let c of r.oneofs) {
              let a = e[c];
              if (!isOneofGroup(a)) return !1;
              if (a.oneofKind === void 0) continue;
              let o = this.fields.find(s => s.localName === a.oneofKind);
              if (!o || !this.field(a[a.oneofKind], o, n, t)) return !1
          }
          for (let c of this.fields)
              if (c.oneof === void 0 && !this.field(e[c.localName], c, n, t)) return !1;
          return !0
      }
      field(e, t, n, i) {
          let r = t.repeat;
          switch (t.kind) {
              case "scalar":
                  return e === void 0 ? t.opt : r ? this.scalars(e, t.T, i, t.L) : this.scalar(e, t.T, t.L);
              case "enum":
                  return e === void 0 ? t.opt : r ? this.scalars(e, ScalarType.INT32, i) : this.scalar(e, ScalarType.INT32);
              case "message":
                  return e === void 0 ? !0 : r ? this.messages(e, t.T(), n, i) : this.message(e, t.T(), n, i);
              case "map":
                  if (typeof e != "object" || e === null) return !1;
                  if (i < 2) return !0;
                  if (!this.mapKeys(e, t.K, i)) return !1;
                  switch (t.V.kind) {
                      case "scalar":
                          return this.scalars(Object.values(e), t.V.T, i, t.V.L);
                      case "enum":
                          return this.scalars(Object.values(e), ScalarType.INT32, i);
                      case "message":
                          return this.messages(Object.values(e), t.V.T(), n, i)
                  }
                  break
          }
          return !0
      }
      message(e, t, n, i) {
          return n ? t.isAssignable(e, i) : t.is(e, i)
      }
      messages(e, t, n, i) {
          if (!Array.isArray(e)) return !1;
          if (i < 2) return !0;
          if (n) {
              for (let r = 0; r < e.length && r < i; r++)
                  if (!t.isAssignable(e[r], i - 1)) return !1
          } else
              for (let r = 0; r < e.length && r < i; r++)
                  if (!t.is(e[r], i - 1)) return !1;
          return !0
      }
      scalar(e, t, n) {
          let i = typeof e;
          switch (t) {
              case ScalarType.UINT64:
              case ScalarType.FIXED64:
              case ScalarType.INT64:
              case ScalarType.SFIXED64:
              case ScalarType.SINT64:
                  switch (n) {
                      case LongType.BIGINT:
                          return i == "bigint";
                      case LongType.NUMBER:
                          return i == "number" && !isNaN(e);
                      default:
                          return i == "string"
                  }
              case ScalarType.BOOL:
                  return i == "boolean";
              case ScalarType.STRING:
                  return i == "string";
              case ScalarType.BYTES:
                  return e instanceof Uint8Array;
              case ScalarType.DOUBLE:
              case ScalarType.FLOAT:
                  return i == "number" && !isNaN(e);
              default:
                  return i == "number" && Number.isInteger(e)
          }
      }
      scalars(e, t, n, i) {
          if (!Array.isArray(e)) return !1;
          if (n < 2) return !0;
          if (Array.isArray(e)) {
              for (let r = 0; r < e.length && r < n; r++)
                  if (!this.scalar(e[r], t, i)) return !1
          }
          return !0
      }
      mapKeys(e, t, n) {
          let i = Object.keys(e);
          switch (t) {
              case ScalarType.INT32:
              case ScalarType.FIXED32:
              case ScalarType.SFIXED32:
              case ScalarType.SINT32:
              case ScalarType.UINT32:
                  return this.scalars(i.slice(0, n).map(r => parseInt(r)), t, n);
              case ScalarType.BOOL:
                  return this.scalars(i.slice(0, n).map(r => r == "true" ? !0 : r == "false" ? !1 : r), t, n);
              default:
                  return this.scalars(i, t, n, LongType.STRING)
          }
      }
  };

  function reflectionLongConvert(l, e) {
      switch (e) {
          case LongType.BIGINT:
              return l.toBigInt();
          case LongType.NUMBER:
              return l.toNumber();
          default:
              return l.toString()
      }
  }
  var ReflectionJsonReader = class {
      constructor(e) {
          this.info = e
      }
      prepare() {
          var e;
          if (this.fMap === void 0) {
              this.fMap = {};
              let t = (e = this.info.fields) !== null && e !== void 0 ? e : [];
              for (let n of t) this.fMap[n.name] = n, this.fMap[n.jsonName] = n, this.fMap[n.localName] = n
          }
      }
      assert(e, t, n) {
          if (!e) {
              let i = typeofJsonValue(n);
              throw (i == "number" || i == "boolean") && (i = n.toString()), new Error(`Cannot parse JSON ${i} for ${this.info.typeName}#${t}`)
          }
      }
      read(e, t, n) {
          this.prepare();
          let i = [];
          for (let [r, c] of Object.entries(e)) {
              let a = this.fMap[r];
              if (!a) {
                  if (!n.ignoreUnknownFields) throw new Error(`Found unknown field while reading ${this.info.typeName} from JSON format. JSON key: ${r}`);
                  continue
              }
              let o = a.localName,
                  s;
              if (a.oneof) {
                  if (c === null && (a.kind !== "enum" || a.T()[0] !== "google.protobuf.NullValue")) continue;
                  if (i.includes(a.oneof)) throw new Error(`Multiple members of the oneof group "${a.oneof}" of ${this.info.typeName} are present in JSON.`);
                  i.push(a.oneof), s = t[a.oneof] = {
                      oneofKind: o
                  }
              } else s = t;
              if (a.kind == "map") {
                  if (c === null) continue;
                  this.assert(isJsonObject(c), a.name, c);
                  let d = s[o];
                  for (let [g, b] of Object.entries(c)) {
                      this.assert(b !== null, a.name + " map value", null);
                      let m;
                      switch (a.V.kind) {
                          case "message":
                              m = a.V.T().internalJsonRead(b, n);
                              break;
                          case "enum":
                              if (m = this.enum(a.V.T(), b, a.name, n.ignoreUnknownFields), m === !1) continue;
                              break;
                          case "scalar":
                              m = this.scalar(b, a.V.T, a.V.L, a.name);
                              break
                      }
                      this.assert(m !== void 0, a.name + " map value", b);
                      let B = g;
                      a.K == ScalarType.BOOL && (B = B == "true" ? !0 : B == "false" ? !1 : B), B = this.scalar(B, a.K, LongType.STRING, a.name).toString(), d[B] = m
                  }
              } else if (a.repeat) {
                  if (c === null) continue;
                  this.assert(Array.isArray(c), a.name, c);
                  let d = s[o];
                  for (let g of c) {
                      this.assert(g !== null, a.name, null);
                      let b;
                      switch (a.kind) {
                          case "message":
                              b = a.T().internalJsonRead(g, n);
                              break;
                          case "enum":
                              if (b = this.enum(a.T(), g, a.name, n.ignoreUnknownFields), b === !1) continue;
                              break;
                          case "scalar":
                              b = this.scalar(g, a.T, a.L, a.name);
                              break
                      }
                      this.assert(b !== void 0, a.name, c), d.push(b)
                  }
              } else switch (a.kind) {
                  case "message":
                      if (c === null && a.T().typeName != "google.protobuf.Value") {
                          this.assert(a.oneof === void 0, a.name + " (oneof member)", null);
                          continue
                      }
                      s[o] = a.T().internalJsonRead(c, n, s[o]);
                      break;
                  case "enum":
                      let d = this.enum(a.T(), c, a.name, n.ignoreUnknownFields);
                      if (d === !1) continue;
                      s[o] = d;
                      break;
                  case "scalar":
                      s[o] = this.scalar(c, a.T, a.L, a.name);
                      break
              }
          }
      }
      enum(e, t, n, i) {
          if (e[0] == "google.protobuf.NullValue" && pbAssert(t === null || t === "NULL_VALUE", `Unable to parse field ${this.info.typeName}#${n}, enum ${e[0]} only accepts null.`), t === null) return 0;
          switch (typeof t) {
              case "number":
                  return pbAssert(Number.isInteger(t), `Unable to parse field ${this.info.typeName}#${n}, enum can only be integral number, got ${t}.`), t;
              case "string":
                  let r = t;
                  e[2] && t.substring(0, e[2].length) === e[2] && (r = t.substring(e[2].length));
                  let c = e[1][r];
                  return typeof c > "u" && i ? !1 : (pbAssert(typeof c == "number", `Unable to parse field ${this.info.typeName}#${n}, enum ${e[0]} has no value for "${t}".`), c)
          }
          pbAssert(!1, `Unable to parse field ${this.info.typeName}#${n}, cannot parse enum value from ${typeof t}".`)
      }
      scalar(e, t, n, i) {
          let r;
          try {
              switch (t) {
                  case ScalarType.DOUBLE:
                  case ScalarType.FLOAT:
                      if (e === null) return 0;
                      if (e === "NaN") return Number.NaN;
                      if (e === "Infinity") return Number.POSITIVE_INFINITY;
                      if (e === "-Infinity") return Number.NEGATIVE_INFINITY;
                      if (e === "") {
                          r = "empty string";
                          break
                      }
                      if (typeof e == "string" && e.trim().length !== e.length) {
                          r = "extra whitespace";
                          break
                      }
                      if (typeof e != "string" && typeof e != "number") break;
                      let c = Number(e);
                      if (Number.isNaN(c)) {
                          r = "not a number";
                          break
                      }
                      if (!Number.isFinite(c)) {
                          r = "too large or small";
                          break
                      }
                      return t == ScalarType.FLOAT && assertFloat32(c), c;
                  case ScalarType.INT32:
                  case ScalarType.FIXED32:
                  case ScalarType.SFIXED32:
                  case ScalarType.SINT32:
                  case ScalarType.UINT32:
                      if (e === null) return 0;
                      let a;
                      if (typeof e == "number" ? a = e : e === "" ? r = "empty string" : typeof e == "string" && (e.trim().length !== e.length ? r = "extra whitespace" : a = Number(e)), a === void 0) break;
                      return t == ScalarType.UINT32 ? assertUInt32(a) : assertInt32(a), a;
                  case ScalarType.INT64:
                  case ScalarType.SFIXED64:
                  case ScalarType.SINT64:
                      if (e === null) return reflectionLongConvert(PbLong.ZERO, n);
                      if (typeof e != "number" && typeof e != "string") break;
                      return reflectionLongConvert(PbLong.from(e), n);
                  case ScalarType.FIXED64:
                  case ScalarType.UINT64:
                      if (e === null) return reflectionLongConvert(PbULong.ZERO, n);
                      if (typeof e != "number" && typeof e != "string") break;
                      return reflectionLongConvert(PbULong.from(e), n);
                  case ScalarType.BOOL:
                      if (e === null) return !1;
                      if (typeof e != "boolean") break;
                      return e;
                  case ScalarType.STRING:
                      if (e === null) return "";
                      if (typeof e != "string") {
                          r = "extra whitespace";
                          break
                      }
                      try {
                          encodeURIComponent(e)
                      } catch (o) {
                          o = "invalid UTF8";
                          break
                      }
                      return e;
                  case ScalarType.BYTES:
                      if (e === null || e === "") return new Uint8Array(0);
                      if (typeof e != "string") break;
                      return base64Decode(e)
              }
          } catch (c) {
              r = c.message
          }
          this.assert(!1, i + (r ? " - " + r : ""), e)
      }
  };
  var ReflectionJsonWriter = class {
      constructor(e) {
          var t;
          this.fields = (t = e.fields) !== null && t !== void 0 ? t : []
      }
      write(e, t) {
          let n = {},
              i = e;
          for (let r of this.fields) {
              if (!r.oneof) {
                  let s = this.field(r, i[r.localName], t);
                  s !== void 0 && (n[t.useProtoFieldName ? r.name : r.jsonName] = s);
                  continue
              }
              let c = i[r.oneof];
              if (c.oneofKind !== r.localName) continue;
              let a = r.kind == "scalar" || r.kind == "enum" ? Object.assign(Object.assign({}, t), {
                      emitDefaultValues: !0
                  }) : t,
                  o = this.field(r, c[r.localName], a);
              pbAssert(o !== void 0), n[t.useProtoFieldName ? r.name : r.jsonName] = o
          }
          return n
      }
      field(e, t, n) {
          let i;
          if (e.kind == "map") {
              pbAssert(typeof t == "object" && t !== null);
              let r = {};
              switch (e.V.kind) {
                  case "scalar":
                      for (let [o, s] of Object.entries(t)) {
                          let d = this.scalar(e.V.T, s, e.name, !1, !0);
                          pbAssert(d !== void 0), r[o.toString()] = d
                      }
                      break;
                  case "message":
                      let c = e.V.T();
                      for (let [o, s] of Object.entries(t)) {
                          let d = this.message(c, s, e.name, n);
                          pbAssert(d !== void 0), r[o.toString()] = d
                      }
                      break;
                  case "enum":
                      let a = e.V.T();
                      for (let [o, s] of Object.entries(t)) {
                          pbAssert(s === void 0 || typeof s == "number");
                          let d = this.enum(a, s, e.name, !1, !0, n.enumAsInteger);
                          pbAssert(d !== void 0), r[o.toString()] = d
                      }
                      break
              }(n.emitDefaultValues || Object.keys(r).length > 0) && (i = r)
          } else if (e.repeat) {
              pbAssert(Array.isArray(t));
              let r = [];
              switch (e.kind) {
                  case "scalar":
                      for (let o = 0; o < t.length; o++) {
                          let s = this.scalar(e.T, t[o], e.name, e.opt, !0);
                          pbAssert(s !== void 0), r.push(s)
                      }
                      break;
                  case "enum":
                      let c = e.T();
                      for (let o = 0; o < t.length; o++) {
                          pbAssert(t[o] === void 0 || typeof t[o] == "number");
                          let s = this.enum(c, t[o], e.name, e.opt, !0, n.enumAsInteger);
                          pbAssert(s !== void 0), r.push(s)
                      }
                      break;
                  case "message":
                      let a = e.T();
                      for (let o = 0; o < t.length; o++) {
                          let s = this.message(a, t[o], e.name, n);
                          pbAssert(s !== void 0), r.push(s)
                      }
                      break
              }(n.emitDefaultValues || r.length > 0 || n.emitDefaultValues) && (i = r)
          } else switch (e.kind) {
              case "scalar":
                  i = this.scalar(e.T, t, e.name, e.opt, n.emitDefaultValues);
                  break;
              case "enum":
                  i = this.enum(e.T(), t, e.name, e.opt, n.emitDefaultValues, n.enumAsInteger);
                  break;
              case "message":
                  i = this.message(e.T(), t, e.name, n);
                  break
          }
          return i
      }
      enum(e, t, n, i, r, c) {
          if (e[0] == "google.protobuf.NullValue") return !r && !i ? void 0 : null;
          if (t === void 0) {
              pbAssert(i);
              return
          }
          if (!(t === 0 && !r && !i)) return pbAssert(typeof t == "number"), pbAssert(Number.isInteger(t)), c || !e[1].hasOwnProperty(t) ? t : e[2] ? e[2] + e[1][t] : e[1][t]
      }
      message(e, t, n, i) {
          return t === void 0 ? i.emitDefaultValues ? null : void 0 : e.internalJsonWrite(t, i)
      }
      scalar(e, t, n, i, r) {
          if (t === void 0) {
              pbAssert(i);
              return
          }
          let c = r || i;
          switch (e) {
              case ScalarType.INT32:
              case ScalarType.SFIXED32:
              case ScalarType.SINT32:
                  return t === 0 ? c ? 0 : void 0 : (assertInt32(t), t);
              case ScalarType.FIXED32:
              case ScalarType.UINT32:
                  return t === 0 ? c ? 0 : void 0 : (assertUInt32(t), t);
              case ScalarType.FLOAT:
                  assertFloat32(t);
              case ScalarType.DOUBLE:
                  return t === 0 ? c ? 0 : void 0 : (pbAssert(typeof t == "number"), Number.isNaN(t) ? "NaN" : t === Number.POSITIVE_INFINITY ? "Infinity" : t === Number.NEGATIVE_INFINITY ? "-Infinity" : t);
              case ScalarType.STRING:
                  return t === "" ? c ? "" : void 0 : (pbAssert(typeof t == "string"), t);
              case ScalarType.BOOL:
                  return t === !1 ? c ? !1 : void 0 : (pbAssert(typeof t == "boolean"), t);
              case ScalarType.UINT64:
              case ScalarType.FIXED64:
                  pbAssert(typeof t == "number" || typeof t == "string" || typeof t == "bigint");
                  let a = PbULong.from(t);
                  return a.isZero() && !c ? void 0 : a.toString();
              case ScalarType.INT64:
              case ScalarType.SFIXED64:
              case ScalarType.SINT64:
                  pbAssert(typeof t == "number" || typeof t == "string" || typeof t == "bigint");
                  let o = PbLong.from(t);
                  return o.isZero() && !c ? void 0 : o.toString();
              case ScalarType.BYTES:
                  return pbAssert(t instanceof Uint8Array), t.byteLength ? base64Encode(t) : c ? "" : void 0
          }
      }
  };

  function reflectionScalarDefault(l, e = LongType.STRING) {
      switch (l) {
          case ScalarType.BOOL:
              return !1;
          case ScalarType.UINT64:
          case ScalarType.FIXED64:
              return reflectionLongConvert(PbULong.ZERO, e);
          case ScalarType.INT64:
          case ScalarType.SFIXED64:
          case ScalarType.SINT64:
              return reflectionLongConvert(PbLong.ZERO, e);
          case ScalarType.DOUBLE:
          case ScalarType.FLOAT:
              return 0;
          case ScalarType.BYTES:
              return new Uint8Array(0);
          case ScalarType.STRING:
              return "";
          default:
              return 0
      }
  }
  var ReflectionBinaryReader = class {
      constructor(e) {
          this.info = e
      }
      prepare() {
          var e;
          if (!this.fieldNoToField) {
              let t = (e = this.info.fields) !== null && e !== void 0 ? e : [];
              this.fieldNoToField = new Map(t.map(n => [n.no, n]))
          }
      }
      read(e, t, n, i) {
          this.prepare();
          let r = i === void 0 ? e.len : e.pos + i;
          for (; e.pos < r;) {
              let [c, a] = e.tag(), o = this.fieldNoToField.get(c);
              if (!o) {
                  let b = n.readUnknownField;
                  if (b == "throw") throw new Error(`Unknown field ${c} (wire type ${a}) for ${this.info.typeName}`);
                  let m = e.skip(a);
                  b !== !1 && (b === !0 ? UnknownFieldHandler.onRead : b)(this.info.typeName, t, c, a, m);
                  continue
              }
              let s = t,
                  d = o.repeat,
                  g = o.localName;
              switch (o.oneof && (s = s[o.oneof], s.oneofKind !== g && (s = t[o.oneof] = {
                      oneofKind: g
                  })), o.kind) {
                  case "scalar":
                  case "enum":
                      let b = o.kind == "enum" ? ScalarType.INT32 : o.T,
                          m = o.kind == "scalar" ? o.L : void 0;
                      if (d) {
                          let S = s[g];
                          if (a == WireType.LengthDelimited && b != ScalarType.STRING && b != ScalarType.BYTES) {
                              let k = e.uint32() + e.pos;
                              for (; e.pos < k;) S.push(this.scalar(e, b, m))
                          } else S.push(this.scalar(e, b, m))
                      } else s[g] = this.scalar(e, b, m);
                      break;
                  case "message":
                      if (d) {
                          let S = s[g],
                              k = o.T().internalBinaryRead(e, e.uint32(), n);
                          S.push(k)
                      } else s[g] = o.T().internalBinaryRead(e, e.uint32(), n, s[g]);
                      break;
                  case "map":
                      let [B, D] = this.mapEntry(o, e, n);
                      s[g][B] = D;
                      break
              }
          }
      }
      mapEntry(e, t, n) {
          let i = t.uint32(),
              r = t.pos + i,
              c, a;
          for (; t.pos < r;) {
              let [o, s] = t.tag();
              switch (o) {
                  case 1:
                      e.K == ScalarType.BOOL ? c = t.bool().toString() : c = this.scalar(t, e.K, LongType.STRING);
                      break;
                  case 2:
                      switch (e.V.kind) {
                          case "scalar":
                              a = this.scalar(t, e.V.T, e.V.L);
                              break;
                          case "enum":
                              a = t.int32();
                              break;
                          case "message":
                              a = e.V.T().internalBinaryRead(t, t.uint32(), n);
                              break
                      }
                      break;
                  default:
                      throw new Error(`Unknown field ${o} (wire type ${s}) in map entry for ${this.info.typeName}#${e.name}`)
              }
          }
          if (c === void 0) {
              let o = reflectionScalarDefault(e.K);
              c = e.K == ScalarType.BOOL ? o.toString() : o
          }
          if (a === void 0) switch (e.V.kind) {
              case "scalar":
                  a = reflectionScalarDefault(e.V.T, e.V.L);
                  break;
              case "enum":
                  a = 0;
                  break;
              case "message":
                  a = e.V.T().create();
                  break
          }
          return [c, a]
      }
      scalar(e, t, n) {
          switch (t) {
              case ScalarType.INT32:
                  return e.int32();
              case ScalarType.STRING:
                  return e.string();
              case ScalarType.BOOL:
                  return e.bool();
              case ScalarType.DOUBLE:
                  return e.double();
              case ScalarType.FLOAT:
                  return e.float();
              case ScalarType.INT64:
                  return reflectionLongConvert(e.int64(), n);
              case ScalarType.UINT64:
                  return reflectionLongConvert(e.uint64(), n);
              case ScalarType.FIXED64:
                  return reflectionLongConvert(e.fixed64(), n);
              case ScalarType.FIXED32:
                  return e.fixed32();
              case ScalarType.BYTES:
                  return e.bytes();
              case ScalarType.UINT32:
                  return e.uint32();
              case ScalarType.SFIXED32:
                  return e.sfixed32();
              case ScalarType.SFIXED64:
                  return reflectionLongConvert(e.sfixed64(), n);
              case ScalarType.SINT32:
                  return e.sint32();
              case ScalarType.SINT64:
                  return reflectionLongConvert(e.sint64(), n)
          }
      }
  };
  var ReflectionBinaryWriter = class {
      constructor(e) {
          this.info = e
      }
      prepare() {
          if (!this.fields) {
              let e = this.info.fields ? this.info.fields.concat() : [];
              this.fields = e.sort((t, n) => t.no - n.no)
          }
      }
      write(e, t, n) {
          this.prepare();
          for (let r of this.fields) {
              let c, a, o = r.repeat,
                  s = r.localName;
              if (r.oneof) {
                  let d = e[r.oneof];
                  if (d.oneofKind !== s) continue;
                  c = d[s], a = !0
              } else c = e[s], a = !1;
              switch (r.kind) {
                  case "scalar":
                  case "enum":
                      let d = r.kind == "enum" ? ScalarType.INT32 : r.T;
                      if (o)
                          if (pbAssert(Array.isArray(c)), o == RepeatType.PACKED) this.packed(t, d, r.no, c);
                          else
                              for (let g of c) this.scalar(t, d, r.no, g, !0);
                      else c === void 0 ? pbAssert(r.opt) : this.scalar(t, d, r.no, c, a || r.opt);
                      break;
                  case "message":
                      if (o) {
                          pbAssert(Array.isArray(c));
                          for (let g of c) this.message(t, n, r.T(), r.no, g)
                      } else this.message(t, n, r.T(), r.no, c);
                      break;
                  case "map":
                      pbAssert(typeof c == "object" && c !== null);
                      for (let [g, b] of Object.entries(c)) this.mapEntry(t, n, r, g, b);
                      break
              }
          }
          let i = n.writeUnknownFields;
          i !== !1 && (i === !0 ? UnknownFieldHandler.onWrite : i)(this.info.typeName, e, t)
      }
      mapEntry(e, t, n, i, r) {
          e.tag(n.no, WireType.LengthDelimited), e.fork();
          let c = i;
          switch (n.K) {
              case ScalarType.INT32:
              case ScalarType.FIXED32:
              case ScalarType.UINT32:
              case ScalarType.SFIXED32:
              case ScalarType.SINT32:
                  c = Number.parseInt(i);
                  break;
              case ScalarType.BOOL:
                  pbAssert(i == "true" || i == "false"), c = i == "true";
                  break
          }
          switch (this.scalar(e, n.K, 1, c, !0), n.V.kind) {
              case "scalar":
                  this.scalar(e, n.V.T, 2, r, !0);
                  break;
              case "enum":
                  this.scalar(e, ScalarType.INT32, 2, r, !0);
                  break;
              case "message":
                  this.message(e, t, n.V.T(), 2, r);
                  break
          }
          e.join()
      }
      message(e, t, n, i, r) {
          r !== void 0 && (n.internalBinaryWrite(r, e.tag(i, WireType.LengthDelimited).fork(), t), e.join())
      }
      scalar(e, t, n, i, r) {
          let [c, a, o] = this.scalarInfo(t, i);
          (!o || r) && (e.tag(n, c), e[a](i))
      }
      packed(e, t, n, i) {
          if (!i.length) return;
          pbAssert(t !== ScalarType.BYTES && t !== ScalarType.STRING), e.tag(n, WireType.LengthDelimited), e.fork();
          let [, r] = this.scalarInfo(t);
          for (let c = 0; c < i.length; c++) e[r](i[c]);
          e.join()
      }
      scalarInfo(e, t) {
          let n = WireType.Varint,
              i, r = t === void 0,
              c = t === 0;
          switch (e) {
              case ScalarType.INT32:
                  i = "int32";
                  break;
              case ScalarType.STRING:
                  c = r || !t.length, n = WireType.LengthDelimited, i = "string";
                  break;
              case ScalarType.BOOL:
                  c = t === !1, i = "bool";
                  break;
              case ScalarType.UINT32:
                  i = "uint32";
                  break;
              case ScalarType.DOUBLE:
                  n = WireType.Bit64, i = "double";
                  break;
              case ScalarType.FLOAT:
                  n = WireType.Bit32, i = "float";
                  break;
              case ScalarType.INT64:
                  c = r || PbLong.from(t).isZero(), i = "int64";
                  break;
              case ScalarType.UINT64:
                  c = r || PbULong.from(t).isZero(), i = "uint64";
                  break;
              case ScalarType.FIXED64:
                  c = r || PbULong.from(t).isZero(), n = WireType.Bit64, i = "fixed64";
                  break;
              case ScalarType.BYTES:
                  c = r || !t.byteLength, n = WireType.LengthDelimited, i = "bytes";
                  break;
              case ScalarType.FIXED32:
                  n = WireType.Bit32, i = "fixed32";
                  break;
              case ScalarType.SFIXED32:
                  n = WireType.Bit32, i = "sfixed32";
                  break;
              case ScalarType.SFIXED64:
                  c = r || PbLong.from(t).isZero(), n = WireType.Bit64, i = "sfixed64";
                  break;
              case ScalarType.SINT32:
                  i = "sint32";
                  break;
              case ScalarType.SINT64:
                  c = r || PbLong.from(t).isZero(), i = "sint64";
                  break
          }
          return [n, i, r || c]
      }
  };

  function reflectionCreate(l) {
      let e = l.messagePrototype ? Object.create(l.messagePrototype) : Object.defineProperty({}, MESSAGE_TYPE_SYMBOL, {
          value: l
      });
      for (let t of l.fields) {
          let n = t.localName;
          if (!t.opt)
              if (t.oneof) e[t.oneof] = {
                  oneofKind: void 0
              };
              else if (t.repeat) e[n] = [];
          else switch (t.kind) {
              case "scalar":
                  e[n] = reflectionScalarDefault(t.T, t.L);
                  break;
              case "enum":
                  e[n] = 0;
                  break;
              case "map":
                  e[n] = {};
                  break
          }
      }
      return e
  }

  function reflectionMergePartial(l, e, t) {
      let n, i = t,
          r;
      for (let c of l.fields) {
          let a = c.localName;
          if (c.oneof) {
              let o = i[c.oneof];
              if (o?.oneofKind == null) continue;
              if (n = o[a], r = e[c.oneof], r.oneofKind = o.oneofKind, n == null) {
                  delete r[a];
                  continue
              }
          } else if (n = i[a], r = e, n == null) continue;
          switch (c.repeat && (r[a].length = n.length), c.kind) {
              case "scalar":
              case "enum":
                  if (c.repeat)
                      for (let s = 0; s < n.length; s++) r[a][s] = n[s];
                  else r[a] = n;
                  break;
              case "message":
                  let o = c.T();
                  if (c.repeat)
                      for (let s = 0; s < n.length; s++) r[a][s] = o.create(n[s]);
                  else r[a] === void 0 ? r[a] = o.create(n) : o.mergePartial(r[a], n);
                  break;
              case "map":
                  switch (c.V.kind) {
                      case "scalar":
                      case "enum":
                          Object.assign(r[a], n);
                          break;
                      case "message":
                          let s = c.V.T();
                          for (let d of Object.keys(n)) r[a][d] = s.create(n[d]);
                          break
                  }
                  break
          }
      }
  }

  function reflectionEquals(l, e, t) {
      if (e === t) return !0;
      if (!e || !t) return !1;
      for (let n of l.fields) {
          let i = n.localName,
              r = n.oneof ? e[n.oneof][i] : e[i],
              c = n.oneof ? t[n.oneof][i] : t[i];
          switch (n.kind) {
              case "enum":
              case "scalar":
                  let a = n.kind == "enum" ? ScalarType.INT32 : n.T;
                  if (!(n.repeat ? equalsRepeatedPrimitive(a, r, c) : equalsPrimitive(a, r, c))) return !1;
                  break;
              case "map":
                  if (!(n.V.kind == "message" ? equalsRepeatedMessage(n.V.T(), objectValues(r), objectValues(c)) : equalsRepeatedPrimitive(n.V.kind == "enum" ? ScalarType.INT32 : n.V.T, objectValues(r), objectValues(c)))) return !1;
                  break;
              case "message":
                  let o = n.T();
                  if (!(n.repeat ? equalsRepeatedMessage(o, r, c) : o.equals(r, c))) return !1;
                  break
          }
      }
      return !0
  }
  var objectValues = Object.values;

  function equalsPrimitive(l, e, t) {
      if (e === t) return !0;
      if (l !== ScalarType.BYTES) return !1;
      let n = e,
          i = t;
      if (n.length !== i.length) return !1;
      for (let r = 0; r < n.length; r++)
          if (n[r] != i[r]) return !1;
      return !0
  }

  function equalsRepeatedPrimitive(l, e, t) {
      if (e.length !== t.length) return !1;
      for (let n = 0; n < e.length; n++)
          if (!equalsPrimitive(l, e[n], t[n])) return !1;
      return !0
  }

  function equalsRepeatedMessage(l, e, t) {
      if (e.length !== t.length) return !1;
      for (let n = 0; n < e.length; n++)
          if (!l.equals(e[n], t[n])) return !1;
      return !0
  }
  var baseMessagePrototypeDescriptors = Object.getOwnPropertyDescriptors(Object.getPrototypeOf({})),
      MessageType = class {
          constructor(e, t, n) {
              this.defaultCheckDepth = 16, this.typeName = e, this.fields = t.map(normalizeFieldInfo), this.options = n ?? {}, this.messagePrototype = Object.create(null, Object.assign(Object.assign({}, baseMessagePrototypeDescriptors), {
                  [MESSAGE_TYPE_SYMBOL]: {
                      value: this
                  }
              })), this.refTypeCheck = new ReflectionTypeCheck(this), this.refJsonReader = new ReflectionJsonReader(this), this.refJsonWriter = new ReflectionJsonWriter(this), this.refBinReader = new ReflectionBinaryReader(this), this.refBinWriter = new ReflectionBinaryWriter(this)
          }
          create(e) {
              let t = reflectionCreate(this);
              return e !== void 0 && reflectionMergePartial(this, t, e), t
          }
          clone(e) {
              let t = this.create();
              return reflectionMergePartial(this, t, e), t
          }
          equals(e, t) {
              return reflectionEquals(this, e, t)
          }
          is(e, t = this.defaultCheckDepth) {
              return this.refTypeCheck.is(e, t, !1)
          }
          isAssignable(e, t = this.defaultCheckDepth) {
              return this.refTypeCheck.is(e, t, !0)
          }
          mergePartial(e, t) {
              reflectionMergePartial(this, e, t)
          }
          fromBinary(e, t) {
              let n = binaryReadOptions(t);
              return this.internalBinaryRead(n.readerFactory(e), e.byteLength, n)
          }
          fromJson(e, t) {
              return this.internalJsonRead(e, jsonReadOptions(t))
          }
          fromJsonString(e, t) {
              let n = JSON.parse(e);
              return this.fromJson(n, t)
          }
          toJson(e, t) {
              return this.internalJsonWrite(e, jsonWriteOptions(t))
          }
          toJsonString(e, t) {
              var n;
              let i = this.toJson(e, t);
              return JSON.stringify(i, null, (n = t?.prettySpaces) !== null && n !== void 0 ? n : 0)
          }
          toBinary(e, t) {
              let n = binaryWriteOptions(t);
              return this.internalBinaryWrite(e, n.writerFactory(), n).finish()
          }
          internalJsonRead(e, t, n) {
              if (e !== null && typeof e == "object" && !Array.isArray(e)) {
                  let i = n ?? this.create();
                  return this.refJsonReader.read(e, i, t), i
              }
              throw new Error(`Unable to parse message ${this.typeName} from JSON ${typeofJsonValue(e)}.`)
          }
          internalJsonWrite(e, t) {
              return this.refJsonWriter.write(e, t)
          }
          internalBinaryWrite(e, t, n) {
              return this.refBinWriter.write(e, t, n), t
          }
          internalBinaryRead(e, t, n, i) {
              let r = i ?? this.create();
              return this.refBinReader.read(e, r, n, t), r
          }
      };

  // --- YouTube InnerTube Protobuf Schemas ---

  // --- Common YouTube Component Schemas ---
  class LabelType extends MessageType {
    constructor() {
        super("youtube.component.Label", [{
            no: 1,
            name: "runs",
            kind: "message",
            repeat: 1,
            T: () => RunMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.runs = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.runs.push(RunMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.runs.length; r++) RunMessage.internalBinaryWrite(e.runs[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const LabelMessage = new LabelType();

  class RunType extends MessageType {
    constructor() {
        super("youtube.component.Run", [{
            no: 1,
            name: "text",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.text = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.text = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.text !== "" && t.tag(1, WireType.LengthDelimited).string(e.text);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const RunMessage = new RunType();

  class ResponseContextType extends MessageType {
    constructor() {
        super("youtube.component.ResponseContext", [{
            no: 6,
            name: "serviceTrackingParams",
            kind: "message",
            repeat: 1,
            T: () => ServiceTrackingParamMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.serviceTrackingParams = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 6:
                    r.serviceTrackingParams.push(ServiceTrackingParamMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.serviceTrackingParams.length; r++) ServiceTrackingParamMessage.internalBinaryWrite(e.serviceTrackingParams[r], t.tag(6, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ResponseContextMessage = new ResponseContextType();

  class ServiceTrackingParamType extends MessageType {
    constructor() {
        super("youtube.component.ServiceTrackingParam", [{
            no: 1,
            name: "service",
            kind: "scalar",
            T: 5
        }, {
            no: 2,
            name: "params",
            kind: "message",
            repeat: 1,
            T: () => ParamMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.service = 0, t.params = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.service = e.int32();
                    break;
                case 2:
                    r.params.push(ParamMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.service !== 0 && t.tag(1, WireType.Varint).int32(e.service);
        for (let r = 0; r < e.params.length; r++) ParamMessage.internalBinaryWrite(e.params[r], t.tag(2, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ServiceTrackingParamMessage = new ServiceTrackingParamType();

  class ParamType extends MessageType {
    constructor() {
        super("youtube.component.Param", [{
            no: 1,
            name: "key",
            kind: "scalar",
            T: 9
        }, {
            no: 2,
            name: "value",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.key = "", t.value = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.key = e.string();
                    break;
                case 2:
                    r.value = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.key !== "" && t.tag(1, WireType.LengthDelimited).string(e.key), e.value !== "" && t.tag(2, WireType.LengthDelimited).string(e.value);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ParamMessage = new ParamType();


  // --- Browse Endpoint Schemas ---
  class BrowseType extends MessageType {
    constructor() {
        super("youtube.response.browse.Browse", [{
            no: 1,
            name: "responseContext",
            kind: "message",
            T: () => ResponseContextMessage
        }, {
            no: 9,
            name: "content",
            kind: "message",
            T: () => BrowseContentMessage
        }, {
            no: 10,
            name: "onResponseReceivedAction",
            kind: "message",
            T: () => BrowseContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.responseContext = ResponseContextMessage.internalBinaryRead(e, e.uint32(), n, r.responseContext);
                    break;
                case 9:
                    r.content = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.content);
                    break;
                case 10:
                    r.onResponseReceivedAction = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.onResponseReceivedAction);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.responseContext && ResponseContextMessage.internalBinaryWrite(e.responseContext, t.tag(1, WireType.LengthDelimited).fork(), n).join(), e.content && BrowseContentMessage.internalBinaryWrite(e.content, t.tag(9, WireType.LengthDelimited).fork(), n).join(), e.onResponseReceivedAction && BrowseContentMessage.internalBinaryWrite(e.onResponseReceivedAction, t.tag(10, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BrowseMessage = new BrowseType();

  class BrowseContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.Content", [{
            no: 58173949,
            name: "singleColumnResultsRenderer",
            kind: "message",
            T: () => SingleColumnResultsRendererMessage
        }, {
            no: 153515154,
            name: "elementRenderer",
            kind: "message",
            T: () => ElementRendererMessage
        }, {
            no: 49399797,
            name: "sectionListRenderer",
            kind: "message",
            T: () => SectionListRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 58173949:
                    r.singleColumnResultsRenderer = SingleColumnResultsRendererMessage.internalBinaryRead(e, e.uint32(), n, r.singleColumnResultsRenderer);
                    break;
                case 153515154:
                    r.elementRenderer = ElementRendererMessage.internalBinaryRead(e, e.uint32(), n, r.elementRenderer);
                    break;
                case 49399797:
                    r.sectionListRenderer = SectionListRendererMessage.internalBinaryRead(e, e.uint32(), n, r.sectionListRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.singleColumnResultsRenderer && SingleColumnResultsRendererMessage.internalBinaryWrite(e.singleColumnResultsRenderer, t.tag(58173949, WireType.LengthDelimited).fork(), n).join(), e.elementRenderer && ElementRendererMessage.internalBinaryWrite(e.elementRenderer, t.tag(153515154, WireType.LengthDelimited).fork(), n).join(), e.sectionListRenderer && SectionListRendererMessage.internalBinaryWrite(e.sectionListRenderer, t.tag(49399797, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BrowseContentMessage = new BrowseContentType();

  class SingleColumnResultsRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.SingleColumnResultsRenderer", [{
            no: 1,
            name: "tabs",
            kind: "message",
            repeat: 1,
            T: () => BrowseTabSupportedRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.tabs = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.tabs.push(BrowseTabSupportedRendererMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.tabs.length; r++) BrowseTabSupportedRendererMessage.internalBinaryWrite(e.tabs[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SingleColumnResultsRendererMessage = new SingleColumnResultsRendererType();

  class BrowseTabSupportedRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.BrowseTabSupportedRenderer", [{
            no: 58174010,
            name: "tabRenderer",
            kind: "message",
            T: () => TabRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 58174010:
                    r.tabRenderer = TabRendererMessage.internalBinaryRead(e, e.uint32(), n, r.tabRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.tabRenderer && TabRendererMessage.internalBinaryWrite(e.tabRenderer, t.tag(58174010, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BrowseTabSupportedRendererMessage = new BrowseTabSupportedRendererType();

  class TabRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.TabRenderer", [{
            no: 4,
            name: "content",
            kind: "message",
            T: () => BrowseContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 4:
                    r.content = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.content);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.content && BrowseContentMessage.internalBinaryWrite(e.content, t.tag(4, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TabRendererMessage = new TabRendererType();

  class SectionListRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.SectionListRenderer", [{
            no: 1,
            name: "sectionListSupportedRenderers",
            kind: "message",
            repeat: 1,
            T: () => SectionListSupportedRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.sectionListSupportedRenderers = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.sectionListSupportedRenderers.push(SectionListSupportedRendererMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.sectionListSupportedRenderers.length; r++) SectionListSupportedRendererMessage.internalBinaryWrite(e.sectionListSupportedRenderers[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SectionListRendererMessage = new SectionListRendererType();

  class SectionListSupportedRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.SectionListSupportedRenderer", [{
            no: 50195462,
            name: "itemSectionRenderer",
            kind: "message",
            T: () => ItemSectionRendererMessage
        }, {
            no: 51845067,
            name: "shelfRenderer",
            kind: "message",
            T: () => ShelfRendererMessage
        }, {
            no: 221496734,
            name: "musicDescriptionShelfRenderer",
            kind: "message",
            T: () => MusicDescriptionShelfRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 50195462:
                    r.itemSectionRenderer = ItemSectionRendererMessage.internalBinaryRead(e, e.uint32(), n, r.itemSectionRenderer);
                    break;
                case 51845067:
                    r.shelfRenderer = ShelfRendererMessage.internalBinaryRead(e, e.uint32(), n, r.shelfRenderer);
                    break;
                case 221496734:
                    r.musicDescriptionShelfRenderer = MusicDescriptionShelfRendererMessage.internalBinaryRead(e, e.uint32(), n, r.musicDescriptionShelfRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.itemSectionRenderer && ItemSectionRendererMessage.internalBinaryWrite(e.itemSectionRenderer, t.tag(50195462, WireType.LengthDelimited).fork(), n).join(), e.shelfRenderer && ShelfRendererMessage.internalBinaryWrite(e.shelfRenderer, t.tag(51845067, WireType.LengthDelimited).fork(), n).join(), e.musicDescriptionShelfRenderer && MusicDescriptionShelfRendererMessage.internalBinaryWrite(e.musicDescriptionShelfRenderer, t.tag(221496734, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SectionListSupportedRendererMessage = new SectionListSupportedRendererType();

  class ItemSectionRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.ItemSectionRenderer", [{
            no: 1,
            name: "richItemContents",
            kind: "message",
            repeat: 1,
            T: () => RichItemContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.richItemContents = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.richItemContents.push(RichItemContentMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.richItemContents.length; r++) RichItemContentMessage.internalBinaryWrite(e.richItemContents[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ItemSectionRendererMessage = new ItemSectionRendererType();

  class RichItemContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.RichItemContent", [{
            no: 153515154,
            name: "videoWithContextRenderer",
            kind: "message",
            T: () => ElementRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 153515154:
                    r.videoWithContextRenderer = ElementRendererMessage.internalBinaryRead(e, e.uint32(), n, r.videoWithContextRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videoWithContextRenderer && ElementRendererMessage.internalBinaryWrite(e.videoWithContextRenderer, t.tag(153515154, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const RichItemContentMessage = new RichItemContentType();

  class ElementRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.ElementRenderer", [{
            no: 172660663,
            name: "videoRendererContent",
            kind: "message",
            T: () => VideoRendererContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 172660663:
                    r.videoRendererContent = VideoRendererContentMessage.internalBinaryRead(e, e.uint32(), n, r.videoRendererContent);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videoRendererContent && VideoRendererContentMessage.internalBinaryWrite(e.videoRendererContent, t.tag(172660663, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ElementRendererMessage = new ElementRendererType();

  class VideoRendererContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.VideoRendererContent", [{
            no: 1,
            name: "videoInfo",
            kind: "message",
            T: () => VideoInfoMessage
        }, {
            no: 2,
            name: "renderInfo",
            kind: "message",
            T: () => RenderInfoMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.videoInfo = VideoInfoMessage.internalBinaryRead(e, e.uint32(), n, r.videoInfo);
                    break;
                case 2:
                    r.renderInfo = RenderInfoMessage.internalBinaryRead(e, e.uint32(), n, r.renderInfo);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videoInfo && VideoInfoMessage.internalBinaryWrite(e.videoInfo, t.tag(1, WireType.LengthDelimited).fork(), n).join(), e.renderInfo && RenderInfoMessage.internalBinaryWrite(e.renderInfo, t.tag(2, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const VideoRendererContentMessage = new VideoRendererContentType();

  class VideoInfoType extends MessageType {
    constructor() {
        super("youtube.response.browse.VideoInfo", [{
            no: 168777401,
            name: "videoContext",
            kind: "message",
            T: () => VideoContextMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 168777401:
                    r.videoContext = VideoContextMessage.internalBinaryRead(e, e.uint32(), n, r.videoContext);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videoContext && VideoContextMessage.internalBinaryWrite(e.videoContext, t.tag(168777401, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const VideoInfoMessage = new VideoInfoType();

  class VideoContextType extends MessageType {
    constructor() {
        super("youtube.response.browse.VideoContext", [{
            no: 5,
            name: "videoContent",
            kind: "message",
            T: () => VideoContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 5:
                    r.videoContent = VideoContentMessage.internalBinaryRead(e, e.uint32(), n, r.videoContent);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videoContent && VideoContentMessage.internalBinaryWrite(e.videoContent, t.tag(5, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const VideoContextMessage = new VideoContextType();

  class VideoContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.VideoContent", [{
            no: 465160965,
            name: "timedLyricsRender",
            kind: "message",
            T: () => TimedLyricsRenderMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 465160965:
                    r.timedLyricsRender = TimedLyricsRenderMessage.internalBinaryRead(e, e.uint32(), n, r.timedLyricsRender);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.timedLyricsRender && TimedLyricsRenderMessage.internalBinaryWrite(e.timedLyricsRender, t.tag(465160965, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const VideoContentMessage = new VideoContentType();

  class TimedLyricsRenderType extends MessageType {
    constructor() {
        super("youtube.response.browse.TimedLyricsRender", [{
            no: 4,
            name: "timedLyricsContent",
            kind: "message",
            T: () => TimedLyricsContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 4:
                    r.timedLyricsContent = TimedLyricsContentMessage.internalBinaryRead(e, e.uint32(), n, r.timedLyricsContent);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.timedLyricsContent && TimedLyricsContentMessage.internalBinaryWrite(e.timedLyricsContent, t.tag(4, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TimedLyricsRenderMessage = new TimedLyricsRenderType();

  class TimedLyricsContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.TimedLyricsContent", [{
            no: 1,
            name: "runs",
            kind: "message",
            repeat: 1,
            T: () => RunMessage
        }, {
            no: 2,
            name: "footerLabel",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.runs = [], t.footerLabel = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.runs.push(RunMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 2:
                    r.footerLabel = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.runs.length; r++) RunMessage.internalBinaryWrite(e.runs[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        e.footerLabel !== "" && t.tag(2, WireType.LengthDelimited).string(e.footerLabel);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TimedLyricsContentMessage = new TimedLyricsContentType();

  class RenderInfoType extends MessageType {
    constructor() {
        super("youtube.response.browse.RenderInfo", [{
            no: 183314536,
            name: "layoutRender",
            kind: "message",
            T: () => LayoutRenderMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 183314536:
                    r.layoutRender = LayoutRenderMessage.internalBinaryRead(e, e.uint32(), n, r.layoutRender);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.layoutRender && LayoutRenderMessage.internalBinaryWrite(e.layoutRender, t.tag(183314536, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const RenderInfoMessage = new RenderInfoType();

  class LayoutRenderType extends MessageType {
    constructor() {
        super("youtube.response.browse.LayoutRender", [{
            no: 1,
            name: "eml",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.eml = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.eml = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.eml !== "" && t.tag(1, WireType.LengthDelimited).string(e.eml);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const LayoutRenderMessage = new LayoutRenderType();

  class ShelfRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.ShelfRenderer", [{
            no: 5,
            name: "richSectionContent",
            kind: "message",
            T: () => RichSectionContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 5:
                    r.richSectionContent = RichSectionContentMessage.internalBinaryRead(e, e.uint32(), n, r.richSectionContent);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.richSectionContent && RichSectionContentMessage.internalBinaryWrite(e.richSectionContent, t.tag(5, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ShelfRendererMessage = new ShelfRendererType();

  class RichSectionContentType extends MessageType {
    constructor() {
        super("youtube.response.browse.RichSectionContent", [{
            no: 51431404,
            name: "reelShelfRenderer",
            kind: "message",
            T: () => ReelShelfRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 51431404:
                    r.reelShelfRenderer = ReelShelfRendererMessage.internalBinaryRead(e, e.uint32(), n, r.reelShelfRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.reelShelfRenderer && ReelShelfRendererMessage.internalBinaryWrite(e.reelShelfRenderer, t.tag(51431404, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const RichSectionContentMessage = new RichSectionContentType();

  class ReelShelfRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.ReelShelfRenderer", [{
            no: 1,
            name: "richItemContents",
            kind: "message",
            repeat: 1,
            T: () => RichItemContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.richItemContents = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.richItemContents.push(RichItemContentMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.richItemContents.length; r++) RichItemContentMessage.internalBinaryWrite(e.richItemContents[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ReelShelfRendererMessage = new ReelShelfRendererType();

  class MusicDescriptionShelfRendererType extends MessageType {
    constructor() {
        super("youtube.response.browse.MusicDescriptionShelfRenderer", [{
            no: 3,
            name: "description",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 10,
            name: "footer",
            kind: "message",
            T: () => LabelMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 3:
                    r.description = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.description);
                    break;
                case 10:
                    r.footer = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.footer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.description && LabelMessage.internalBinaryWrite(e.description, t.tag(3, WireType.LengthDelimited).fork(), n).join(), e.footer && LabelMessage.internalBinaryWrite(e.footer, t.tag(10, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const MusicDescriptionShelfRendererMessage = new MusicDescriptionShelfRendererType();


  // --- Next Endpoint Schemas ---
  class NextType extends MessageType {
    constructor() {
        super("youtube.response.next.Next", [{
            no: 7,
            name: "content",
            kind: "message",
            T: () => NextContentMessage
        }, {
            no: 8,
            name: "onResponseReceivedAction",
            kind: "message",
            T: () => BrowseContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 7:
                    r.content = NextContentMessage.internalBinaryRead(e, e.uint32(), n, r.content);
                    break;
                case 8:
                    r.onResponseReceivedAction = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.onResponseReceivedAction);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.content && NextContentMessage.internalBinaryWrite(e.content, t.tag(7, WireType.LengthDelimited).fork(), n).join(), e.onResponseReceivedAction && BrowseContentMessage.internalBinaryWrite(e.onResponseReceivedAction, t.tag(8, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const NextMessage = new NextType();

  class NextContentType extends MessageType {
    constructor() {
        super("youtube.response.next.Content", [{
            no: 51779735,
            name: "nextResult",
            kind: "message",
            T: () => NextResultMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 51779735:
                    r.nextResult = NextResultMessage.internalBinaryRead(e, e.uint32(), n, r.nextResult);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.nextResult && NextResultMessage.internalBinaryWrite(e.nextResult, t.tag(51779735, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const NextContentMessage = new NextContentType();

  class NextResultType extends MessageType {
    constructor() {
        super("youtube.response.next.NextResult", [{
            no: 1,
            name: "content",
            kind: "message",
            T: () => BrowseContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.content = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.content);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.content && BrowseContentMessage.internalBinaryWrite(e.content, t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const NextResultMessage = new NextResultType();


  // --- Search Endpoint Schemas ---
  class SearchType extends MessageType {
    constructor() {
        super("youtube.response.search.Search", [{
            no: 4,
            name: "content",
            kind: "message",
            T: () => BrowseContentMessage
        }, {
            no: 7,
            name: "onResponseReceivedCommand",
            kind: "message",
            T: () => OnResponseReceivedCommandMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 4:
                    r.content = BrowseContentMessage.internalBinaryRead(e, e.uint32(), n, r.content);
                    break;
                case 7:
                    r.onResponseReceivedCommand = OnResponseReceivedCommandMessage.internalBinaryRead(e, e.uint32(), n, r.onResponseReceivedCommand);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.content && BrowseContentMessage.internalBinaryWrite(e.content, t.tag(4, WireType.LengthDelimited).fork(), n).join(), e.onResponseReceivedCommand && OnResponseReceivedCommandMessage.internalBinaryWrite(e.onResponseReceivedCommand, t.tag(7, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SearchMessage = new SearchType();

  class OnResponseReceivedCommandType extends MessageType {
    constructor() {
        super("youtube.response.search.OnResponseReceivedCommand", [{
            no: 50195462,
            name: "itemSectionRenderer",
            kind: "message",
            T: () => ItemSectionRendererMessage
        }, {
            no: 49399797,
            name: "appendContinuationItemsAction",
            kind: "message",
            T: () => SectionListRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 50195462:
                    r.itemSectionRenderer = ItemSectionRendererMessage.internalBinaryRead(e, e.uint32(), n, r.itemSectionRenderer);
                    break;
                case 49399797:
                    r.appendContinuationItemsAction = SectionListRendererMessage.internalBinaryRead(e, e.uint32(), n, r.appendContinuationItemsAction);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.itemSectionRenderer && ItemSectionRendererMessage.internalBinaryWrite(e.itemSectionRenderer, t.tag(50195462, WireType.LengthDelimited).fork(), n).join(), e.appendContinuationItemsAction && SectionListRendererMessage.internalBinaryWrite(e.appendContinuationItemsAction, t.tag(49399797, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const OnResponseReceivedCommandMessage = new OnResponseReceivedCommandType();


  // --- Shorts (reel_watch_sequence) Endpoint Schemas ---
  class ShortsType extends MessageType {
    constructor() {
        super("youtube.response.shorts.Shorts", [{
            no: 2,
            name: "entries",
            kind: "message",
            repeat: 1,
            T: () => EntryMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.entries = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 2:
                    r.entries.push(EntryMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.entries.length; r++) EntryMessage.internalBinaryWrite(e.entries[r], t.tag(2, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ShortsMessage = new ShortsType();

  class EntryType extends MessageType {
    constructor() {
        super("youtube.response.shorts.Entry", [{
            no: 1,
            name: "command",
            kind: "message",
            T: () => CommandMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.command = CommandMessage.internalBinaryRead(e, e.uint32(), n, r.command);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.command && CommandMessage.internalBinaryWrite(e.command, t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const EntryMessage = new EntryType();

  class CommandType extends MessageType {
    constructor() {
        super("youtube.response.shorts.Command", [{
            no: 139608561,
            name: "reelWatchEndpoint",
            kind: "message",
            T: () => ReelWatchEndpointMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 139608561:
                    r.reelWatchEndpoint = ReelWatchEndpointMessage.internalBinaryRead(e, e.uint32(), n, r.reelWatchEndpoint);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.reelWatchEndpoint && ReelWatchEndpointMessage.internalBinaryWrite(e.reelWatchEndpoint, t.tag(139608561, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const CommandMessage = new CommandType();

  class ReelWatchEndpointType extends MessageType {
    constructor() {
        super("youtube.response.shorts.ReelWatchEndpoint", [{
            no: 8,
            name: "overlay",
            kind: "message",
            T: () => OverlayMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 8:
                    r.overlay = OverlayMessage.internalBinaryRead(e, e.uint32(), n, r.overlay);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.overlay && OverlayMessage.internalBinaryWrite(e.overlay, t.tag(8, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ReelWatchEndpointMessage = new ReelWatchEndpointType();

  class OverlayType extends MessageType {
    constructor() {
        super("youtube.response.shorts.Overlay", [{
            no: 139970731,
            name: "reelPlayerOverlayRenderer",
            kind: "message",
            T: () => ReelPlayerOverlayRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 139970731:
                    r.reelPlayerOverlayRenderer = ReelPlayerOverlayRendererMessage.internalBinaryRead(e, e.uint32(), n, r.reelPlayerOverlayRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.reelPlayerOverlayRenderer && ReelPlayerOverlayRendererMessage.internalBinaryWrite(e.reelPlayerOverlayRenderer, t.tag(139970731, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const OverlayMessage = new OverlayType();

  class ReelPlayerOverlayRendererType extends MessageType {
    constructor() {
        super("youtube.response.shorts.ReelPlayerOverlayRenderer", [{
            no: 12,
            name: "style",
            kind: "scalar",
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.style = 0, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 12:
                    r.style = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.style !== 0 && t.tag(12, WireType.Varint).int32(e.style);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ReelPlayerOverlayRendererMessage = new ReelPlayerOverlayRendererType();


  // --- Guide Endpoint Schemas ---
  class GuideType extends MessageType {
    constructor() {
        super("youtube.response.guide.Guide", [{
            no: 4,
            name: "labelItems",
            kind: "message",
            repeat: 1,
            T: () => ItemMessage
        }, {
            no: 6,
            name: "iconItems",
            kind: "message",
            repeat: 1,
            T: () => ItemMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.labelItems = [], t.iconItems = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 4:
                    r.labelItems.push(ItemMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 6:
                    r.iconItems.push(ItemMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.labelItems.length; r++) ItemMessage.internalBinaryWrite(e.labelItems[r], t.tag(4, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.iconItems.length; r++) ItemMessage.internalBinaryWrite(e.iconItems[r], t.tag(6, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const GuideMessage = new GuideType();

  class ItemType extends MessageType {
    constructor() {
        super("youtube.response.guide.Item", [{
            no: 117866661,
            name: "guideSectionRenderer",
            kind: "message",
            T: () => GuideSectionRendererMessage
        }, {
            no: 123267149,
            name: "mobileTopbarRenderer",
            kind: "message",
            T: () => MobileTopbarRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 117866661:
                    r.guideSectionRenderer = GuideSectionRendererMessage.internalBinaryRead(e, e.uint32(), n, r.guideSectionRenderer);
                    break;
                case 123267149:
                    r.mobileTopbarRenderer = MobileTopbarRendererMessage.internalBinaryRead(e, e.uint32(), n, r.mobileTopbarRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.guideSectionRenderer && GuideSectionRendererMessage.internalBinaryWrite(e.guideSectionRenderer, t.tag(117866661, WireType.LengthDelimited).fork(), n).join();
        e.mobileTopbarRenderer && MobileTopbarRendererMessage.internalBinaryWrite(e.mobileTopbarRenderer, t.tag(123267149, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ItemMessage = new ItemType();

  class MobileTopbarRendererType extends MessageType {
    constructor() {
        super("youtube.response.guide.MobileTopbarRenderer", [{
            no: 9,
            name: "topbarLogo",
            kind: "message",
            T: () => TopbarLogoMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 9:
                    r.topbarLogo = TopbarLogoMessage.internalBinaryRead(e, e.uint32(), n, r.topbarLogo);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.topbarLogo && TopbarLogoMessage.internalBinaryWrite(e.topbarLogo, t.tag(9, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const MobileTopbarRendererMessage = new MobileTopbarRendererType();

  class TopbarLogoType extends MessageType {
    constructor() {
        super("youtube.response.guide.TopbarLogo", [{
            no: 95143705,
            name: "topbarLogoRenderer",
            kind: "message",
            T: () => TopbarLogoRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 95143705:
                    r.topbarLogoRenderer = TopbarLogoRendererMessage.internalBinaryRead(e, e.uint32(), n, r.topbarLogoRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.topbarLogoRenderer && TopbarLogoRendererMessage.internalBinaryWrite(e.topbarLogoRenderer, t.tag(95143705, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TopbarLogoMessage = new TopbarLogoType();

  class TopbarLogoRendererType extends MessageType {
    constructor() {
        super("youtube.response.guide.TopbarLogoRenderer", [{
            no: 1,
            name: "iconImage",
            kind: "message",
            T: () => IconMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.iconImage = IconMessage.internalBinaryRead(e, e.uint32(), n, r.iconImage);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.iconImage && IconMessage.internalBinaryWrite(e.iconImage, t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TopbarLogoRendererMessage = new TopbarLogoRendererType();

  class GuideSectionRendererType extends MessageType {
    constructor() {
        super("youtube.response.guide.GuideSectionRenderer", [{
            no: 1,
            name: "rendererItems",
            kind: "message",
            repeat: 1,
            T: () => RendererItemMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.rendererItems = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.rendererItems.push(RendererItemMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.rendererItems.length; r++) RendererItemMessage.internalBinaryWrite(e.rendererItems[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const GuideSectionRendererMessage = new GuideSectionRendererType();

  class RendererItemType extends MessageType {
    constructor() {
        super("youtube.response.guide.RendererItem", [{
            no: 318370163,
            name: "iconRender",
            kind: "message",
            T: () => GuideEntryRendererMessage
        }, {
            no: 117501096,
            name: "labelRender",
            kind: "message",
            T: () => GuideEntryRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 318370163:
                    r.iconRender = GuideEntryRendererMessage.internalBinaryRead(e, e.uint32(), n, r.iconRender);
                    break;
                case 117501096:
                    r.labelRender = GuideEntryRendererMessage.internalBinaryRead(e, e.uint32(), n, r.labelRender);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.iconRender && GuideEntryRendererMessage.internalBinaryWrite(e.iconRender, t.tag(318370163, WireType.LengthDelimited).fork(), n).join(), e.labelRender && GuideEntryRendererMessage.internalBinaryWrite(e.labelRender, t.tag(117501096, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const RendererItemMessage = new RendererItemType();

  class GuideEntryRendererType extends MessageType {
    constructor() {
        super("youtube.response.guide.guideEntryRenderer", [{
            no: 1,
            name: "browseId",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.browseId = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.browseId = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.browseId !== "" && t.tag(1, WireType.LengthDelimited).string(e.browseId);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const GuideEntryRendererMessage = new GuideEntryRendererType();


  // --- Player Endpoint Schemas ---
  class PlayerType extends MessageType {
    constructor() {
        super("youtube.response.player.Player", [{
            no: 7,
            name: "adPlacements",
            kind: "message",
            repeat: 1,
            T: () => AdPlacementMessage
        }, {
            no: 2,
            name: "playabilityStatus",
            kind: "message",
            T: () => PlayabilityStatusMessage
        }, {
            no: 9,
            name: "playbackTracking",
            kind: "message",
            T: () => PlaybackTrackingMessage
        }, {
            no: 10,
            name: "captions",
            kind: "message",
            T: () => CaptionsMessage
        }, {
            no: 68,
            name: "adSlots",
            kind: "message",
            repeat: 1,
            T: () => AdSlotMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.adPlacements = [], t.adSlots = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 7:
                    r.adPlacements.push(AdPlacementMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 2:
                    r.playabilityStatus = PlayabilityStatusMessage.internalBinaryRead(e, e.uint32(), n, r.playabilityStatus);
                    break;
                case 9:
                    r.playbackTracking = PlaybackTrackingMessage.internalBinaryRead(e, e.uint32(), n, r.playbackTracking);
                    break;
                case 10:
                    r.captions = CaptionsMessage.internalBinaryRead(e, e.uint32(), n, r.captions);
                    break;
                case 68:
                    r.adSlots.push(AdSlotMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.adPlacements.length; r++) AdPlacementMessage.internalBinaryWrite(e.adPlacements[r], t.tag(7, WireType.LengthDelimited).fork(), n).join();
        e.playabilityStatus && PlayabilityStatusMessage.internalBinaryWrite(e.playabilityStatus, t.tag(2, WireType.LengthDelimited).fork(), n).join(), e.playbackTracking && PlaybackTrackingMessage.internalBinaryWrite(e.playbackTracking, t.tag(9, WireType.LengthDelimited).fork(), n).join(), e.captions && CaptionsMessage.internalBinaryWrite(e.captions, t.tag(10, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.adSlots.length; r++) AdSlotMessage.internalBinaryWrite(e.adSlots[r], t.tag(68, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const PlayerMessage = new PlayerType();

  class AdPlacementType extends MessageType {
    constructor() {
        super("youtube.response.player.AdPlacement", [{
            no: 84813246,
            name: "adPlacementRenderer",
            kind: "message",
            T: () => AdPlacementRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 84813246:
                    r.adPlacementRenderer = AdPlacementRendererMessage.internalBinaryRead(e, e.uint32(), n, r.adPlacementRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.adPlacementRenderer && AdPlacementRendererMessage.internalBinaryWrite(e.adPlacementRenderer, t.tag(84813246, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const AdPlacementMessage = new AdPlacementType();

  class AdPlacementRendererType extends MessageType {
    constructor() {
        super("youtube.response.player.AdPlacementRenderer", [{
            no: 4,
            name: "params",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.params = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 4:
                    r.params = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.params !== "" && t.tag(4, WireType.LengthDelimited).string(e.params);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const AdPlacementRendererMessage = new AdPlacementRendererType();

  class PlayabilityStatusType extends MessageType {
    constructor() {
        super("youtube.response.player.PlayabilityStatus", [{
            no: 21,
            name: "miniPlayer",
            kind: "message",
            T: () => MiniPlayerMessage
        }, {
            no: 11,
            name: "backgroundPlayer",
            kind: "message",
            T: () => BackgroundPlayerMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 21:
                    r.miniPlayer = MiniPlayerMessage.internalBinaryRead(e, e.uint32(), n, r.miniPlayer);
                    break;
                case 11:
                    r.backgroundPlayer = BackgroundPlayerMessage.internalBinaryRead(e, e.uint32(), n, r.backgroundPlayer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.miniPlayer && MiniPlayerMessage.internalBinaryWrite(e.miniPlayer, t.tag(21, WireType.LengthDelimited).fork(), n).join(), e.backgroundPlayer && BackgroundPlayerMessage.internalBinaryWrite(e.backgroundPlayer, t.tag(11, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const PlayabilityStatusMessage = new PlayabilityStatusType();

  class MiniPlayerType extends MessageType {
    constructor() {
        super("youtube.response.player.MiniPlayer", [{
            no: 151635310,
            name: "miniPlayerRender",
            kind: "message",
            T: () => MiniPlayerRenderMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 151635310:
                    r.miniPlayerRender = MiniPlayerRenderMessage.internalBinaryRead(e, e.uint32(), n, r.miniPlayerRender);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.miniPlayerRender && MiniPlayerRenderMessage.internalBinaryWrite(e.miniPlayerRender, t.tag(151635310, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const MiniPlayerMessage = new MiniPlayerType();

  class BackgroundPlayerType extends MessageType {
    constructor() {
        super("youtube.response.player.BackgroundPlayer", [{
            no: 64657230,
            name: "backgroundPlayerRender",
            kind: "message",
            T: () => BackgroundPlayerRenderMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 64657230:
                    r.backgroundPlayerRender = BackgroundPlayerRenderMessage.internalBinaryRead(e, e.uint32(), n, r.backgroundPlayerRender);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.backgroundPlayerRender && BackgroundPlayerRenderMessage.internalBinaryWrite(e.backgroundPlayerRender, t.tag(64657230, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BackgroundPlayerMessage = new BackgroundPlayerType();

  class MiniPlayerRenderType extends MessageType {
    constructor() {
        super("youtube.response.player.MiniPlayerRender", [{
            no: 1,
            name: "active",
            kind: "scalar",
            T: 8
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.active = !1, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.active = e.bool();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.active !== !1 && t.tag(1, WireType.Varint).bool(e.active);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const MiniPlayerRenderMessage = new MiniPlayerRenderType();

  class BackgroundPlayerRenderType extends MessageType {
    constructor() {
        super("youtube.response.player.BackgroundPlayerRender", [{
            no: 1,
            name: "active",
            kind: "scalar",
            T: 8
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.active = !1, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.active = e.bool();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.active !== !1 && t.tag(1, WireType.Varint).bool(e.active);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BackgroundPlayerRenderMessage = new BackgroundPlayerRenderType();

  class PlaybackTrackingType extends MessageType {
    constructor() {
        super("youtube.response.player.PlaybackTracking", [{
            no: 1,
            name: "videostatsPlaybackUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 2,
            name: "videostatsDelayplayUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 3,
            name: "videostatsWatchtimeUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 4,
            name: "ptrackingUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 5,
            name: "qoeUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 13,
            name: "atrUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 15,
            name: "videostatsEngageUrl",
            kind: "message",
            T: () => TrackingMessage
        }, {
            no: 18,
            name: "pageadViewthroughconversion",
            kind: "message",
            T: () => TrackingMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.videostatsPlaybackUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.videostatsPlaybackUrl);
                    break;
                case 2:
                    r.videostatsDelayplayUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.videostatsDelayplayUrl);
                    break;
                case 3:
                    r.videostatsWatchtimeUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.videostatsWatchtimeUrl);
                    break;
                case 4:
                    r.ptrackingUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.ptrackingUrl);
                    break;
                case 5:
                    r.qoeUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.qoeUrl);
                    break;
                case 13:
                    r.atrUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.atrUrl);
                    break;
                case 15:
                    r.videostatsEngageUrl = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.videostatsEngageUrl);
                    break;
                case 18:
                    r.pageadViewthroughconversion = TrackingMessage.internalBinaryRead(e, e.uint32(), n, r.pageadViewthroughconversion);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.videostatsPlaybackUrl && TrackingMessage.internalBinaryWrite(e.videostatsPlaybackUrl, t.tag(1, WireType.LengthDelimited).fork(), n).join(), e.videostatsDelayplayUrl && TrackingMessage.internalBinaryWrite(e.videostatsDelayplayUrl, t.tag(2, WireType.LengthDelimited).fork(), n).join(), e.videostatsWatchtimeUrl && TrackingMessage.internalBinaryWrite(e.videostatsWatchtimeUrl, t.tag(3, WireType.LengthDelimited).fork(), n).join(), e.ptrackingUrl && TrackingMessage.internalBinaryWrite(e.ptrackingUrl, t.tag(4, WireType.LengthDelimited).fork(), n).join(), e.qoeUrl && TrackingMessage.internalBinaryWrite(e.qoeUrl, t.tag(5, WireType.LengthDelimited).fork(), n).join(), e.atrUrl && TrackingMessage.internalBinaryWrite(e.atrUrl, t.tag(13, WireType.LengthDelimited).fork(), n).join(), e.videostatsEngageUrl && TrackingMessage.internalBinaryWrite(e.videostatsEngageUrl, t.tag(15, WireType.LengthDelimited).fork(), n).join(), e.pageadViewthroughconversion && TrackingMessage.internalBinaryWrite(e.pageadViewthroughconversion, t.tag(18, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const PlaybackTrackingMessage = new PlaybackTrackingType();

  class TrackingType extends MessageType {
    constructor() {
        super("youtube.response.player.Tracking", [{
            no: 1,
            name: "baseUrl",
            kind: "scalar",
            T: 9
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.baseUrl = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.baseUrl = e.string();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.baseUrl !== "" && t.tag(1, WireType.LengthDelimited).string(e.baseUrl);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TrackingMessage = new TrackingType();

  class CaptionsType extends MessageType {
    constructor() {
        super("youtube.response.player.Captions", [{
            no: 51621377,
            name: "playerCaptionsTrackListRenderer",
            kind: "message",
            jsonName: "playerCaptionsTracklistRenderer",
            T: () => PlayerCaptionsTrackListRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 51621377:
                    r.playerCaptionsTrackListRenderer = PlayerCaptionsTrackListRendererMessage.internalBinaryRead(e, e.uint32(), n, r.playerCaptionsTrackListRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.playerCaptionsTrackListRenderer && PlayerCaptionsTrackListRendererMessage.internalBinaryWrite(e.playerCaptionsTrackListRenderer, t.tag(51621377, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const CaptionsMessage = new CaptionsType();

  class PlayerCaptionsTrackListRendererType extends MessageType {
    constructor() {
        super("youtube.response.player.PlayerCaptionsTrackListRenderer", [{
            no: 1,
            name: "captionTracks",
            kind: "message",
            repeat: 1,
            T: () => CaptionTrackMessage
        }, {
            no: 2,
            name: "audioTracks",
            kind: "message",
            repeat: 1,
            T: () => AudioTrackMessage
        }, {
            no: 3,
            name: "translationLanguages",
            kind: "message",
            repeat: 1,
            T: () => TranslationLanguageMessage
        }, {
            no: 4,
            name: "defaultAudioTrackIndex",
            kind: "scalar",
            opt: !0,
            T: 5
        }, {
            no: 6,
            name: "defaultCaptionTrackIndex",
            kind: "scalar",
            opt: !0,
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.captionTracks = [], t.audioTracks = [], t.translationLanguages = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.captionTracks.push(CaptionTrackMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 2:
                    r.audioTracks.push(AudioTrackMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 3:
                    r.translationLanguages.push(TranslationLanguageMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 4:
                    r.defaultAudioTrackIndex = e.int32();
                    break;
                case 6:
                    r.defaultCaptionTrackIndex = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.captionTracks.length; r++) CaptionTrackMessage.internalBinaryWrite(e.captionTracks[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.audioTracks.length; r++) AudioTrackMessage.internalBinaryWrite(e.audioTracks[r], t.tag(2, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.translationLanguages.length; r++) TranslationLanguageMessage.internalBinaryWrite(e.translationLanguages[r], t.tag(3, WireType.LengthDelimited).fork(), n).join();
        e.defaultAudioTrackIndex !== void 0 && t.tag(4, WireType.Varint).int32(e.defaultAudioTrackIndex), e.defaultCaptionTrackIndex !== void 0 && t.tag(6, WireType.Varint).int32(e.defaultCaptionTrackIndex);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const PlayerCaptionsTrackListRendererMessage = new PlayerCaptionsTrackListRendererType();

  class CaptionTrackType extends MessageType {
    constructor() {
        super("youtube.response.player.CaptionTrack", [{
            no: 1,
            name: "baseUrl",
            kind: "scalar",
            T: 9
        }, {
            no: 2,
            name: "name",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 3,
            name: "vssId",
            kind: "scalar",
            T: 9
        }, {
            no: 4,
            name: "languageCode",
            kind: "scalar",
            T: 9
        }, {
            no: 5,
            name: "kind",
            kind: "scalar",
            opt: !0,
            T: 9
        }, {
            no: 6,
            name: "rtl",
            kind: "scalar",
            opt: !0,
            T: 8
        }, {
            no: 7,
            name: "isTranslatable",
            kind: "scalar",
            T: 8
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.baseUrl = "", t.vssId = "", t.languageCode = "", t.isTranslatable = !1, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.baseUrl = e.string();
                    break;
                case 2:
                    r.name = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.name);
                    break;
                case 3:
                    r.vssId = e.string();
                    break;
                case 4:
                    r.languageCode = e.string();
                    break;
                case 5:
                    r.kind = e.string();
                    break;
                case 6:
                    r.rtl = e.bool();
                    break;
                case 7:
                    r.isTranslatable = e.bool();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.baseUrl !== "" && t.tag(1, WireType.LengthDelimited).string(e.baseUrl), e.name && LabelMessage.internalBinaryWrite(e.name, t.tag(2, WireType.LengthDelimited).fork(), n).join(), e.vssId !== "" && t.tag(3, WireType.LengthDelimited).string(e.vssId), e.languageCode !== "" && t.tag(4, WireType.LengthDelimited).string(e.languageCode), e.kind !== void 0 && t.tag(5, WireType.LengthDelimited).string(e.kind), e.rtl !== void 0 && t.tag(6, WireType.Varint).bool(e.rtl), e.isTranslatable !== !1 && t.tag(7, WireType.Varint).bool(e.isTranslatable);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const CaptionTrackMessage = new CaptionTrackType();

  class AudioTrackType extends MessageType {
    constructor() {
        super("youtube.response.player.AudioTrack", [{
            no: 2,
            name: "captionTrackIndices",
            kind: "scalar",
            repeat: 2,
            T: 5
        }, {
            no: 3,
            name: "defaultCaptionTrackIndex",
            kind: "scalar",
            opt: !0,
            T: 5
        }, {
            no: 4,
            name: "forcedCaptionTrackIndex",
            kind: "scalar",
            opt: !0,
            T: 5
        }, {
            no: 5,
            name: "visibility",
            kind: "scalar",
            opt: !0,
            T: 5
        }, {
            no: 6,
            name: "hasDefaultTrack",
            kind: "scalar",
            opt: !0,
            T: 8
        }, {
            no: 7,
            name: "hasForcedTrack",
            kind: "scalar",
            opt: !0,
            T: 8
        }, {
            no: 8,
            name: "audioTrackId",
            kind: "scalar",
            opt: !0,
            T: 9
        }, {
            no: 11,
            name: "captionsInitialState",
            kind: "scalar",
            opt: !0,
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.captionTrackIndices = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 2:
                    if (o === WireType.LengthDelimited)
                        for (let g = e.int32() + e.pos; e.pos < g;) r.captionTrackIndices.push(e.int32());
                    else r.captionTrackIndices.push(e.int32());
                    break;
                case 3:
                    r.defaultCaptionTrackIndex = e.int32();
                    break;
                case 4:
                    r.forcedCaptionTrackIndex = e.int32();
                    break;
                case 5:
                    r.visibility = e.int32();
                    break;
                case 6:
                    r.hasDefaultTrack = e.bool();
                    break;
                case 7:
                    r.hasForcedTrack = e.bool();
                    break;
                case 8:
                    r.audioTrackId = e.string();
                    break;
                case 11:
                    r.captionsInitialState = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.captionTrackIndices.length; r++) t.tag(2, WireType.Varint).int32(e.captionTrackIndices[r]);
        e.defaultCaptionTrackIndex !== void 0 && t.tag(3, WireType.Varint).int32(e.defaultCaptionTrackIndex), e.forcedCaptionTrackIndex !== void 0 && t.tag(4, WireType.Varint).int32(e.forcedCaptionTrackIndex), e.visibility !== void 0 && t.tag(5, WireType.Varint).int32(e.visibility), e.hasDefaultTrack !== void 0 && t.tag(6, WireType.Varint).bool(e.hasDefaultTrack), e.hasForcedTrack !== void 0 && t.tag(7, WireType.Varint).bool(e.hasForcedTrack), e.audioTrackId !== void 0 && t.tag(8, WireType.LengthDelimited).string(e.audioTrackId), e.captionsInitialState !== void 0 && t.tag(11, WireType.Varint).int32(e.captionsInitialState);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const AudioTrackMessage = new AudioTrackType();

  class TranslationLanguageType extends MessageType {
    constructor() {
        super("youtube.response.player.TranslationLanguage", [{
            no: 1,
            name: "languageCode",
            kind: "scalar",
            T: 9
        }, {
            no: 2,
            name: "languageName",
            kind: "message",
            T: () => LabelMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.languageCode = "", e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.languageCode = e.string();
                    break;
                case 2:
                    r.languageName = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.languageName);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.languageCode !== "" && t.tag(1, WireType.LengthDelimited).string(e.languageCode), e.languageName && LabelMessage.internalBinaryWrite(e.languageName, t.tag(2, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const TranslationLanguageMessage = new TranslationLanguageType();

  class AdSlotType extends MessageType {
    constructor() {
        super("youtube.response.player.AdSlot", [{
            no: 424701016,
            name: "render",
            kind: "message",
            T: () => AdSlotRenderMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 424701016:
                    r.render = AdSlotRenderMessage.internalBinaryRead(e, e.uint32(), n, r.render);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.render && AdSlotRenderMessage.internalBinaryWrite(e.render, t.tag(424701016, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const AdSlotMessage = new AdSlotType();

  class AdSlotRenderType extends MessageType {
    constructor() {
        super("youtube.response.player.AdSlot.Render", [])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        return i ?? this.create()
    }
    internalBinaryWrite(e, t, n) {
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const AdSlotRenderMessage = new AdSlotRenderType();


  // --- Setting (get_setting) Endpoint Schemas ---
  class SettingType extends MessageType {
    constructor() {
        super("youtube.response.setting.Setting", [{
            no: 6,
            name: "settingItems",
            kind: "message",
            repeat: 1,
            T: () => SettingItemMessage
        }, {
            no: 7,
            name: "CollectionItems",
            kind: "message",
            jsonName: "CollectionItems",
            repeat: 1,
            T: () => SettingItemMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.settingItems = [], t.collectionItems = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 6:
                    r.settingItems.push(SettingItemMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 7:
                    r.collectionItems.push(SettingItemMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.settingItems.length; r++) SettingItemMessage.internalBinaryWrite(e.settingItems[r], t.tag(6, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.collectionItems.length; r++) SettingItemMessage.internalBinaryWrite(e.collectionItems[r], t.tag(7, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SettingMessage = new SettingType();

  class SettingItemType extends MessageType {
    constructor() {
        super("youtube.response.setting.SettingItem", [{
            no: 88478200,
            name: "backgroundPlayBackSettingRenderer",
            kind: "message",
            T: () => BackgroundPlayBackSettingRendererMessage
        }, {
            no: 66930374,
            name: "settingCategoryCollectionRenderer",
            kind: "message",
            T: () => SettingCategoryCollectionRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 88478200:
                    r.backgroundPlayBackSettingRenderer = BackgroundPlayBackSettingRendererMessage.internalBinaryRead(e, e.uint32(), n, r.backgroundPlayBackSettingRenderer);
                    break;
                case 66930374:
                    r.settingCategoryCollectionRenderer = SettingCategoryCollectionRendererMessage.internalBinaryRead(e, e.uint32(), n, r.settingCategoryCollectionRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.backgroundPlayBackSettingRenderer && BackgroundPlayBackSettingRendererMessage.internalBinaryWrite(e.backgroundPlayBackSettingRenderer, t.tag(88478200, WireType.LengthDelimited).fork(), n).join(), e.settingCategoryCollectionRenderer && SettingCategoryCollectionRendererMessage.internalBinaryWrite(e.settingCategoryCollectionRenderer, t.tag(66930374, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SettingItemMessage = new SettingItemType();

  class BackgroundPlayBackSettingRendererType extends MessageType {
    constructor() {
        super("youtube.response.setting.BackgroundPlayBackSettingRenderer", [{
            no: 1,
            name: "name",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 2,
            name: "backgroundPlayback",
            kind: "scalar",
            T: 8
        }, {
            no: 3,
            name: "download",
            kind: "scalar",
            T: 8
        }, {
            no: 5,
            name: "trackingParams",
            kind: "scalar",
            T: 12
        }, {
            no: 9,
            name: "downloadQualitySelection",
            kind: "scalar",
            T: 8
        }, {
            no: 10,
            name: "smartDownload",
            kind: "scalar",
            T: 8
        }, {
            no: 14,
            name: "icon",
            kind: "message",
            T: () => IconMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.backgroundPlayback = !1, t.download = !1, t.trackingParams = new Uint8Array(0), t.downloadQualitySelection = !1, t.smartDownload = !1, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.name = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.name);
                    break;
                case 2:
                    r.backgroundPlayback = e.bool();
                    break;
                case 3:
                    r.download = e.bool();
                    break;
                case 5:
                    r.trackingParams = e.bytes();
                    break;
                case 9:
                    r.downloadQualitySelection = e.bool();
                    break;
                case 10:
                    r.smartDownload = e.bool();
                    break;
                case 14:
                    r.icon = IconMessage.internalBinaryRead(e, e.uint32(), n, r.icon);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.name && LabelMessage.internalBinaryWrite(e.name, t.tag(1, WireType.LengthDelimited).fork(), n).join(), e.backgroundPlayback !== !1 && t.tag(2, WireType.Varint).bool(e.backgroundPlayback), e.download !== !1 && t.tag(3, WireType.Varint).bool(e.download), e.trackingParams.length && t.tag(5, WireType.LengthDelimited).bytes(e.trackingParams), e.downloadQualitySelection !== !1 && t.tag(9, WireType.Varint).bool(e.downloadQualitySelection), e.smartDownload !== !1 && t.tag(10, WireType.Varint).bool(e.smartDownload), e.icon && IconMessage.internalBinaryWrite(e.icon, t.tag(14, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const BackgroundPlayBackSettingRendererMessage = new BackgroundPlayBackSettingRendererType();

  class SettingCategoryCollectionRendererType extends MessageType {
    constructor() {
        super("youtube.response.setting.SettingCategoryCollectionRenderer", [{
            no: 2,
            name: "name",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 3,
            name: "subSettings",
            kind: "message",
            repeat: 1,
            T: () => SubSettingMessage
        }, {
            no: 4,
            name: "categoryId",
            kind: "scalar",
            T: 5
        }, {
            no: 5,
            name: "icon",
            kind: "message",
            T: () => IconMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.subSettings = [], t.categoryId = 0, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 2:
                    r.name = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.name);
                    break;
                case 3:
                    r.subSettings.push(SubSettingMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                case 4:
                    r.categoryId = e.int32();
                    break;
                case 5:
                    r.icon = IconMessage.internalBinaryRead(e, e.uint32(), n, r.icon);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.name && LabelMessage.internalBinaryWrite(e.name, t.tag(2, WireType.LengthDelimited).fork(), n).join();
        for (let r = 0; r < e.subSettings.length; r++) SubSettingMessage.internalBinaryWrite(e.subSettings[r], t.tag(3, WireType.LengthDelimited).fork(), n).join();
        e.categoryId !== 0 && t.tag(4, WireType.Varint).int32(e.categoryId), e.icon && IconMessage.internalBinaryWrite(e.icon, t.tag(5, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SettingCategoryCollectionRendererMessage = new SettingCategoryCollectionRendererType();

  class IconType extends MessageType {
    constructor() {
        super("youtube.response.setting.Icon", [{
            no: 1,
            name: "iconType",
            kind: "scalar",
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.iconType = 0, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.iconType = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.iconType !== 0 && t.tag(1, WireType.Varint).int32(e.iconType);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const IconMessage = new IconType();

  class SubSettingType extends MessageType {
    constructor() {
        super("youtube.response.setting.SubSetting", [{
            no: 61331416,
            name: "settingBooleanRenderer",
            kind: "message",
            T: () => SettingBooleanRendererMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 61331416:
                    r.settingBooleanRenderer = SettingBooleanRendererMessage.internalBinaryRead(e, e.uint32(), n, r.settingBooleanRenderer);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.settingBooleanRenderer && SettingBooleanRendererMessage.internalBinaryWrite(e.settingBooleanRenderer, t.tag(61331416, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SubSettingMessage = new SubSettingType();

  class SettingBooleanRendererType extends MessageType {
    constructor() {
        super("youtube.response.setting.SettingBooleanRenderer", [{
            no: 2,
            name: "title",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 3,
            name: "description",
            kind: "message",
            T: () => LabelMessage
        }, {
            no: 5,
            name: "enableServiceEndpoint",
            kind: "message",
            T: () => ServiceEndpointMessage
        }, {
            no: 6,
            name: "disableServiceEndpoint",
            kind: "message",
            T: () => ServiceEndpointMessage
        }, {
            no: 15,
            name: "itemId",
            kind: "scalar",
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.itemId = 0, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 2:
                    r.title = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.title);
                    break;
                case 3:
                    r.description = LabelMessage.internalBinaryRead(e, e.uint32(), n, r.description);
                    break;
                case 5:
                    r.enableServiceEndpoint = ServiceEndpointMessage.internalBinaryRead(e, e.uint32(), n, r.enableServiceEndpoint);
                    break;
                case 6:
                    r.disableServiceEndpoint = ServiceEndpointMessage.internalBinaryRead(e, e.uint32(), n, r.disableServiceEndpoint);
                    break;
                case 15:
                    r.itemId = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.title && LabelMessage.internalBinaryWrite(e.title, t.tag(2, WireType.LengthDelimited).fork(), n).join(), e.description && LabelMessage.internalBinaryWrite(e.description, t.tag(3, WireType.LengthDelimited).fork(), n).join(), e.enableServiceEndpoint && ServiceEndpointMessage.internalBinaryWrite(e.enableServiceEndpoint, t.tag(5, WireType.LengthDelimited).fork(), n).join(), e.disableServiceEndpoint && ServiceEndpointMessage.internalBinaryWrite(e.disableServiceEndpoint, t.tag(6, WireType.LengthDelimited).fork(), n).join(), e.itemId !== 0 && t.tag(15, WireType.Varint).int32(e.itemId);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SettingBooleanRendererMessage = new SettingBooleanRendererType();

  class ServiceEndpointType extends MessageType {
    constructor() {
        super("youtube.response.setting.ServiceEndpoint", [{
            no: 81212182,
            name: "setClientSettingEndpoint",
            kind: "message",
            T: () => SetClientSettingEndpointMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 81212182:
                    r.setClientSettingEndpoint = SetClientSettingEndpointMessage.internalBinaryRead(e, e.uint32(), n, r.setClientSettingEndpoint);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.setClientSettingEndpoint && SetClientSettingEndpointMessage.internalBinaryWrite(e.setClientSettingEndpoint, t.tag(81212182, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ServiceEndpointMessage = new ServiceEndpointType();

  class SetClientSettingEndpointType extends MessageType {
    constructor() {
        super("youtube.response.setting.SetClientSettingEndpoint", [{
            no: 1,
            name: "settingData",
            kind: "message",
            T: () => SettingDataMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.settingData = SettingDataMessage.internalBinaryRead(e, e.uint32(), n, r.settingData);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.settingData && SettingDataMessage.internalBinaryWrite(e.settingData, t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SetClientSettingEndpointMessage = new SetClientSettingEndpointType();

  class SettingDataType extends MessageType {
    constructor() {
        super("youtube.response.setting.SettingData", [{
            no: 1,
            name: "clientSettingEnum",
            kind: "message",
            T: () => ClientSettingEnumMessage
        }, {
            no: 3,
            name: "boolValue",
            kind: "scalar",
            T: 8
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.boolValue = !1, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.clientSettingEnum = ClientSettingEnumMessage.internalBinaryRead(e, e.uint32(), n, r.clientSettingEnum);
                    break;
                case 3:
                    r.boolValue = e.bool();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.clientSettingEnum && ClientSettingEnumMessage.internalBinaryWrite(e.clientSettingEnum, t.tag(1, WireType.LengthDelimited).fork(), n).join(), e.boolValue !== !1 && t.tag(3, WireType.Varint).bool(e.boolValue);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const SettingDataMessage = new SettingDataType();

  class ClientSettingEnumType extends MessageType {
    constructor() {
        super("youtube.response.setting.ClientSettingEnum", [{
            no: 1,
            name: "item",
            kind: "scalar",
            T: 5
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.item = 0, e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.item = e.int32();
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.item !== 0 && t.tag(1, WireType.Varint).int32(e.item);
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const ClientSettingEnumMessage = new ClientSettingEnumType();


  // --- Watch (get_watch) Endpoint Schemas ---
  class WatchType extends MessageType {
    constructor() {
        super("youtube.response.watch.Watch", [{
            no: 1,
            name: "contents",
            kind: "message",
            repeat: 1,
            T: () => WatchContentMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return t.contents = [], e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 1:
                    r.contents.push(WatchContentMessage.internalBinaryRead(e, e.uint32(), n));
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        for (let r = 0; r < e.contents.length; r++) WatchContentMessage.internalBinaryWrite(e.contents[r], t.tag(1, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const WatchMessage = new WatchType();

  class WatchContentType extends MessageType {
    constructor() {
        super("youtube.response.watch.Content", [{
            no: 2,
            name: "player",
            kind: "message",
            T: () => PlayerMessage
        }, {
            no: 3,
            name: "next",
            kind: "message",
            T: () => NextMessage
        }])
    }
    create(e) {
        let t = globalThis.Object.create(this.messagePrototype);
        return e !== void 0 && reflectionMergePartial(this, t, e), t
    }
    internalBinaryRead(e, t, n, i) {
        let r = i ?? this.create(),
            c = e.pos + t;
        for (; e.pos < c;) {
            let [a, o] = e.tag();
            switch (a) {
                case 2:
                    r.player = PlayerMessage.internalBinaryRead(e, e.uint32(), n, r.player);
                    break;
                case 3:
                    r.next = NextMessage.internalBinaryRead(e, e.uint32(), n, r.next);
                    break;
                default:
                    let s = n.readUnknownField;
                    if (s === "throw") throw new globalThis.Error(`Unknown field ${a} (wire type ${o}) for ${this.typeName}`);
                    let d = e.skip(o);
                    s !== !1 && (s === !0 ? UnknownFieldHandler.onRead : s)(this.typeName, r, a, o, d)
            }
        }
        return r
    }
    internalBinaryWrite(e, t, n) {
        e.player && PlayerMessage.internalBinaryWrite(e.player, t.tag(2, WireType.LengthDelimited).fork(), n).join(), e.next && NextMessage.internalBinaryWrite(e.next, t.tag(3, WireType.LengthDelimited).fork(), n).join();
        let i = n.writeUnknownFields;
        return i !== !1 && (i == !0 ? UnknownFieldHandler.onWrite : i)(this.typeName, e, t), t
    }
  }
  const WatchContentMessage = new WatchContentType();


  // ==========================================================================
  // 4. PROXY CLIENT ADAPTERS
  // ==========================================================================

  class BaseClient {
    _times = new Map();
    name;
    isDebug;
    className;
    request;
    response;

    constructor(name, className, options) {
      this.name = name ?? "";
      this.isDebug = options?.debug ?? false;
      if (name) {
        this.debug(`${name} Start`);
      }
      this.className = className ?? "";
      this.init();
    }

    static getInstance(name, options) {
      let clientType = "Surge";
      if (typeof $loon !== "undefined") {
        clientType = "Loon";
      } else if (typeof $task !== "undefined") {
        clientType = "QuanX";
      }
      if (!BaseClient.instances[clientType]) {
        BaseClient.instances[clientType] = BaseClient.classNames[clientType](name, clientType, options);
      }
      return BaseClient.instances[clientType];
    }

    createProxy(target) {
      return new Proxy(target, {
        get: this.getFn,
        set: this.setFn
      });
    }

    getFn(target, prop, receiver) {
      return target[prop];
    }

    setFn(target, prop, value, receiver) {
      target[prop] = value;
      return true;
    }

    getJSON(key, defaultValue = {}) {
      const storedValue = this.getVal(key);
      if (!storedValue) {
        return defaultValue;
      }
      try {
        return JSON.parse(storedValue) ?? defaultValue;
      } catch (err) {
        this.debug(`Failed to parse JSON for key "${key}": ${err.message}`);
        return defaultValue;
      }
    }

    setJSON(value, key) {
      this.setVal(JSON.stringify(value), key);
    }

    msg(title = this.name, subtitle = "", body = "", openUrl) {}

    debug(message) {
      if (this.isDebug) {
        const text = typeof message === "object" ? JSON.stringify(message) : message;
        console.log(text);
      }
    }

    log(message) {
      const text = typeof message === "object" ? JSON.stringify(message) : message;
      console.log(text);
    }

    timeStart(label) {
      this._times.set(label, Date.now());
    }

    timeEnd(label) {
      if (this._times.has(label)) {
        const startTime = this._times.get(label) ?? 0;
        const elapsed = Date.now() - startTime;
        this.debug(`${label}: ${elapsed}ms`);
        this._times.delete(label);
      } else {
        this.debug(`Timer with label ${label} does not exist.`);
      }
    }

    exit() {
      $done({});
    }

    reject() {
      $done();
    }

    decodeParams(params) {
      return params;
    }
  }

  class SurgeClient extends BaseClient {
    getFn(target, prop, receiver) {
      const mappedProp = SurgeClient.clientAdapter[prop] || prop;
      return super.getFn(target, mappedProp, receiver);
    }

    setFn(target, prop, value, receiver) {
      const mappedProp = SurgeClient.clientAdapter[prop] || prop;
      return super.setFn(target, mappedProp, value, receiver);
    }

    init() {
      try {
        this.request = this.createProxy($request);
        this.response = this.createProxy($response);
      } catch (err) {
        this.debug(err.toString());
      }
    }

    getVal(key) {
      return $persistentStore.read(key);
    }

    setVal(value, key) {
      $persistentStore.write(value, key);
    }

    msg(title = this.name, subtitle = "", body = "", openUrl) {
      let opts = {};
      if (openUrl) {
        opts = {
          action: {
            "open-url": openUrl
          }
        };
      }
      $notification.post(title, subtitle, body, opts);
    }

    async fetch(options) {
      return await new Promise((resolve, reject) => {
        const { method, body, bodyBytes, ...rest } = options;
        const payload = bodyBytes ?? body;
        const isBinary = payload instanceof Uint8Array;
        $httpClient[method.toLowerCase()](
          {
            ...rest,
            body: payload,
            "binary-mode": isBinary
          },
          (err, resp, data) => {
            if (err) {
              return reject(err);
            }
            const bodyKey = isBinary ? "bodyBytes" : "body";
            resolve({
              status: resp.status ?? resp.statusCode,
              headers: resp.headers,
              [bodyKey]: data
            });
          }
        );
      });
    }

    done(result) {
      const output = result.response ?? result;
      if (output.bodyBytes) {
        output.body = output.bodyBytes;
        delete output.bodyBytes;
      }
      $done(output);
    }

    decodeParams(params) {
      if (typeof $argument === "string" && !$argument.includes("{{{")) {
        try {
          const parsed = JSON.parse($argument);
          if (parsed && typeof parsed === "object") {
            Object.assign(params, parsed);
          }
        } catch (err) {
          this.debug(`Failed to parse $argument: ${err.message}`);
        }
      }
      return params;
    }
  }
  SurgeClient.clientAdapter = {
    bodyBytes: "body"
  };

  class QuanXClient extends BaseClient {
    static transferBodyBytes(body, targetType) {
      if (body instanceof ArrayBuffer) {
        return targetType === "Uint8Array" ? new Uint8Array(body) : body;
      }
      if (body instanceof Uint8Array && targetType === "ArrayBuffer") {
        return body.buffer.slice(body.byteOffset, body.byteLength + body.byteOffset);
      }
      return body;
    }

    init() {
      try {
        this.request = this.createProxy($request);
        this.response = this.createProxy($response);
      } catch (err) {
        this.debug(err.toString());
      }
    }

    getFn(target, prop, receiver) {
      const mappedProp = QuanXClient.clientAdapter[prop] || prop;
      let value = super.getFn(target, mappedProp, receiver);
      if (prop === "bodyBytes") {
        value = QuanXClient.transferBodyBytes(value, "Uint8Array");
      }
      return value;
    }

    setFn(target, prop, value, receiver) {
      const mappedProp = QuanXClient.clientAdapter[prop] || prop;
      let normalized = value;
      if (prop === "bodyBytes") {
        normalized = QuanXClient.transferBodyBytes(normalized, "Uint8Array");
      }
      return super.setFn(target, mappedProp, normalized, receiver);
    }

    getVal(key) {
      return $prefs.valueForKey(key);
    }

    setVal(value, key) {
      $prefs.setValueForKey(value, key);
    }

    msg(title = this.name, subtitle = "", body = "", openUrl) {
      $notify(title, subtitle, body, {
        "open-url": openUrl ?? ""
      });
    }

    async fetch(options) {
      return await new Promise(resolve => {
        const requestObj = {
          url: "",
          method: "GET"
        };
        for (const [key, value] of Object.entries(options)) {
          if (key === "id") {
            requestObj.sessionIndex = value;
          } else if (key === "bodyBytes") {
            requestObj.bodyBytes = QuanXClient.transferBodyBytes(value, "ArrayBuffer");
          } else {
            requestObj[key] = value;
          }
        }
        if (options.bodyBytes) {
          delete requestObj.body;
        }
        $task.fetch(requestObj).then(resp => {
          const mappedResp = {
            status: 200,
            headers: {}
          };
          for (const [key, value] of Object.entries(resp)) {
            if (key === "sessionIndex") {
              mappedResp.id = value;
            } else if (key === "bodyBytes") {
              mappedResp.bodyBytes = QuanXClient.transferBodyBytes(value, "Uint8Array");
            } else if (key === "statusCode") {
              mappedResp.status = value;
            } else {
              mappedResp[key] = value;
            }
          }
          resolve(mappedResp);
        });
      });
    }

    done(result) {
      const source = result.response ?? result;
      const output = {};
      for (const [key, value] of Object.entries(source)) {
        if (key === "status") {
          output.status = `HTTP/1.1 ${value}`;
        } else if (key === "bodyBytes") {
          output.bodyBytes = QuanXClient.transferBodyBytes(value, "ArrayBuffer");
        } else {
          output[key] = value;
        }
      }
      $done(output);
    }
  }
  QuanXClient.clientAdapter = {
    id: "sessionIndex",
    status: "statusCode"
  };

  class LoonClient extends SurgeClient {
    decodeParams(params) {
      if (typeof $argument !== "undefined") {
        for (const key of Object.keys(params)) {
          const value = $argument?.[key];
          if (value !== undefined) {
            params[key] = value;
          }
        }
      }
      return params;
    }
  }

  BaseClient.instances = {};
  BaseClient.classNames = {
    QuanX: (name, className, options) => new QuanXClient(name, className, options),
    Surge: (name, className, options) => new SurgeClient(name, className, options),
    Loon: (name, className, options) => new LoonClient(name, className, options)
  };

  const client = BaseClient.getInstance("YouTube");

  // ==========================================================================
  // 5. ENDPOINT HANDLERS & REQUEST/RESPONSE ROUTER
  // ==========================================================================

  class BaseYouTubeHandler {
    name;
    needProcess;
    needSave;
    message;
    version = STORAGE_VERSION;
    whiteNo = [];
    blackNo = [];
    whiteEml = [];
    blackEml = [...DEFAULT_BLACK_EML];
    msgType;
    argument;

    constructor(msgType, name) {
      this.name = name;
      this.msgType = msgType;
      this.argument = this.decodeArgument();
      client.isDebug = Boolean(this.argument.debug);
      client.debug(this.name);

      const storedConfig = client.getJSON(STORAGE_KEY);
      client.debug(`currentVersion:  ${this.version}`);
      client.debug(`storedVersion:  ${storedConfig?.version}`);
      if (storedConfig?.version === this.version) {
        Object.assign(this, storedConfig);
      }
    }

    decodeArgument() {
      return client.decodeParams({ ...DEFAULT_ARGUMENTS });
    }

    fromBinary(binaryData) {
      if (binaryData instanceof Uint8Array) {
        this.message = this.msgType.fromBinary(binaryData);
        client.debug(`bodyBytesSize: ${Math.floor(binaryData.length / 1024)} kb`);
        return this;
      }
      client.log("YouTube can not get binaryBody");
      client.exit();
      return this;
    }

    toBinary() {
      return this.msgType.toBinary(this.message);
    }

    save() {
      if (this.needSave) {
        client.debug("Update Config");
        const config = {
          version: this.version,
          whiteNo: this.whiteNo,
          blackNo: this.blackNo,
          whiteEml: this.whiteEml,
          blackEml: this.blackEml
        };
        client.debug(config);
        client.setJSON(config, STORAGE_KEY);
      }
    }

    done() {
      this.save();
      if (this.needProcess) {
        client.timeStart("toBinary");
        const modifiedBody = this.toBinary();
        client.timeEnd("toBinary");
        client.debug(`modifiedBodySize: ${Math.floor(modifiedBody.length / 1024)} kb`);
        client.done({ bodyBytes: modifiedBody });
      } else {
        client.debug("use $.exit()");
        client.exit();
      }
    }

    iterate(root = {}, targetKey, callback) {
      iterate(root, targetKey, callback);
    }
  }

  class BrowseHandler extends BaseYouTubeHandler {
    constructor(msgType = BrowseMessage, name = "Browse") {
      super(msgType, name);
    }

    async pure() {
      this.iterate(this.message, "richItemContents", node => {
        const items = node.richItemContents;
        if (!Array.isArray(items)) {
          return false;
        }
        for (let i = items.length - 1; i >= 0; i--) {
          if (this.isAdvertise(items[i])) {
            node.richItemContents.splice(i, 1);
            this.needProcess = true;
          }
        }
      });
      await this.translate();
      return this;
    }

    listUnknownFields(message) {
      return UnknownFieldHandler.list(message);
    }

    isAdvertise(item) {
      const firstUnknownField = this.listUnknownFields(item)[0];
      return firstUnknownField
        ? this.handleFieldNo(firstUnknownField)
        : this.handleFieldEml(item);
    }

    handleFieldNo(field) {
      const fieldNo = field.no;
      if (this.whiteNo.includes(fieldNo)) {
        return false;
      }
      if (this.blackNo.includes(fieldNo)) {
        return true;
      }
      const isAd = this.checkBufferIsAd(field);
      if (isAd) {
        this.blackNo.push(fieldNo);
      } else {
        this.whiteNo.push(fieldNo);
      }
      this.needSave = true;
      return isAd;
    }

    handleFieldEml(item) {
      let isAd = false;
      let emlName = "";
      this.iterate(item, "renderInfo", node => {
        emlName = node.renderInfo?.layoutRender?.eml?.split("|")?.[0] ?? "";
        if (this.whiteEml.includes(emlName)) {
          isAd = false;
        } else if (this.blackEml.includes(emlName) || SHORTS_EML_REGEX.test(emlName)) {
          isAd = true;
        } else {
          const videoContent = node?.videoInfo?.videoContext?.videoContent;
          if (videoContent) {
            isAd = this.checkUnknownField(videoContent);
            if (isAd) {
              this.blackEml.push(emlName);
            } else {
              this.whiteEml.push(emlName);
            }
            this.needSave = true;
          }
        }
        return true;
      });
      return isAd;
    }

    checkBufferIsAd(field) {
      if (!field || !field.data || field.data.length < MIN_AD_BUFFER_SIZE) {
        return false;
      }
      return containsByteSequence(field.data, AD_SIGNATURE_BYTES);
    }

    checkUnknownField(message) {
      if (!message) {
        return false;
      }
      return this.listUnknownFields(message)?.some(field => this.checkBufferIsAd(field)) ?? false;
    }

    getBrowseId() {
      let browseId = "";
      this.iterate(this.message?.responseContext, "key", param => {
        if (param.key === "browse_id") {
          browseId = param.value;
          return true;
        }
      });
      return browseId;
    }

    async translate() {
      const lyricLang = this.argument.lyricLang?.trim();
      // YouTube Music lyrics browse responses carry a browse_id starting with "MPLYt"
      if (
        !(this.name === "Browse" && this.getBrowseId().startsWith(TRANSLATE_LYRICS_BROWSE_PREFIX)) ||
        !lyricLang ||
        lyricLang === "off"
      ) {
        return;
      }

      let sourceText = "";
      let targetNode;
      let foundLyrics = false;

      this.iterate(this.message, "timedLyricsContent", node => {
        targetNode = node.timedLyricsContent;
        sourceText = node.timedLyricsContent.runs.map(run => run.text).join("\n");
        foundLyrics = true;
        return true;
      });

      if (!foundLyrics) {
        this.iterate(this.message, "description", node => {
          targetNode = node.description.runs[0];
          sourceText = node.description.runs[0].text;
          foundLyrics = true;
          return true;
        });
      }

      if (!foundLyrics) {
        return;
      }

      const baseLang = lyricLang.split("-")[0];
      const translateUrl = buildTranslateUrl(sourceText, lyricLang);
      const response = await client.fetch({
        method: "GET",
        url: translateUrl
      });

      if (response.status === 200 && response.body) {
        let data;
        try {
          data = JSON.parse(response.body);
        } catch (err) {
          client.debug(`Failed to parse translate response: ${err.message}`);
          return;
        }
        if (!Array.isArray(data?.[0])) {
          return;
        }

        const isSameLang = Boolean(data[2]?.includes?.(baseLang));
        if (targetNode.text) {
          targetNode.text = data[0]
            .map(segment => (isSameLang ? segment[0] : segment[1] + segment[0] || ""))
            .join("\r\n");
          this.iterate(this.message, "footer", node => {
            if (node.footer?.runs?.[0]) {
              node.footer.runs[0].text += TRANSLATE_FOOTER_SUFFIX;
            }
            return true;
          });
        } else if (targetNode.runs.length <= data[0].length) {
          targetNode.runs.forEach((run, index) => {
            run.text = isSameLang ? data[0][index][0] : `${run.text}\n${data[0][index][0]}`;
          });
          targetNode.footerLabel += TRANSLATE_FOOTER_SUFFIX;
        }
        this.needProcess = true;
      }
    }
  }

  class NextHandler extends BrowseHandler {
    constructor(msgType = NextMessage, name = "Next") {
      super(msgType, name);
    }
  }

  class PlayerHandler extends BaseYouTubeHandler {
    constructor(msgType = PlayerMessage, name = "Player") {
      super(msgType, name);
    }

    async pure() {
      this.removeAd();
      this.addPlayAbility();
      this.addTranslateCaption();
      this.needProcess = true;
      return this;
    }

    removeAd() {
      if (this.message.adPlacements?.length) {
        this.message.adPlacements.length = 0;
      }
      if (this.message.adSlots?.length) {
        this.message.adSlots.length = 0;
      }
      delete this.message?.playbackTracking?.pageadViewthroughconversion;
    }

    addPlayAbility() {
      const miniPlayerRender = this.message?.playabilityStatus?.miniPlayer?.miniPlayerRender;
      if (typeof miniPlayerRender === "object" && miniPlayerRender !== null) {
        miniPlayerRender.active = true;
      }
      if (typeof this.message.playabilityStatus === "object" && this.message.playabilityStatus !== null) {
        this.message.playabilityStatus.backgroundPlayer = BackgroundPlayerMessage.create({
          backgroundPlayerRender: {
            active: true
          }
        });
      }
    }

    addTranslateCaption() {
      const captionLang = this.argument.captionLang;
      if (captionLang === "off") {
        return;
      }
      this.iterate(this.message, "captionTracks", node => {
        const captionTracks = node.captionTracks;
        const audioTracks = node.audioTracks;

        if (Array.isArray(captionTracks) && captionTracks.length > 0) {
          const langPriority = {
            [captionLang]: 2,
            en: 1
          };
          let bestPriority = -1;
          let bestIndex = 0;
          for (let i = 0; i < captionTracks.length; i++) {
            const track = captionTracks[i];
            const priority = langPriority[track.languageCode];
            if (priority && priority > bestPriority) {
              bestPriority = priority;
              bestIndex = i;
            }
            track.isTranslatable = true;
          }

          if (bestPriority !== 2) {
            const enhancedTrack = CaptionTrackMessage.create({
              baseUrl: `${captionTracks[bestIndex].baseUrl}&tlang=${captionLang}`,
              name: {
                runs: [{ text: `@Enhance (${captionLang})` }]
              },
              vssId: `.${captionLang}`,
              languageCode: captionLang
            });
            captionTracks.push(enhancedTrack);
          }

          if (Array.isArray(audioTracks)) {
            const defaultTrackIdx = bestPriority === 2 ? bestIndex : captionTracks.length - 1;
            for (const audioTrack of audioTracks) {
              if (!audioTrack.captionTrackIndices?.includes(defaultTrackIdx)) {
                audioTrack.captionTrackIndices.push(defaultTrackIdx);
              }
              audioTrack.defaultCaptionTrackIndex = defaultTrackIdx;
              audioTrack.captionsInitialState = 3;
            }
          }
        }

        node.translationLanguages = Object.entries(TRANSLATION_LANGUAGES).map(([code, label]) =>
          TranslationLanguageMessage.create({
            languageCode: code,
            languageName: {
              runs: [{ text: label }]
            }
          })
        );
        return true;
      });
    }
  }

  class SearchHandler extends BrowseHandler {
    constructor(msgType = SearchMessage, name = "Search") {
      super(msgType, name);
    }
  }

  class ShortsHandler extends BaseYouTubeHandler {
    constructor(msgType = ShortsMessage, name = "Shorts") {
      super(msgType, name);
    }

    async pure() {
      const count = this.message.entries?.length;
      if (count) {
        for (let i = count - 1; i >= 0; i--) {
          if (!this.message.entries[i].command?.reelWatchEndpoint?.overlay) {
            this.message.entries.splice(i, 1);
            this.needProcess = true;
          }
        }
      }
      return this;
    }
  }

  class GuideHandler extends BaseYouTubeHandler {
    constructor(msgType = GuideMessage, name = "Guide") {
      super(msgType, name);
    }

    async pure() {
      const blockedBrowseIds = [GUIDE_BLOCK_IDS.PREMIUM];
      if (this.argument.blockUpload) {
        blockedBrowseIds.push(GUIDE_BLOCK_IDS.UPLOAD);
      }
      if (this.argument.blockImmersive) {
        blockedBrowseIds.push(GUIDE_BLOCK_IDS.IMMERSIVE);
      }
      if (this.argument.blockShorts) {
        blockedBrowseIds.push(GUIDE_BLOCK_IDS.SHORTS);
      }

      this.iterate(this.message, "rendererItems", node => {
        for (let i = node.rendererItems.length - 1; i >= 0; i--) {
          const item = node.rendererItems[i];
          const browseId = item?.iconRender?.browseId ?? item?.labelRender?.browseId;
          if (browseId && blockedBrowseIds.includes(browseId)) {
            node.rendererItems.splice(i, 1);
            this.needProcess = true;
          }
        }
      });

      // Replace topbar YouTube logo with YouTube Premium logo (158 -> 537, cairo placeholders 1144/1145 -> 1146/1147)
      this.iterate(this.message, "topbarLogoRenderer", node => {
        const iconImage = node.topbarLogoRenderer?.iconImage;
        if (iconImage && LOGO_ICON_MAP[iconImage.iconType] !== undefined) {
          const oldType = iconImage.iconType;
          iconImage.iconType = LOGO_ICON_MAP[oldType];
          this.needProcess = true;
          client.log(`[PremiumLogo] Guide iconType ${oldType} -> ${iconImage.iconType}`);
        }
      });
      return this;
    }
  }

  class SettingHandler extends BaseYouTubeHandler {
    constructor(msgType = SettingMessage, name = "Setting") {
      super(msgType, name);
    }

    async pure() {
      this.iterate(this.message.settingItems, "categoryId", category => {
        if (category.categoryId === SETTING_IDS.GENERAL_CATEGORY) {
          // Inject Picture-in-Picture (clientSettingEnum 151) toggle into General settings (category 10135)
          const pipSetting = SubSettingMessage.create({
            settingBooleanRenderer: {
              itemId: 0,
              enableServiceEndpoint: {
                setClientSettingEndpoint: {
                  settingData: {
                    clientSettingEnum: {
                      item: SETTING_IDS.PIP_SETTING_ENUM
                    },
                    boolValue: true
                  }
                }
              },
              disableServiceEndpoint: {
                setClientSettingEndpoint: {
                  settingData: {
                    clientSettingEnum: {
                      item: SETTING_IDS.PIP_SETTING_ENUM
                    },
                    boolValue: false
                  }
                }
              }
            }
          });
          category.subSettings.push(pipSetting);
        }
      });

      // Append Background Playback & Downloads settings entry (iconType 1093)
      const backgroundSetting = SettingItemMessage.create({
        backgroundPlayBackSettingRenderer: {
          backgroundPlayback: true,
          download: true,
          downloadQualitySelection: true,
          smartDownload: true,
          icon: {
            iconType: SETTING_IDS.BACKGROUND_ICON_TYPE
          }
        }
      });
      this.message.settingItems.push(backgroundSetting);
      this.needProcess = true;
      return this;
    }
  }

  class WatchHandler extends BaseYouTubeHandler {
    player;
    next;

    constructor(msgType = WatchMessage, name = "Watch") {
      super(msgType, name);
      this.player = new PlayerHandler();
      this.next = new NextHandler();
    }

    async pure() {
      for (const content of this.message.contents) {
        if (content.player) {
          this.player.message = content.player;
          await this.player.pure();
        }
        if (content.next) {
          this.next.message = content.next;
          await this.next.pure();
        }
        this.needProcess = true;
      }
      return this;
    }
  }

  const ENDPOINT_HANDLERS = new Map([
    ["browse", BrowseHandler],
    ["next", NextHandler],
    ["player", PlayerHandler],
    ["search", SearchHandler],
    ["reel_watch_sequence", ShortsHandler],
    ["guide", GuideHandler],
    ["get_setting", SettingHandler],
    ["get_watch", WatchHandler]
  ]);

  function createHandler(url) {
    for (const [endpointKey, HandlerClass] of ENDPOINT_HANDLERS.entries()) {
      if (url.includes(endpointKey)) {
        return new HandlerClass();
      }
    }
    return null;
  }

  async function main() {
    const handler = createHandler(client.request.url);
    if (handler) {
      const bodyBytes = client.response.bodyBytes;
      client.timeStart("fromBinary");
      handler.fromBinary(bodyBytes);
      client.timeEnd("fromBinary");

      client.timeStart("modify");
      await handler.pure();
      client.timeEnd("modify");

      handler.done();
    } else {
      client.msg(
        UPDATE_REQUIRED_NOTICE.title,
        UPDATE_REQUIRED_NOTICE.subtitle,
        UPDATE_REQUIRED_NOTICE.body
      );
      client.exit();
    }
  }

  main().catch(err => {
    console.log(err.message);
    client.exit();
  });
})();
