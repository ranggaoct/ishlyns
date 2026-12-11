import { describe, expect, it } from "vitest";
import {
  classifyDevice,
  classifyReferrer,
  cleanPath,
  isBot,
} from "@/lib/analytics/classify";
import { isAllowed, parseAllowlist } from "@/lib/auth/allowlist";
import { AA, brandTokens, contrast } from "@/lib/brand/color";
import {
  change,
  formatDuration,
  journeyStep,
  toCsv,
} from "@/lib/dashboard/summary";
import { robotsAllowsRoot, robotsRules } from "@/lib/robots-rules";

describe("brand colour", () => {
  it("computes WCAG contrast", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrast("#5B4BFF", "#FFFFFF")).toBeGreaterThan(AA);
  });

  it.each(["#5B4BFF", "#0F766E", "#B91C1C", "#1D4ED8", "#7C3AED"])(
    "derived tokens for %s keep AA in both themes",
    (hex) => {
      const t = brandTokens(hex);
      expect(t.passes).toBe(true);
      expect(t.buttonContrast).toBeGreaterThanOrEqual(AA);
      for (const bg of ["#FFFFFF", "#F6F6F7", t.softLight])
        expect(contrast(t.prtLight, bg)).toBeGreaterThanOrEqual(AA);
      for (const bg of ["#09090B", "#121216", t.softDark])
        expect(contrast(t.prtDark, bg)).toBeGreaterThanOrEqual(AA);
    },
  );

  it("flags a light brand colour", () => {
    expect(brandTokens("#C8F560").passes).toBe(false);
  });
});

describe("admin allowlist", () => {
  const list = parseAllowlist(
    " Owner@Example.com, second@example.com\nnot-an-email ",
  );
  it("normalises and ignores junk", () => {
    expect([...list]).toEqual(["owner@example.com", "second@example.com"]);
    expect(isAllowed("OWNER@example.com ", list)).toBe(true);
    expect(isAllowed("other@example.com", list)).toBe(false);
    expect(isAllowed(null, list)).toBe(false);
    expect(isAllowed("a@b.c", parseAllowlist(undefined))).toBe(false);
  });
});

describe("analytics classification", () => {
  const page = new URL("https://rangkai.example/id/guides/x");
  it.each([
    [null, "direct"],
    ["https://www.google.co.id/", "organic"],
    ["https://l.instagram.com/", "social"],
    ["https://t.co/abc", "social"],
    ["https://rangkai.example/id", "direct"],
    ["https://someblog.example/post", "referral"],
    ["not a url", "direct"],
  ])("%s → %s", (ref, source) => {
    expect(classifyReferrer(ref, page)).toBe(source);
  });

  it("utm newsletter wins", () => {
    expect(
      classifyReferrer(
        "https://google.com",
        new URL("https://r.example/?utm_source=newsletter"),
      ),
    ).toBe("newsletter");
  });

  it("detects devices and bots, and strips queries from paths", () => {
    expect(
      classifyDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148",
      ),
    ).toBe("mobile");
    expect(
      classifyDevice("Mozilla/5.0 (Linux; Android 15; SM-X710) Safari/537.36"),
    ).toBe("tablet");
    expect(classifyDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(
      "desktop",
    );
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/140")).toBe(false);
    expect(cleanPath("/id/search?q=email@x.com#top")).toBe("/id/search");
  });
});

describe("robots.txt", () => {
  it("our rules allow Googlebot and the AdSense crawler", () => {
    const r = robotsRules("https://x.example");
    expect(robotsAllowsRoot(r, "Googlebot")).toBe(true);
    expect(robotsAllowsRoot(r, "Mediapartners-Google")).toBe(true);
    expect(r.sitemap).toBe("https://x.example/sitemap.xml");
  });
});

describe("dashboard helpers", () => {
  it("journey steps", () => {
    expect(
      journeyStep({
        adsenseStatus: "not_applied",
        publisherOk: false,
        blockingFailures: 3,
      }),
    ).toBe("setup");
    expect(
      journeyStep({
        adsenseStatus: "not_applied",
        publisherOk: true,
        blockingFailures: 3,
      }),
    ).toBe("content");
    expect(
      journeyStep({
        adsenseStatus: "pending",
        publisherOk: true,
        blockingFailures: 0,
      }),
    ).toBe("apply");
    expect(
      journeyStep({
        adsenseStatus: "approved",
        publisherOk: false,
        blockingFailures: 9,
      }),
    ).toBe("approved");
  });

  it("change and duration", () => {
    expect(change(150, 100)).toBeCloseTo(0.5);
    expect(change(5, 0)).toBeNull();
    expect(change(null, 3)).toBeNull();
    expect(formatDuration(49.4)).toBe("49s");
    expect(formatDuration(125)).toBe("2m 05s");
    expect(formatDuration(null)).toBe("—");
  });

  it("CSV quotes and neutralises formulas", () => {
    expect(
      toCsv(
        ["a", "b"],
        [
          ["=SUM(A1)", 'say "hi", ok'],
          [-5, "x"],
        ],
      ),
    ).toBe(`a,b\r\n'=SUM(A1),"say ""hi"", ok"\r\n-5,x\r\n`);
  });
});
