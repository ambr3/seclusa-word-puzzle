/* Crossword logic tests: clue bank sanity, grid generation, numbering. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const jsDir = join(here, "..", "static", "js");

const win = {};
for (const f of ["clues-nature.js", "clues-world.js", "clues-life.js", "crossword-logic.js"]) {
  new Function("window", readFileSync(join(jsDir, f), "utf8"))(win);
}
const CW = win.Crossword;

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("clue bank is large, tidy and unique", () => {
  const bank = CW.getBank();
  assert.ok(bank.length >= 1200, "bank has " + bank.length);
  const seen = new Set();
  for (const e of bank) {
    assert.match(e.answer, /^[A-Z]{3,12}$/);
    assert.ok(e.clue.length >= 3, e.answer + " clue too short");
    assert.ok(!seen.has(e.answer), "duplicate " + e.answer);
    seen.add(e.answer);
    assert.ok(!new RegExp("\\b" + e.answer + "\\b", "i").test(e.clue), e.answer + " is given away in its clue");
  }
});

test("clue bank stays neutral", () => {
  const banned = /\b(sex|sexy|sexual|porn|nude|naked|rape|racist|racism|nazi|hitler|slave|slavery|genocide|terror|terrorist|suicide|murder|kill|killer|gun|rifle|bomb|weapon|drug|drugs|cocaine|heroin|alcohol|beer|wine|whisky|vodka|gambling|casino|religion|god|jesus|allah|church|christmas|easter|politics|election|war)\b/i;
  const answers = new Set(["WINE", "BEER", "WAR", "GUN", "GOD", "CHURCH", "DRUG", "BOMB", "KILL"]);
  for (const e of CW.getBank()) {
    assert.ok(!banned.test(e.clue), "sensitive word in clue: " + e.answer + " | " + e.clue);
    assert.ok(!answers.has(e.answer), "sensitive answer " + e.answer);
  }
});

for (const diff of ["easy", "medium", "hard"]) {
  test("make(" + diff + ") builds clean connected grids", () => {
    const lv = CW.LEVELS[diff];
    for (let i = 0; i < 25; i++) {
      const puz = CW.make(lcg(i * 7919 + 3), { difficulty: diff });
      assert.ok(puz, "no puzzle for seed " + i);
      assert.ok(puz.words.length >= lv.words - 1, diff + " got " + puz.words.length);
      assert.ok(puz.w <= lv.size && puz.h <= lv.size);
      assert.deepEqual(CW.validate(puz), []);
      const answers = puz.words.map((w) => w.answer);
      assert.equal(new Set(answers).size, answers.length, "repeated answer");
      // every word matches its cells, every word has a number
      for (const w of puz.words) {
        assert.ok(w.num > 0);
        for (let k = 0; k < w.answer.length; k++) {
          const r = w.row + (w.dir === "down" ? k : 0);
          const c = w.col + (w.dir === "across" ? k : 0);
          assert.equal(puz.cells[r][c].ch, w.answer[k]);
        }
        assert.equal(puz.cells[w.row][w.col].num, w.num);
      }
    }
  });
}

test("same seed gives the same grid", () => {
  const a = CW.make(lcg(42), { difficulty: "medium" });
  const b = CW.make(lcg(42), { difficulty: "medium" });
  assert.deepEqual(a.words.map((w) => w.answer), b.words.map((w) => w.answer));
});
