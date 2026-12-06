const isPagesBuild = process.env.GITHUB_PAGES === "true";

/** @type {import('next').NextConfig} */
const nextConfig = isPagesBuild
  ? {
      output: "export",
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
