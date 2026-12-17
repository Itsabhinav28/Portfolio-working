import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /* this app lives in a subfolder of the old site's repo */
  turbopack: { root: path.resolve(__dirname) },
};

export default config;
