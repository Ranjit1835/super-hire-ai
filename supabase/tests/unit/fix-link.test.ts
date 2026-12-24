// @vitest-environment node
import { expect, it } from "vitest";
import { maskEmail, nextLinkEmail } from "../../functions/_shared/fix-link";

it("allows 3 link emails a day and starts again the next day", () => {
  expect(nextLinkEmail({ link_email_day: null, link_email_count: 0 }, "2026-12-24")).toBe(1);
  expect(nextLinkEmail({ link_email_day: "2026-12-24", link_email_count: 2 }, "2026-12-24")).toBe(3);
  expect(nextLinkEmail({ link_email_day: "2026-12-24", link_email_count: 3 }, "2026-12-24")).toBeNull();
  expect(nextLinkEmail({ link_email_day: "2026-12-23", link_email_count: 3 }, "2026-12-24")).toBe(1);
});
it("doesn't show the full address on the page", () => {
  expect(maskEmail("asha.rao@example.com")).toBe("as***@example.com");
  expect(maskEmail("a@x.in")).toBe("a***@x.in");
});
