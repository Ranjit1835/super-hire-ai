import { describe, it, expect } from "vitest";
import { reportedUrl } from "./visitor-stats";

const at = (path: string) => reportedUrl(`https://hiresume.in${path}`);

describe("reportedUrl", () => {
  it("never sends a token or id that opens someone's report", () => {
    expect(at("/analysis/guest/3f2a-secret")).toBe("https://hiresume.in/analysis/guest/[token]");
    expect(at("/analysis/3f2a-secret")).toBe("https://hiresume.in/analysis/[id]");
    expect(at("/fix/guest/3f2a-secret")).toBe("https://hiresume.in/fix/guest/[token]");
    expect(at("/fix/3f2a-secret")).toBe("https://hiresume.in/fix/[id]");
    expect(at("/studio/shared/3f2a-secret")).toBe("https://hiresume.in/studio/[id]");
    expect(at("/auth?guestToken=3f2a-secret&utm_source=instagram#access_token=x")).toBe("https://hiresume.in/auth?utm_source=instagram");
  });

  it("does not count portals or admin pages", () => {
    for (const p of ["/c/org-1/students", "/t/tok", "/admin/service-orders", "/share/tok"]) expect(at(p)).toBeNull();
  });

  it("keeps public pages as they are", () => {
    expect(at("/linkedin-profile-makeover")).toBe("https://hiresume.in/linkedin-profile-makeover");
  });
});
