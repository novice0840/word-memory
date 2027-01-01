import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["shared", "data"],
};

export default config;
