// Visitor's country from the edge's IP geolocation, so prices show in the right currency without
// a toggle. Payments use the same rule server-side (_shared/geo.ts), so the currency can't be picked.
import { countryFromRequest, currencyForCountry } from "../_shared/geo.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const country = await countryFromRequest(req);
  return new Response(JSON.stringify({ country, currency: country ? currencyForCountry(country) : null }), {
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "private, max-age=3600" },
  });
});
