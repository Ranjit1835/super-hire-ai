import { beforeEach, expect, it } from "vitest";
import { earlierScores, rememberCheck } from "./check-history";

const hash = (c: string) => c.repeat(64);
beforeEach(() => localStorage.clear());

it("shows how one person's score moved, and ignores other people and the same file", async () => {
  await rememberCheck("t1", "Asha asha@x.in", hash("a"), 48);
  expect(earlierScores("t1")).toBeNull();
  await rememberCheck("t2", "Ravi ravi@x.in", hash("b"), 90);
  expect(earlierScores("t2")).toBeNull();
  await new Promise((r) => setTimeout(r, 2));
  await rememberCheck("t3", "Asha ASHA@x.in v2", hash("c"), 63);
  await new Promise((r) => setTimeout(r, 2));
  await rememberCheck("t4", "Asha asha@x.in v3", hash("d"), 71);
  expect(earlierScores("t4")).toEqual({ first: 48, previous: 63, versions: 3 });
  await new Promise((r) => setTimeout(r, 2));
  await rememberCheck("t5", "Asha asha@x.in v3", hash("d"), 71);
  expect(earlierScores("t5")).toEqual({ first: 48, previous: 63, versions: 3 });
  expect(localStorage.getItem("hiresume_checks")).not.toContain("asha@x.in");
});

it("stays quiet with no email, no score or broken storage", async () => {
  await rememberCheck("t1", "no address here", hash("a"), 50);
  await rememberCheck("t2", "a@x.in", hash("a"), undefined);
  expect(localStorage.getItem("hiresume_checks")).toBeNull();
  localStorage.setItem("hiresume_checks", "{bad");
  expect(earlierScores("t1")).toBeNull();
});
