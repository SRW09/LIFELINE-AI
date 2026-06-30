import type { NextConfig } from "next";

// Automatically detect repository name for GitHub Pages deployment
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const isUserPage = repoName?.toLowerCase().endsWith('.github.io');
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? (process.env.GITHUB_ACTIONS === 'true' && repoName && !isUserPage ? `/${repoName}` : '');

const nextConfig: NextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath || '',
  },
};

export default nextConfig;
