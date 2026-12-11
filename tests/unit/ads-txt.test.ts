import { describe, expect, it } from "vitest";
import {
  adsTxtHasPublisher,
  adsenseScriptSrc,
  buildAdsTxt,
  isValidPublisherId,
  toAdsTxtPublisher,
} from "@/lib/adsense/ads-txt";

const ID = "ca-pub-1234567890123456";

describe("publisher ID", () => {
  it.each([
    [ID, true],
    ["ca-pub-123456789012345", false], // 15 digits
    ["ca-pub-12345678901234567", false], // 17 digits
    ["pub-1234567890123456", false], // missing ca-
    ["ca-pub-12345678901234ab", false],
    [" ca-pub-1234567890123456", false],
    ["", false],
    [null, false],
    [undefined, false],
  ])("%s → %s", (id, ok) => {
    expect(isValidPublisherId(id)).toBe(ok);
  });
});

describe("buildAdsTxt", () => {
  it("drops the ca- prefix and uses Google's fixed tag ID", () => {
    expect(buildAdsTxt(ID)).toBe(
      "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n",
    );
  });

  it("returns null without a valid ID", () => {
    expect(buildAdsTxt(null)).toBeNull();
    expect(buildAdsTxt("ca-pub-1")).toBeNull();
  });

  it("only strips a leading ca-", () => {
    expect(toAdsTxtPublisher(ID)).toBe("pub-1234567890123456");
  });

  it("builds the script URL with the full client ID", () => {
    expect(adsenseScriptSrc(ID)).toBe(
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456",
    );
  });
});

describe("adsTxtHasPublisher", () => {
  it("accepts our own output", () => {
    expect(adsTxtHasPublisher(buildAdsTxt(ID)!, ID)).toBe(true);
  });

  it("is case-insensitive and ignores comments, CRLF and other lines", () => {
    const body =
      "# ads.txt\r\nexample.com, pub-1, DIRECT\r\nGOOGLE.COM , PUB-1234567890123456 , direct # main\r\n";
    expect(adsTxtHasPublisher(body, ID)).toBe(true);
  });

  it("rejects a different ID, RESELLER, or a commented-out line", () => {
    expect(
      adsTxtHasPublisher(
        "google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0",
        ID,
      ),
    ).toBe(false);
    expect(
      adsTxtHasPublisher("google.com, pub-1234567890123456, RESELLER", ID),
    ).toBe(false);
    expect(
      adsTxtHasPublisher("# google.com, pub-1234567890123456, DIRECT", ID),
    ).toBe(false);
    expect(adsTxtHasPublisher("", ID)).toBe(false);
  });
});
