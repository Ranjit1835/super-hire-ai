// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const aiToolCall = vi.hoisted(() => vi.fn());
vi.mock("../../functions/_shared/ai.ts", () => ({ aiToolCall }));
import { makeFix, previewOf, whatWasLost } from "../../functions/_shared/make-fix";

const bullets = ["Built REST APIs in Java for billing", "Wrote SQL reports used by 12 stores", "Tested each release before it shipped", "Fixed login bugs in the web app", "Reviewed code from two other developers"];
const resume = `Asha Rao\nasha@x.in +91 90000 00000\nExperience\nDeveloper, Example Systems, 2023 - 2025\n${bullets.map((b) => `• ${b}`).join("\n")}\nEducation\nB.Tech 2023\nSkills\nJava, SQL`;
const fixed = (b: string[]) => ({
  name: "Asha Rao", email: "asha@x.in", phone: "+91 90000 00000", summary: "Java developer.", links: ["github.com/made-up"],
  experience: [{ title: "Developer", company: "Example Systems", duration: "2023 - 2025", bullets: b }, { title: "Intern", company: "Old Co", duration: "2022", bullets: ["Secret second job"] }],
  projects: [{ name: "Shop", tech: "React", bullets: [] }], education: [{ degree: "B.Tech", school: "JNTU", year: "2023" }], skills: ["Java", "SQL"], certifications: [],
});
afterEach(() => aiToolCall.mockReset());

describe("makeFix", () => {
  it("asks once more when the fix dropped bullets, and keeps the fuller one", async () => {
    aiToolCall.mockResolvedValueOnce(fixed(bullets.slice(0, 1))).mockResolvedValueOnce(fixed(bullets));
    const out = await makeFix(resume, {}, null);
    expect(out.experience[0].bullets).toHaveLength(5);
    expect(out.links).toEqual([]);
    expect(aiToolCall).toHaveBeenCalledTimes(2);
    expect(aiToolCall.mock.calls[1][0].messages[0].content).toMatch(/Bullets: the original has about 5, your version has 2/);
  });
  it("doesn't ask twice for a complete fix, and survives a failed second try", async () => {
    aiToolCall.mockResolvedValueOnce(fixed(bullets));
    await makeFix(resume, {}, null);
    expect(aiToolCall).toHaveBeenCalledTimes(1);
    aiToolCall.mockResolvedValueOnce(fixed([])).mockRejectedValueOnce(new Error("busy"));
    expect((await makeFix(resume, {}, null)).name).toBe("Asha Rao");
  });
  it("notices a check that passed before and fails now", () => {
    expect(whatWasLost(resume, { ...fixed(bullets), phone: "" })).toEqual([expect.stringMatching(/^Email and phone number/)]);
  });
});

describe("previewOf", () => {
  it("sends only the summary and the first job", () => {
    const p = previewOf(fixed(bullets));
    expect(p.first).toMatchObject({ title: "Developer", detail: "Example Systems, 2023 - 2025" });
    expect(p.more).toEqual({ jobs: 1, projects: 1, education: 1, skills: 2, certifications: 0 });
    expect(JSON.stringify(p)).not.toMatch(/Secret second job|Shop|JNTU|asha@x.in/);
  });
  it("uses the first project for a resume without jobs", () => {
    const p = previewOf({ summary: "s", experience: [], projects: [{ name: "Shop", tech: "React", bullets: ["Built a cart"] }] });
    expect(p.first).toEqual({ title: "Shop", detail: "React", bullets: ["Built a cart"] });
    expect(p.more.projects).toBe(0);
  });
});
