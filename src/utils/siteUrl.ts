// The production address, used for canonical links, sitemap.xml and
// robots.txt. Change it here if the app moves to its own domain.
// Import-free: the `mcp` Edge Function uses it too.
export const SITE_URL = 'https://msb-personal.vercel.app';

// What the user pastes into Claude. vercel.json forwards it to the `mcp` Edge
// Function, which must name this exact address or sign-in fails, so a change
// here means redeploying that function and connecting Claude again.
export const MCP_URL = `${SITE_URL}/api/mcp`;
