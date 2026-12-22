import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
  // Lets hosted previews load the development server.
  allowedDevOrigins: ["*.e2b.app"],
};

export default config;
