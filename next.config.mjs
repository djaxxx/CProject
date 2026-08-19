/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        optimizePackageImports: [
            'lucide-react',
            'framer-motion',
            '@radix-ui/react-dialog',
            '@radix-ui/react-tabs',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-switch',
        ],
    },
    images: {
        formats: ['image/avif', 'image/webp'],
        minimumCacheTTL: 60 * 60 * 24 * 30,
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
    webpack: (config, { dev }) => {
        if (dev) {
            config.watchOptions = {
                ...config.watchOptions,
                ignored: [
                    '**/.next/**',
                    '**/node_modules/**',
                    '**/public/products/**',
                    '**/Memoire/**',
                    '**/stripe.exe',
                ],
            }
        }

        return config
    },

    /**
     * En-têtes de sécurité HTTP appliqués à toutes les routes.
     * Ces en-têtes constituent une couche de défense en profondeur
     * contre les attaques côté client (XSS, clickjacking, MIME-sniffing).
     */
    async headers() {
        return [
            {
                // Appliquer à toutes les routes
                source: '/(.*)',
                headers: [
                    {
                        // CSP : restreint les sources de contenu exécutable.
                        // 'unsafe-inline'/'unsafe-eval' nécessaires pour Next.js en dev,
                        // à durcir en production avec des nonces.
                        key: 'Content-Security-Policy',
                        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://js.stripe.com; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com; frame-src https://js.stripe.com https://hooks.stripe.com; font-src 'self' https://fonts.gstatic.com;",
                    },
                    {
                        // Empêche le navigateur de deviner le type MIME (prévient les attaques MIME-sniffing)
                        key: 'X-Content-Type-Options',
                        value: 'nosniff',
                    },
                    {
                        // Interdit l'affichage du site dans une iframe (protection anti-clickjacking)
                        key: 'X-Frame-Options',
                        value: 'DENY',
                    },
                    {
                        // Active le filtre XSS du navigateur en mode blocage
                        key: 'X-XSS-Protection',
                        value: '1; mode=block',
                    },
                    {
                        // Contrôle les informations envoyées dans le header Referer
                        // Envoie l'origine complète uniquement pour les requêtes same-origin
                        key: 'Referrer-Policy',
                        value: 'strict-origin-when-cross-origin',
                    },
                    {
                        // Désactive l'accès aux API sensibles du navigateur (caméra, micro, géoloc)
                        key: 'Permissions-Policy',
                        value: 'camera=(), microphone=(), geolocation=()',
                    },
                    {
                        // Force HTTPS pendant 2 ans, inclut les sous-domaines
                        // preload permet l'inscription dans la liste HSTS des navigateurs
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains; preload',
                    },
                ],
            },
        ]
    },
};

export default nextConfig;
