/** @type {import('next').NextConfig} */
import { withWorkflow } from "workflow/next"; 

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "**.vercel-storage.com",
      },
    ],
  },
};

export default withWorkflow(nextConfig); 
