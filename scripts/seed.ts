
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const OPEN_DB_PATH = path.join(process.cwd(), 'open-db');
const LOG_FILE = path.join(process.cwd(), 'seed_log.txt');

// --- PREMIUM IMAGES MAP ---
const PREMIUM_IMAGES_MAP: Record<string, string> = {
    // NVIDIA RTX 40 Series
    'RTX 4090': 'https://upload.wikimedia.org/wikipedia/commons/e/ea/NVIDIA_RTX_4090_Founders_Edition_-_Verpackung_%28ZMASLO%29_%28cropped%29.png',
    'RTX 4080 Super': 'https://m.media-amazon.com/images/I/711m1kMhVXL._AC_SL1500_.jpg', // Placeholder (PNY)
    'RTX 4080': 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/NVIDIA_GeForce_RTX_4080_Founders_Edition_-_Verpackung_%28ZMASLO%29.jpg/640px-NVIDIA_GeForce_RTX_4080_Founders_Edition_-_Verpackung_%28ZMASLO%29.jpg',
    'RTX 4070 Ti Super': 'https://m.media-amazon.com/images/I/71lYk5j-k1L._AC_SL1500_.jpg', // Placeholder
    'RTX 4070 Ti': 'https://www.inno3d.com/products/LP_4070Ti_X3_OC_blank_bg_X3.png',
    'RTX 4070 Super': 'https://m.media-amazon.com/images/I/71lYk5j-k1L._AC_SL1500_.jpg', // Placeholder
    'RTX 4070': 'https://m.media-amazon.com/images/I/71lYk5j-k1L._AC_SL1500_.jpg', // ASUS Dual
    'RTX 4060 Ti': 'https://m.media-amazon.com/images/I/71tDu6j-k1L._AC_SL1500_.jpg', // Placeholder
    'RTX 4060': 'https://m.media-amazon.com/images/I/71tDu6j-k1L._AC_SL1500_.jpg', // ASUS Dual

    // NVIDIA RTX 30 Series
    'RTX 3090 Ti': 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Nvidia_GeForce_RTX_3090_Founders_Edition.png/800px-Nvidia_GeForce_RTX_3090_Founders_Edition.png', // Placeholder
    'RTX 3090': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Nvidia_GeForce_RTX_3090_Founders_Edition.jpg/640px-Nvidia_GeForce_RTX_3090_Founders_Edition.jpg',
    'RTX 3080 Ti': 'https://m.media-amazon.com/images/I/7120Gg8W4VL._AC_SL1500_.jpg', // Placeholder
    'RTX 3080': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Nvidia_GeForce_RTX_3080_Founders_Edition.jpg/640px-Nvidia_GeForce_RTX_3080_Founders_Edition.jpg',
    'RTX 3070 Ti': 'https://m.media-amazon.com/images/I/71c3o6+1k8L._AC_SL1500_.jpg', // Placeholder
    'RTX 3070': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg/640px-Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg',
    'RTX 3060 Ti': 'https://m.media-amazon.com/images/I/71y-k9-4U9L._AC_SL1500_.jpg', // EVGA XC
    'RTX 3060': 'https://m.media-amazon.com/images/I/715-W5-2xRL._AC_SL1500_.jpg', // MSI Ventus
    'RTX 3050': 'https://m.media-amazon.com/images/I/715-W+t+kLL._AC_SL1500_.jpg', // Placeholder

    // AMD Radeon RX 7000 Series
    'RX 7900 XTX': 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg',
    'RX 7900 XT': 'https://m.media-amazon.com/images/I/81gC7h+lHcL._AC_SL1500_.jpg', // XFX Speedster
    'RX 7800 XT': 'https://m.media-amazon.com/images/I/81+Gj7+lXL._AC_SL1500_.jpg', // PowerColor Hellhound
    'RX 7700 XT': 'https://m.media-amazon.com/images/I/81+Gj7+lXL._AC_SL1500_.jpg', // PowerColor Fighter
    'RX 7600': 'https://m.media-amazon.com/images/I/717-q5-2xRL._AC_SL1500_.jpg', // Sapphire Pulse

    // AMD Radeon RX 6000 Series
    'RX 6950 XT': 'https://upload.wikimedia.org/wikipedia/commons/1/1b/AMD_RX_6900XT_.jpg', // Placeholder
    'RX 6900 XT': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg',
    'RX 6800 XT': 'https://m.media-amazon.com/images/I/81u2+j+kL._AC_SL1500_.jpg', // PowerColor Red Dragon
    'RX 6800': 'https://m.media-amazon.com/images/I/81u2+j+kL._AC_SL1500_.jpg', // Placeholder
    'RX 6750 XT': 'https://m.media-amazon.com/images/I/81B+j+kL._AC_SL1500_.jpg', // Placeholder
    'RX 6700 XT': 'https://m.media-amazon.com/images/I/716-q5-2xRL._AC_SL1500_.jpg', // Sapphire Pulse
    'RX 6650 XT': 'https://m.media-amazon.com/images/I/81+j+kL._AC_SL1500_.jpg', // Placeholder
    'RX 6600 XT': 'https://m.media-amazon.com/images/I/715-q5-2xRL._AC_SL1500_.jpg', // Sapphire Pulse
    'RX 6600': 'https://m.media-amazon.com/images/I/714-q5-2xRL._AC_SL1500_.jpg', // Sapphire Pulse
    'RX 6500 XT': 'https://m.media-amazon.com/images/I/81+j+kL._AC_SL1500_.jpg', // Placeholder

    // Intel Arc
    'Arc A770': 'https://m.media-amazon.com/images/I/61+j+kL._AC_SL1000_.jpg', // Generic Placeholder
    'Arc A750': 'https://m.media-amazon.com/images/I/61+j+kL._AC_SL1000_.jpg', // Generic Placeholder

    // Intel Core 14th Gen
    'i9-14900K': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Intel_Core_i9-14900K_%28INVADERPC%29.png',
    'i9-14900KF': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Intel_Core_i9-14900K_%28INVADERPC%29.png',
    'i7-14700K': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Intel_Core_i7_Logo_2020.svg/1200px-Intel_Core_i7_Logo_2020.svg.png', // Generic i7 Logo
    'i5-14600K': 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Intel_Core_i5_Logo_2020.svg/1200px-Intel_Core_i5_Logo_2020.svg.png', // Generic i5 Logo
    'i5-14400F': 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Intel_Core_i5_Logo_2020.svg/1200px-Intel_Core_i5_Logo_2020.svg.png', // Generic i5 Logo

    // Intel Core 13th Gen
    'i9-13900K': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Intel_Core_i9-14900K_%28INVADERPC%29.png', // Placeholder
    'i7-13700K': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Intel_Core_i7_13700K.jpg/640px-Intel_Core_i7_13700K.jpg',
    'i5-13600K': 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Intel_Core_i5_Logo_2020.svg/1200px-Intel_Core_i5_Logo_2020.svg.png', // Generic i5 Logo
    'i5-13400F': 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Intel_Core_i5_Logo_2020.svg/1200px-Intel_Core_i5_Logo_2020.svg.png', // Generic i5 Logo
    'i3-13100F': 'https://m.media-amazon.com/images/I/61+j+kL._AC_SL1000_.jpg', // Generic Box

    // AMD Ryzen 7000 Series
    'Ryzen 9 7950X3D': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-9-7950x3d.png',
    'Ryzen 9 7950X': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-9-7950x.png',
    'Ryzen 9 7900X': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-9-7900x.png',
    'Ryzen 7 7800X3D': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-7-7800x3d.png',
    'Ryzen 7 7700X': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-7-7700x.png',
    'Ryzen 5 7600X': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-5-7600x.png',

    // AMD Ryzen 5000 Series
    'Ryzen 9 5950X': 'https://content.it4profit.com/pimg/s/resize/900x900x900x900/201030150012830411.jpg',
    'Ryzen 9 5900X': 'https://m.media-amazon.com/images/I/616VM20+AzL._AC_SL1384_.jpg',
    'Ryzen 7 5800X3D': 'https://m.media-amazon.com/images/I/616VM20+AzL._AC_SL1384_.jpg',
    'Ryzen 7 5800X': 'https://m.media-amazon.com/images/I/616VM20+AzL._AC_SL1384_.jpg',
    'Ryzen 7 5700X': 'https://m.media-amazon.com/images/I/616VM20+AzL._AC_SL1384_.jpg',
    'Ryzen 5 5600X': 'https://m.media-amazon.com/images/I/616VM20+AzL._AC_SL1384_.jpg',
    'Ryzen 5 5600': 'https://m.media-amazon.com/images/I/61+j+kL._AC_SL1000_.jpg', // Generic Box
    'Ryzen 5 5500': 'https://m.media-amazon.com/images/I/61+j+kL._AC_SL1000_.jpg', // Generic Box
};

// Fallback images by category
const CATEGORY_FALLBACKS: Record<string, string> = {
    'gpu': 'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&q=80&w=2070',
    'cpu': 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&q=80&w=2070',
    'motherboard': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'ram': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',
    'storage': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',
    'psu': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',
    'case': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'cooling': 'https://images.unsplash.com/photo-1587202372162-238a8b012663?auto=format&fit=crop&q=80&w=2070',
    'monitor': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',
    'peripheral': 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&q=80&w=2070',
    'default': 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=2070'
};

const PRICE_RANGES: Record<string, [number, number]> = {
    GPU: [200, 2000],
    CPU: [100, 1000],
    Motherboard: [100, 500],
    RAM: [50, 300],
    Storage: [30, 300],
    PCCase: [50, 300],
    PSU: [50, 300],
    Monitor: [100, 1000],
    default: [20, 200]
};

const CATEGORY_MAPPING: Record<string, string> = {
    'GPU': 'gpu',
    'CPU': 'cpu',
    'Motherboard': 'motherboard',
    'RAM': 'ram',
    'Storage': 'storage',
    'PSU': 'psu',
    'PCCase': 'case',
    'CPUCooler': 'cooling',
    'CaseFan': 'cooling',
    'ThermalCompound': 'cooling',
    'Monitor': 'monitor',
    'Mouse': 'peripheral',
    'Keyboard': 'peripheral',
    'Headphones': 'peripheral',
    'Speaker': 'peripheral',
    'Webcam': 'peripheral',
    'Microphone': 'peripheral',
    'VRHeadset': 'peripheral',
    'Accessory': 'accessory',
    'CaptureCard': 'accessory',
    'NetworkCard': 'network',
    'SoundCard': 'component',
    'OS': 'software'
};

function getRandomPrice(category: string): { min: number; max: number } {
    const range = PRICE_RANGES[category] || PRICE_RANGES.default;
    const min = Math.floor(Math.random() * (range[1] - range[0]) + range[0]);
    const max = Math.floor(min * (1 + Math.random() * 0.5));
    return { min, max };
}

function normalize(str: string): string {
    return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Sort keys by length descending to match longest first (e.g. "RTX 3060 Ti" before "RTX 3060")
const SORTED_KEYS = Object.keys(PREMIUM_IMAGES_MAP).sort((a, b) => normalize(b).length - normalize(a).length);

function getPremiumImage(name: string, model: string): string | null {
    const searchString = normalize(name + ' ' + model);

    for (const key of SORTED_KEYS) {
        const normalizedKey = normalize(key);
        if (searchString.includes(normalizedKey)) {
            return PREMIUM_IMAGES_MAP[key];
        }
    }
    return null;
}

// --- NEW MOCK SEEDING LOGIC ---

async function insertProducts(products: any[], categoryName: string) {
    const chunkSize = 100;
    for (let i = 0; i < products.length; i += chunkSize) {
        const chunk = products.slice(i, i + chunkSize);
        const { error } = await supabase.from('products').insert(chunk);

        if (error) {
            console.error(`Error inserting chunk for ${categoryName}:`, error);
        } else {
            console.log(`Inserted chunk ${i / chunkSize + 1} for ${categoryName}`);
        }
    }
}

async function seedMockData() {
    console.log('⚠️  OPEN-DB NOT FOUND -> SWITCHING TO MOCK MODE');
    console.log('Generaring high-quality mock data from PREMIUM_IMAGES_MAP...');

    const productsToInsert: any[] = [];

    for (const [key, rawImageUrl] of Object.entries(PREMIUM_IMAGES_MAP)) {
        // Simple heuristic to guess category and brand from name
        let categoryId = 'gpu'; // Default
        if (key.startsWith('i') || key.startsWith('Ryzen')) categoryId = 'cpu';

        let brand = 'NVIDIA';
        if (key.includes('RX ') || key.includes('Ryzen')) brand = 'AMD';
        if (key.startsWith('i') || key.startsWith('Arc')) brand = 'Intel';

        const { min, max } = getRandomPrice(categoryId === 'gpu' ? 'GPU' : 'CPU');

        // HOTFIX: Filter broken Amazon links
        let imageUrl = rawImageUrl;
        if (imageUrl.includes('amazon')) {
            imageUrl = CATEGORY_FALLBACKS[categoryId] || CATEGORY_FALLBACKS.default;
        }

        productsToInsert.push({
            name: key,
            brand: brand,
            model: key,
            specs: { description: "Mock data generated for MVP testing." },
            category_id: categoryId,
            market_price_min: min,
            market_price_max: max,
            image_url: imageUrl
        });
    }

    // Add some other components manually to fill categories
    const extraComponents = [
        { name: 'ASUS ROG Swift 360Hz', brand: 'ASUS', cat: 'monitor', img: CATEGORY_FALLBACKS.monitor },
        { name: 'Samsung Odyssey G9', brand: 'Samsung', cat: 'monitor', img: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070' },
        { name: 'Corsair RM850x', brand: 'Corsair', cat: 'psu', img: CATEGORY_FALLBACKS.psu },
        { name: 'NZXT H510 Elite', brand: 'NZXT', cat: 'case', img: CATEGORY_FALLBACKS.case },
        { name: 'Samsung 990 PRO 2TB', brand: 'Samsung', cat: 'storage', img: CATEGORY_FALLBACKS.storage },
        { name: 'G.SKILL Trident Z5 32GB', brand: 'G.SKILL', cat: 'ram', img: CATEGORY_FALLBACKS.ram },
    ];

    for (const item of extraComponents) {
        const { min, max } = getRandomPrice('default');
        productsToInsert.push({
            name: item.name,
            brand: item.brand,
            model: item.name,
            specs: { description: "Mock data generated for MVP testing." },
            category_id: item.cat,
            market_price_min: min,
            market_price_max: max,
            image_url: item.img
        });
    }

    await insertProducts(productsToInsert, "MOCK_DATA");
    console.log('✅ Mock Seeding completed.');
}

// --- MAIN SEED FUNCTION ---

async function seed() {
    console.log('Starting seed process...');
    fs.writeFileSync(LOG_FILE, 'Seed Log\n');

    if (!fs.existsSync(OPEN_DB_PATH)) {
        console.log('Clearing existing products...');
        // Clear products even in mock mode to avoid duplicates
        const { error: deleteError } = await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (deleteError) {
            console.error('Error clearing products:', deleteError);
        }
        await seedMockData();
        return;
    }

    console.log('Clearing existing products...');
    const { error: deleteError } = await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (deleteError) {
        console.error('Error clearing products:', deleteError);
    }

    const categories = fs.readdirSync(OPEN_DB_PATH).filter(file => {
        return fs.statSync(path.join(OPEN_DB_PATH, file)).isDirectory();
    });

    console.log(`Found categories: ${categories.join(', ')}`);

    for (const category of categories) {
        const dbCategoryId = CATEGORY_MAPPING[category];
        if (!dbCategoryId) {
            console.warn(`Skipping category ${category} (no mapping found)`);
            continue;
        }

        console.log(`Processing category: ${category} -> ${dbCategoryId}`);
        const categoryPath = path.join(OPEN_DB_PATH, category);
        const files = fs.readdirSync(categoryPath).filter(f => f.endsWith('.json'));

        const productsToInsert = [];

        for (const file of files) {
            try {
                const filePath = path.join(categoryPath, file);
                const content = fs.readFileSync(filePath, 'utf-8');
                const data = JSON.parse(content);

                const metadata = data.metadata || {};
                const name = metadata.name || data.name || 'Unknown Product';
                const brand = metadata.manufacturer || data.brand || 'Unknown Brand';
                let model = 'Unknown Model';
                if (metadata.part_numbers && metadata.part_numbers.length > 0) {
                    model = metadata.part_numbers[0];
                } else if (metadata.series) {
                    model = metadata.series;
                } else {
                    model = name;
                }

                const { min, max } = getRandomPrice(category);


                // 1. Try Local Optimized Image (Priority)
                const localImageName = `${data.opendb_id}.webp`;
                const localImagePath = path.join(process.cwd(), 'public', 'products', localImageName);

                let imageUrl: string | null = null;
                let isPremium = false;

                if (fs.existsSync(localImagePath)) {
                    // Path relative to public folder for Next.js
                    imageUrl = `/products/${localImageName}`;
                }

                // 2. Try Premium Map
                if (!imageUrl) {
                    imageUrl = getPremiumImage(name, model);
                    // HOTFIX: Amazon images are often broken/protected. Fallback to generic if Amazon.
                    if (imageUrl && imageUrl.includes('amazon')) {
                        imageUrl = null;
                    }
                    isPremium = !!imageUrl;
                }

                // 3. Fallback
                if (!imageUrl) {
                    imageUrl = CATEGORY_FALLBACKS[dbCategoryId] || CATEGORY_FALLBACKS['default'];
                }

                // Log assignments for debugging
                if (['GPU', 'CPU'].includes(category)) {
                    fs.appendFileSync(LOG_FILE, `[${category}] ${name} (${model}) -> ${isPremium ? 'PREMIUM' : 'FALLBACK'} (${imageUrl})\n`);
                }

                productsToInsert.push({
                    name: name,
                    brand: brand,
                    model: model,
                    specs: data,
                    category_id: dbCategoryId,
                    market_price_min: min,
                    market_price_max: max,
                    image_url: imageUrl
                });

            } catch (err) {
                console.error(`Error processing file ${file} in ${category}:`, err);
            }
        }

        if (productsToInsert.length > 0) {
            console.log(`Inserting ${productsToInsert.length} products for ${category}...`);
            await insertProducts(productsToInsert, category);
        } else {
            console.log(`No products found for ${category}`);
        }
    }

    console.log('Seeding completed.');
}

seed().catch(err => {
    console.error('Unhandled error:', err);
    process.exit(1);
});
