/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
            {
                protocol: 'https',
                hostname: 'upload.wikimedia.org',
            },
            {
                protocol: 'https',
                hostname: 'm.media-amazon.com',
            },
            {
                protocol: 'https',
                hostname: 'www.amd.com',
            },
            {
                protocol: 'https',
                hostname: 'www.inno3d.com',
            },
            {
                protocol: 'https',
                hostname: 'www.cleanpng.com',
            },
            {
                protocol: 'https',
                hostname: 'content.it4profit.com',
            },
            {
                protocol: 'https',
                hostname: 'dlcdnwebimgs.asus.com',
            },
            {
                protocol: 'https',
                hostname: 'c1.neweggimages.com',
            },
        ],
    },
};

export default nextConfig;
