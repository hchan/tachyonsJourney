import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

function metaContent(attr: "name" | "property", key: string): string | undefined {
  const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`, "s");
  return re.exec(html)?.[1];
}

describe("index.html share-card meta", () => {
  it("og:title equals the page title", () => {
    const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
    expect(title).toBeTruthy();
    expect(metaContent("property", "og:title")).toBe(title);
  });
  it("og:description equals the description", () => {
    const d = metaContent("name", "description");
    expect(d).toBeTruthy();
    expect(metaContent("property", "og:description")).toBe(d);
  });
  it("has og:type and theme-color, and no og:image", () => {
    expect(metaContent("property", "og:type")).toBe("website");
    expect(metaContent("name", "theme-color")).toMatch(/^#[0-9a-f]{6}$/i);
    expect(html).not.toContain("og:image");
  });
});
