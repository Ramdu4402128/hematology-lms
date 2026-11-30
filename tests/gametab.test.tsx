/* The learner-facing entry point to the game: every stage must have a working deep link. */
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GameTab } from "../src/pages/Learner";

describe("learner game tab", () => {
  const html = renderToStaticMarkup(<GameTab />);

  it("links to the game and to each of the six stages", () => {
    expect(html).toContain('href="/games/thrombocyte.html"');
    for (let i = 1; i <= 6; i++) expect(html).toContain(`href="/games/thrombocyte.html#stage-${i}"`);
  });

  it("opens in a new tab without handing the opener over", () => {
    const anchors = html.match(/<a [^>]*>/g) ?? [];
    expect(anchors.length).toBeGreaterThanOrEqual(7);
    for (const a of anchors) {
      expect(a).toContain('target="_blank"');
      expect(a).toContain('rel="noopener noreferrer"');
    }
  });

  it("keeps the draft notice with the link", () => {
    expect(html).toContain("ร่าง");
    expect(html).toContain("อาจารย์ตรวจทาน");
  });
});
