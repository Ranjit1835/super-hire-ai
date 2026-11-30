// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { chargeCurrency, clientIp, countryFromRequest, currencyForCountry } from "../../functions/_shared/geo";

const req = (h: Record<string, string>) => ({ headers: new Headers(h) });
const lookup = (country: string | null, ok = true) =>
  vi.fn(async () => new Response(JSON.stringify(country ? { ip: "x", country } : {}), { status: ok ? 200 : 500 })) as unknown as typeof fetch;

describe("geo currency", () => {
  it("uses a CDN country header when there is one, without a lookup", async () => {
    const f = lookup("US");
    expect(await countryFromRequest(req({ "cf-ipcountry": "in" }), f)).toBe("IN");
    expect(f).not.toHaveBeenCalled();
  });

  it("otherwise looks the caller's IP up", async () => {
    const f = lookup("IN");
    expect(await countryFromRequest(req({ "cf-connecting-ip": "49.36.1.10" }), f)).toBe("IN");
    expect(String((f as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0])).toContain("49.36.1.10");
  });

  it("no IP, unknown, Tor or a failed lookup mean no country", async () => {
    expect(await countryFromRequest(req({}), lookup("IN"))).toBeNull();
    expect(await countryFromRequest(req({ "cf-ipcountry": "XX" }), lookup(null))).toBeNull();
    expect(await countryFromRequest(req({ "cf-connecting-ip": "10.0.0.9" }), lookup("US", false))).toBeNull();
  });

  it("reads the IP from cf-connecting-ip, then x-forwarded-for, and rejects junk", () => {
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(req({ "cf-connecting-ip": "2401:4900::1" }))).toBe("2401:4900::1");
    expect(clientIp(req({ "cf-connecting-ip": "../etc" }))).toBeNull();
  });

  it("charges INR only in India; country beats what the client asked for", async () => {
    expect(currencyForCountry("IN")).toBe("INR");
    expect(currencyForCountry("AE")).toBe("USD");
    expect(await chargeCurrency(req({ "cf-ipcountry": "US" }), "INR")).toBe("USD");
    expect(await chargeCurrency(req({ "cf-ipcountry": "IN" }), "USD")).toBe("INR");
  });

  it("falls back to the client's choice when the country is unknown", async () => {
    expect(await chargeCurrency(req({}), "USD")).toBe("USD");
    expect(await chargeCurrency(req({}), undefined)).toBe("INR");
  });
});
