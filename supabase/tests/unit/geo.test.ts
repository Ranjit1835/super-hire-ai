import { describe, expect, it } from "vitest";
import { chargeCurrency, countryFromRequest, currencyForCountry } from "../../functions/_shared/geo";

const req = (h: Record<string, string>) => ({ headers: new Headers(h) });

describe("geo currency", () => {
  it("reads the CDN country header", () => {
    expect(countryFromRequest(req({ "cf-ipcountry": "in" }))).toBe("IN");
    expect(countryFromRequest(req({ "x-vercel-ip-country": "US" }))).toBe("US");
  });

  it("treats unknown and Tor as no country", () => {
    expect(countryFromRequest(req({ "cf-ipcountry": "XX" }))).toBeNull();
    expect(countryFromRequest(req({ "cf-ipcountry": "T1" }))).toBeNull();
    expect(countryFromRequest(req({}))).toBeNull();
  });

  it("charges INR only in India", () => {
    expect(currencyForCountry("IN")).toBe("INR");
    expect(currencyForCountry("AE")).toBe("USD");
  });

  it("country beats the currency the client asked for", () => {
    expect(chargeCurrency(req({ "cf-ipcountry": "US" }), "INR")).toBe("USD");
    expect(chargeCurrency(req({ "cf-ipcountry": "IN" }), "USD")).toBe("INR");
  });

  it("falls back to the client's choice when the country is unknown", () => {
    expect(chargeCurrency(req({}), "USD")).toBe("USD");
    expect(chargeCurrency(req({}), "INR")).toBe("INR");
    expect(chargeCurrency(req({}), undefined)).toBe("INR");
  });
});
