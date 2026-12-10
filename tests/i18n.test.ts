import { describe, expect, test } from "bun:test";
import { translate, translateCurrent } from "../src/i18n/translate";
import { messages } from "../src/i18n/messages";
import { formatTagLabel } from "../src/lib/tags";
import { formatTotalTime } from "../src/lib/utils";

test("recipe card durations and preset tags follow the selected language", () => {
  expect(formatTotalTime(10, 15, "ko")).toBe("25분");
  expect(formatTotalTime(10, 60, "ko")).toBe("1시간 10분");
  expect(formatTotalTime(10, 60, "ja")).toBe("1時間10分");
  expect(formatTotalTime(10, 60, "en")).toBe("1h 10m");
  expect(formatTotalTime(undefined, 0, "ko")).toBe("");
  const korean = (key: string) => translate("ko", key);
  expect(formatTagLabel("dinner", korean)).toBe("저녁");
  expect(formatTagLabel("dinner", (key) => translate("ja", key))).toBe("夕食");
  expect(formatTagLabel("dinner", (key) => translate("en", key))).toBe("dinner");
  expect(formatTagLabel("Save", korean)).toBe("Save");
});

describe("translate", () => {
  test("uses Japanese and Korean catalog entries while English stays unchanged", () => {
    expect(translate("ja", "Add recipe")).toBe("レシピを追加");
    expect(translate("ko", "Add recipe")).toBe("레시피 추가");
    expect(translate("en", "Add recipe")).toBe("Add recipe");
  });

  test("keeps language names distinct from favorite cuisine labels", () => {
    expect(translate("ko", "Japanese")).toBe("일본어");
    expect(translate("ko", "Korean")).toBe("한국어");
    expect(translate("ko", "Japan")).toBe("일본");
    expect(translate("ko", "Korea")).toBe("한국");
    expect(translate("ko", "Filipino")).toBe("필리핀");
    expect(translate("ja", "Japan")).toBe("日本");
    expect(translate("ja", "Korea")).toBe("韓国");
    expect(translate("ja", "Filipino")).toBe("フィリピン");
    expect(translate("ko", "Time")).toBe("시간");
    expect(translate("ko", "By department")).toBe("매장 구역별");
    expect(translate("ko", "{count} items", { count: 3 })).toBe("항목 3개");
  });

  test("localizes dynamic API provider errors using the active document language", () => {
    const previous = globalThis.document;
    Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { lang: "ja" } } });
    try {
      expect(translateCurrent("Unknown provider: example")).toBe("不明なAIプロバイダー: example");
      expect(translateCurrent("Unknown provider for chat: example")).toBe("chatのAIプロバイダーが不明です: example");
    } finally {
      Object.defineProperty(globalThis, "document", { configurable: true, value: previous });
    }
  });
  test("Japanese and Korean catalogs cover the same keys", () => {
    expect(Object.keys(messages.ja).sort()).toEqual(Object.keys(messages.ko).sort());
    expect(Object.values(messages.ja).every(Boolean)).toBe(true);
    expect(Object.values(messages.ko).every(Boolean)).toBe(true);
  });
  test("falls back to English and interpolates values without losing unknown placeholders", () => {
    expect(translate("ko", "Saved {count} recipes", { count: 2 })).toBe("레시피 2개 저장됨");
    expect(translate("ja", "Unknown {thing} {missing}", { thing: "test" })).toBe("Unknown test {missing}");
  });
});
