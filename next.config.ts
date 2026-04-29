import type { NextConfig } from "next";

// In development, allow any tunnel origin by using wildcard patterns
const nextConfig: NextConfig = {
  // These will match subdomains dynamically
  allowedDevOrigins: ['*.trycloudflare.com', '*.loca.lt', '*.ngrok.io'],
};

export default nextConfig;
