import { describe, expect, it } from "vitest";
import { acceptsAnswer } from "../src/features/ielts/full-mock-data";
import { mock as listening } from "../src/features/ielts/full-mock-listening";
import { mock as reading } from "../src/features/ielts/full-mock-reading";

describe("unofficial full-length IELTS mocks", () => {
  it("matches the Academic section sizes and durations", () => {
    const counts = (mock: typeof reading) => mock.sections.map(({ groups }) => groups.flatMap(({ questions }) => questions).length);
    expect(counts(reading)).toEqual([13, 13, 14]);
    expect(counts(listening)).toEqual([10, 10, 10, 10]);
    expect(reading.minutes).toBe(60);
    expect(listening.minutes).toBe(30);
    const readingWords = reading.sections.flatMap(({ text }) => text).join(" ").split(/\s+/).length;
    expect(readingWords).toBeGreaterThanOrEqual(2150);
    expect(readingWords).toBeLessThanOrEqual(2750);
    expect(listening.partStarts).toEqual([...listening.partStarts!].sort((a, b) => a - b));
    expect(new Set(listening.partStarts).size).toBe(4);
    expect(listening.partStarts?.[0]).toBe(0);
    expect(listening.partStarts?.[3]).toBeLessThan(28 * 60);
  });

  for (const mock of [listening, reading]) {
    it(`provides checked passage or transcript evidence for every ${mock.skill} answer`, () => {
      for (const { text, groups } of mock.sections) {
        for (const group of groups) {
          for (const item of group.questions) {
            expect(item.explanation.length, item.prompt).toBeGreaterThan(10);
            expect(text.join("\n"), item.prompt).toContain(item.evidence);
            const options = item.options ?? group.options;
            if (options) {
              expect(options, item.prompt).toContain(item.answer);
              for (const distractor of options.filter((option) => option !== item.answer)) {
                expect(acceptsAnswer(item, distractor), item.prompt).toBe(false);
              }
              if (options.length === 6 && options[0] === "A") {
                expect(text[item.answer.charCodeAt(0) - 65], item.prompt).toContain(item.evidence);
              }
            } else {
              const variants = [item.answer, ...(item.alternatives ?? [])];
              expect(variants.some((answer) => item.evidence.toLowerCase().includes(answer.toLowerCase())), item.prompt).toBe(true);
            }
            expect(acceptsAnswer(item, `  ${item.answer.toUpperCase()}  `), item.prompt).toBe(true);
            expect(acceptsAnswer(item, ""), item.prompt).toBe(false);
          }
        }
      }
    });
  }

  it("accepts the written-out workshop price and rejects other prices", () => {
    const price = listening.sections[0].groups[0].questions[2];
    expect(acceptsAnswer(price, "eighteen")).toBe(true);
    expect(acceptsAnswer(price, "20")).toBe(false);
  });
});
