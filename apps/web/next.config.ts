import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  poweredByHeader: false,
  // Photos are made smaller in the browser first. The API allows up to 4 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  transpilePackages: ["@tarry/api-client", "@tarry/ui"],
};

export default nextConfig;
