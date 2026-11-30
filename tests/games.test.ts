/* Contract tests for the Thrombocyte stage modules.
   They run the stage files the same way the browser does (they attach themselves to
   window.STAGES) and check the shape every stage must keep, so a typo in one stage
   cannot quietly break the game. */
import { describe, expect, it, beforeAll } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

type Stage = Record<string, any>;

const GAMES = join(process.cwd(), "games");
const STAGE_DIR = join(GAMES, "stages");
let stages: Record<string, Stage> = {};

beforeAll(() => {
  const sandbox: Record<string, any> = {};
  sandbox.window = sandbox;
  sandbox.STAGES = {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(GAMES, "shared", "plugkit.js"), "utf8"), sandbox);
  for (const f of readdirSync(STAGE_DIR).filter((n) => n.endsWith(".js")).sort()) {
    vm.runInContext(readFileSync(join(STAGE_DIR, f), "utf8"), sandbox);
  }
  stages = sandbox.STAGES;
});

const KINDS = new Set(["wall", "lumen", "collagen", "vwf", "leak", "wound", "tf"]);

describe("thrombocyte stages", () => {
  it("registers all six stages with ids matching their keys", () => {
    const keys = Object.keys(stages).map(Number).sort((a, b) => a - b);
    expect(keys).toEqual([1, 2, 3, 4, 5, 6]);
    for (const k of keys) expect(stages[k].id).toBe(k);
  });

  it("gives every stage the fields the engine reads", () => {
    for (const s of Object.values(stages)) {
      for (const field of ["place", "shear", "learn", "mission", "cols", "rows", "maxB", "maxT", "speed"]) {
        expect(s[field], `stage ${s.id} is missing ${field}`).toBeDefined();
      }
      for (const fn of ["terrain", "setup", "endTurn", "win", "coach"]) {
        expect(typeof s[fn], `stage ${s.id}.${fn}`).toBe("function");
      }
      expect(s.cols).toBeGreaterThan(5);
      expect(s.rows).toBeGreaterThan(3);
      expect(s.maxB).toBeGreaterThan(0);
      expect(s.maxT).toBeGreaterThan(0);
      expect(Array.isArray(s.ladder) && s.ladder.length).toBeTruthy();
      expect(Array.isArray(s.legend) && s.legend.length).toBeTruthy();
    }
  });

  it("only produces terrain kinds the renderer knows", () => {
    for (const s of Object.values(stages)) {
      for (let c = 0; c < s.cols; c++) {
        for (let r = 0; r < s.rows; r++) {
          const k = s.terrain(c, r, { data: {} });
          expect(KINDS.has(k), `stage ${s.id} tile ${c},${r} → ${k}`).toBe(true);
        }
      }
    }
  });

  it("gives every interior row a flow speed", () => {
    for (const s of Object.values(stages)) {
      for (let r = 1; r < s.rows - 1; r++) {
        expect(typeof s.speed[r], `stage ${s.id} row ${r}`).toBe("number");
        expect(s.speed[r]).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the wound reachable: the row beside the injured wall is open water", () => {
    for (const s of Object.values(stages)) {
      const rowKinds = (r: number) =>
        Array.from({ length: s.cols }, (_, c) => s.terrain(c, r, { data: {} }));
      const injuredTop = rowKinds(0).some((k) => k !== "wall");
      const wallRow = injuredTop ? 0 : s.rows - 1;
      const near = injuredTop ? 1 : s.rows - 2;
      expect(rowKinds(wallRow).every((k) => k !== "lumen"), `stage ${s.id} wall row`).toBe(true);
      for (const k of rowKinds(near)) expect(k, `stage ${s.id} row ${near}`).toBe("lumen");
    }
  });

  it("declares actions the engine can render and run", () => {
    const seen = new Set<string>();
    for (const s of Object.values(stages)) {
      expect(Array.isArray(s.actions) && s.actions.length).toBeTruthy();
      const ids = new Set<string>();
      for (const a of s.actions) {
        expect(a.id, `stage ${s.id} action without id`).toBeTruthy();
        expect(ids.has(a.id), `stage ${s.id} duplicate action ${a.id}`).toBe(false);
        ids.add(a.id);
        seen.add(a.id);
        expect(typeof a.t).toBe("string");
        expect(typeof a.cost).toBe("number");
        expect(a.cost).toBeGreaterThan(0);
        expect(typeof a.check, `stage ${s.id} action ${a.id}.check`).toBe("function");
        expect(typeof a.run, `stage ${s.id} action ${a.id}.run`).toBe("function");
      }
      // the action bar hands out number keys 1-9
      expect(s.actions.length).toBeLessThanOrEqual(9);
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  it("writes a summary with a mechanism table and answerable quiz items", () => {
    for (const s of Object.values(stages)) {
      const sum = s.summary;
      expect(sum, `stage ${s.id} summary`).toBeTruthy();
      expect(typeof sum.title).toBe("function");
      expect(typeof sum.lesson).toBe("function");
      expect(typeof sum.stats).toBe("function");
      expect(typeof sum.clinic).toBe("function");
      expect(typeof sum.refs).toBe("string");
      expect(sum.refs).toContain("อาจารย์ตรวจทาน");
      expect(Array.isArray(sum.map) && sum.map.length).toBeGreaterThan(3);
      for (const row of sum.map) expect(row.length).toBe(2);
      expect(Array.isArray(sum.quiz) && sum.quiz.length).toBeGreaterThanOrEqual(3);
      for (const q of sum.quiz) {
        expect(typeof q.stem).toBe("string");
        expect(q.opts.length).toBeGreaterThanOrEqual(3);
        expect(Number.isInteger(q.ans)).toBe(true);
        expect(q.ans).toBeGreaterThanOrEqual(0);
        expect(q.ans).toBeLessThan(q.opts.length);
        expect(q.why.length, `stage ${s.id} quiz explanation too short`).toBeGreaterThan(40);
      }
    }
  });

  it("describes every patient mode it offers", () => {
    for (const s of Object.values(stages)) {
      if (!s.modes) continue;
      expect(s.modes.length).toBeGreaterThan(1);
      for (const m of s.modes) {
        expect(m.id).toBeTruthy();
        expect(m.label).toBeTruthy();
        expect(m.desc.length).toBeGreaterThan(20);
      }
      expect(typeof s.modeLabel, `stage ${s.id}.modeLabel`).toBe("function");
    }
  });

  it("ships the built single-file game with every stage inside", () => {
    const html = readFileSync(join(process.cwd(), "public", "games", "thrombocyte.html"), "utf8");
    for (const k of Object.keys(stages)) expect(html).toContain(`window.STAGES[${k}]`);
    expect(html).toContain("น้องเกล็ดน้อย");
    expect(html).toContain("Thrombo.boot()");
    // the cover artwork and its Join button come before the stage picker
    expect(html).toMatch(/window\.ART = \{[^]*"cover":"data:image\/webp;base64,/);
    expect(html).toContain('id="btnJoin"');
    // the CDN script must stay pinned to an exact version
    expect(html).toMatch(/cdnjs\.cloudflare\.com\/ajax\/libs\/pixi\.js\/\d+\.\d+\.\d+\/pixi\.min\.js/);
  });
});
