import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Charge les variables d'environnement
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("❌ Variables d'environnement manquantes (NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY)");
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Définition des catégories de base pour le MVP
const categories = [
    { id: 'gpu', name: 'Cartes Graphiques', description: 'GPU Nvidia, AMD et Intel' },
    { id: 'cpu', name: 'Processeurs', description: 'CPU Intel Core et AMD Ryzen' },
    { id: 'motherboard', name: 'Cartes Mères', description: 'Cartes mères pour PC' },
    { id: 'ram', name: 'Mémoire RAM', description: 'Barrettes de RAM DDR4, DDR5' },
    { id: 'storage', name: 'Stockage', description: 'SSD NVMe, SATA, et disques durs' },
    { id: 'psu', name: 'Alimentations', description: 'Blocs d\'alimentation PC' },
    { id: 'case', name: 'Boîtiers', description: 'Boîtiers PC ATX, ITX, etc.' },
    { id: 'monitor', name: 'Écrans', description: 'Moniteurs PC Gaming et bureautique' },
    { id: 'cooling', name: 'Refroidissement', description: 'AIO, Ventirads et ventilateurs' }
];

// Images Cohérentes par Catégorie
const IMAGES = {
    gpu: [
        'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1587202372586-4b95f2d77d70?auto=format&fit=crop&q=80&w=1000'
    ],
    cpu: [
        'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&q=80&w=1000'
    ],
    motherboard: [
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&q=80&w=1000'
    ],
    ram: [
        'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=1000'
    ],
    storage: [
        'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&q=80&w=1000'
    ],
    psu: [
        'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=1000'
    ],
    case: [
        'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=1000'
    ],
    monitor: [
        'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1585792180666-f7347c490ee2?auto=format&fit=crop&q=80&w=1000'
    ],
    cooling: [
        'https://images.unsplash.com/photo-1555617981-d143c16260df?auto=format&fit=crop&q=80&w=1000',
        'https://images.unsplash.com/photo-1611078712128-4ce68832a87a?auto=format&fit=crop&q=80&w=1000'
    ]
};

const getRandomImage = (cat: keyof typeof IMAGES) => {
    const arr = IMAGES[cat];
    return arr[Math.floor(Math.random() * arr.length)];
};

const REAL_IMAGES = {
    // GPU - Valid Wikipedia URLs
    '4090': 'https://upload.wikimedia.org/wikipedia/commons/e/ea/NVIDIA_RTX_4090_Founders_Edition_-_Verpackung_%28ZMASLO%29_%28cropped%29.png',
    '4080': 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/NVIDIA_GeForce_RTX_4080_Founders_Edition_-_Verpackung_%28ZMASLO%29.jpg/640px-NVIDIA_GeForce_RTX_4080_Founders_Edition_-_Verpackung_%28ZMASLO%29.jpg',
    '4070': 'https://www.inno3d.com/products/LP_4070Ti_X3_OC_blank_bg_X3.png',
    '4060': 'https://www.inno3d.com/products/LP_4070Ti_X3_OC_blank_bg_X3.png',
    '3090': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Nvidia_GeForce_RTX_3080_Founders_Edition.jpg/640px-Nvidia_GeForce_RTX_3080_Founders_Edition.jpg',
    '3080': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Nvidia_GeForce_RTX_3080_Founders_Edition.jpg/640px-Nvidia_GeForce_RTX_3080_Founders_Edition.jpg',
    '3070': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg/640px-Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg',
    '3060': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg/640px-Nvidia_GeForce_RTX_3070_Founders_Edition_02.jpg',
    '7900': 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg',
    '7800': 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg',
    '7700': 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg',
    '7600': 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_7900_XTX_-_Verpackung_%28ZMASLO%29.jpg',
    '6950': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg',
    '6900': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg',
    '6800': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg/640px-AMD_Radeon_RX_6900_XT_-_Verpackung_%28ZMASLO%29.jpg',
    
    // CPU - Valid URLs
    'i9': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Intel_Core_i9-14900K_%28INVADERPC%29.png',
    'i7': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Intel_Core_i7_13700K.jpg/640px-Intel_Core_i7_13700K.jpg',
    'i5': 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Intel_Core_i5_Logo_2020.svg/1200px-Intel_Core_i5_Logo_2020.svg.png',
    'Ryzen 9': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-9-7950x3d.png',
    'Ryzen 7': 'https://www.amd.com/content/dam/amd/en/products/processors/desktops/ryzen/ryzen-7000-series/2505503-ryzen-7-7800x3d.png',
    'Ryzen 5': 'https://content.it4profit.com/pimg/s/resize/900x900x900x900/201030150012830411.jpg',

    // MB
    'Z790': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'B760': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'X670E': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'B650': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'Z690': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',
    'B550': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070',

    // RAM
    'Vengeance': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',
    'Trident': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',
    'Fury': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',
    'Ballistix': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',
    'Delta': 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=2070',

    // Storage
    'Samsung': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',
    'Western Digital': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',
    'Crucial': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',
    'Seagate': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',
    'Kingston': 'https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&q=80&w=2070',

    // PSU
    'Corsair RM': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',
    'Seasonic': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',
    'EVGA': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',
    'be quiet!': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',
    'ASUS ROG': 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=2070',

    // Case
    'NZXT': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Corsair 4000': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Corsair 5000': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Lian Li': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Fractal': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Phanteks': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',

    // Monitor
    'ROG Swift': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',
    'UltraGear': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',
    'Odyssey': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',
    'Alienware': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',
    'AORUS': 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=2070',

    // Cooling
    'Noctua': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'iCUE': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Kraken': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'MasterLiquid': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070',
    'Dark Rock': 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=2070'
};

const getSpecificImage = (name: string, category: keyof typeof IMAGES) => {
    for (const [key, url] of Object.entries(REAL_IMAGES)) {
        if (name.includes(key)) return url;
    }
    return getRandomImage(category);
};

// Fonctions de génération
const generateProducts = () => {
    const products: any[] = [];

    // --- GPU (24 produits) ---
    const gpuNvidia = ['RTX 4090', 'RTX 4080 Super', 'RTX 4080', 'RTX 4070 Ti Super', 'RTX 4070 Ti', 'RTX 4070 Super', 'RTX 4070', 'RTX 4060 Ti', 'RTX 4060', 'RTX 3090 Ti', 'RTX 3090', 'RTX 3080 Ti', 'RTX 3080', 'RTX 3070 Ti', 'RTX 3070', 'RTX 3060 Ti'];
    const gpuAmd = ['RX 7900 XTX', 'RX 7900 XT', 'RX 7800 XT', 'RX 7700 XT', 'RX 7600 XT', 'RX 6950 XT', 'RX 6900 XT', 'RX 6800 XT'];
    const gpuVendors = ['ASUS ROG Strix', 'MSI Gaming X Trio', 'Gigabyte AORUS', 'Founders Edition'];
    
    gpuNvidia.forEach((model, i) => {
        products.push({
            name: `${model}`,
            brand: 'NVIDIA',
            model: gpuVendors[i % gpuVendors.length],
            category_id: 'gpu',
            market_price_min: 300 + (Math.random() * 800),
            market_price_max: 1200 + (Math.random() * 800),
            image_url: getSpecificImage(model, 'gpu'),
            specs: { memory: i % 2 === 0 ? '24GB GDDR6X' : '16GB GDDR6X', tdp: '350W' }
        });
    });
    gpuAmd.forEach((model, i) => {
        products.push({
            name: `${model}`,
            brand: 'AMD',
            model: gpuVendors[i % gpuVendors.length],
            category_id: 'gpu',
            market_price_min: 250 + (Math.random() * 600),
            market_price_max: 900 + (Math.random() * 600),
            image_url: getSpecificImage(model, 'gpu'),
            specs: { memory: '16GB GDDR6', tdp: '300W' }
        });
    });

    // --- CPU (22 produits) ---
    const cpuIntel = ['Core i9-14900K', 'Core i7-14700K', 'Core i5-14600K', 'Core i9-13900K', 'Core i7-13700K', 'Core i5-13600K', 'Core i5-13400F', 'Core i9-12900K', 'Core i7-12700K', 'Core i5-12600K', 'Core i5-12400F'];
    const cpuAmd = ['Ryzen 9 7950X3D', 'Ryzen 9 7900X3D', 'Ryzen 7 7800X3D', 'Ryzen 9 7950X', 'Ryzen 9 7900X', 'Ryzen 7 7700X', 'Ryzen 5 7600X', 'Ryzen 9 5950X', 'Ryzen 9 5900X', 'Ryzen 7 5800X3D', 'Ryzen 5 5600X'];

    cpuIntel.forEach((model) => {
        products.push({
            name: model,
            brand: 'Intel',
            model: 'LGA 1700',
            category_id: 'cpu',
            market_price_min: 150 + (Math.random() * 200),
            market_price_max: 400 + (Math.random() * 300),
            image_url: getSpecificImage(model, 'cpu'),
            specs: { cores: '16 to 24', socket: 'LGA 1700' }
        });
    });
    cpuAmd.forEach((model) => {
        products.push({
            name: model,
            brand: 'AMD',
            model: model.includes('7') ? 'AM5' : 'AM4',
            category_id: 'cpu',
            market_price_min: 130 + (Math.random() * 200),
            market_price_max: 350 + (Math.random() * 400),
            image_url: getSpecificImage(model, 'cpu'),
            specs: { cores: '6 to 16', socket: model.includes('7') ? 'AM5' : 'AM4' }
        });
    });

    // --- Motherboards (20 produits) ---
    const mbBrands = ['ASUS', 'MSI', 'Gigabyte', 'ASRock'];
    const mbChipsets = ['Z790', 'B760', 'X670E', 'B650', 'Z690', 'B550'];
    const mbTiers = ['ROG Strix', 'TUF Gaming', 'MEG', 'MAG Tomahawk', 'AORUS Master', 'Taichi'];

    for (let i = 0; i < 20; i++) {
        const brand = mbBrands[i % mbBrands.length];
        const chipset = mbChipsets[i % mbChipsets.length];
        const tier = mbTiers[i % mbTiers.length];
        products.push({
            name: `${brand} ${tier} ${chipset}`,
            brand: brand,
            model: 'ATX',
            category_id: 'motherboard',
            market_price_min: 100 + (Math.random() * 100),
            market_price_max: 250 + (Math.random() * 300),
            image_url: getSpecificImage(`${brand} ${chipset}`, 'motherboard'),
            specs: { form_factor: 'ATX', chipset: chipset }
        });
    }

    // --- RAM (20 produits) ---
    const ramBrands = ['Corsair', 'G.SKILL', 'Kingston', 'Crucial', 'TeamGroup'];
    const ramLines = ['Vengeance', 'Trident Z5', 'Fury Beast', 'Ballistix', 'T-Force Delta'];
    const ramSpecs = ['2x16GB DDR5-6000', '2x32GB DDR5-6400', '2x16GB DDR4-3600', '2x8GB DDR4-3200'];

    for (let i = 0; i < 20; i++) {
        const brand = ramBrands[i % ramBrands.length];
        const line = ramLines[i % ramLines.length];
        const spec = ramSpecs[i % ramSpecs.length];
        products.push({
            name: `${brand} ${line} ${spec.split(' ')[0]}`,
            brand: brand,
            model: spec.split(' ')[1],
            category_id: 'ram',
            market_price_min: 50 + (Math.random() * 50),
            market_price_max: 120 + (Math.random() * 100),
            image_url: getSpecificImage(`${brand} ${line}`, 'ram'),
            specs: { capacity: spec.split(' ')[0], speed: spec.split(' ')[1] }
        });
    }

    // --- Storage (20 produits) ---
    const storageBrands = ['Samsung', 'Western Digital', 'Crucial', 'Seagate', 'Kingston'];
    const storageModels = ['990 PRO', '980 PRO', 'SN850X', 'SN770', 'P5 Plus', 'FireCuda 530', 'KC3000'];
    const storageSizes = ['1TB', '2TB', '4TB', '500GB'];

    for (let i = 0; i < 20; i++) {
        const brand = storageBrands[i % storageBrands.length];
        const model = storageModels[i % storageModels.length];
        const size = storageSizes[i % storageSizes.length];
        products.push({
            name: `${brand} ${model} ${size}`,
            brand: brand,
            model: 'M.2 NVMe PCIe 4.0',
            category_id: 'storage',
            market_price_min: 40 + (Math.random() * 50),
            market_price_max: 120 + (Math.random() * 150),
            image_url: getSpecificImage(`${brand} ${model}`, 'storage'),
            specs: { capacity: size, type: 'NVMe M.2' }
        });
    }

    // --- PSU (20 produits) ---
    const psuBrands = ['Corsair', 'Seasonic', 'EVGA', 'be quiet!', 'ASUS'];
    const psuLines = ['RMx', 'Focus GX', 'SuperNOVA', 'Dark Power', 'ROG Thor'];
    const psuWatts = ['650W', '750W', '850W', '1000W', '1200W'];

    for (let i = 0; i < 20; i++) {
        const brand = psuBrands[i % psuBrands.length];
        const line = psuLines[i % psuLines.length];
        const watt = psuWatts[i % psuWatts.length];
        products.push({
            name: `${brand} ${line} ${watt}`,
            brand: brand,
            model: '80+ Gold Fully Modular',
            category_id: 'psu',
            market_price_min: 60 + (Math.random() * 40),
            market_price_max: 130 + (Math.random() * 100),
            image_url: getSpecificImage(`${brand} ${line}`, 'psu'),
            specs: { wattage: watt, efficiency: '80+ Gold' }
        });
    }

    // --- Case (20 produits) ---
    const caseBrands = ['NZXT', 'Corsair', 'Lian Li', 'Fractal Design', 'Phanteks'];
    const caseModels = ['H5 Flow', 'H7 Elite', '4000D Airflow', '5000X RGB', 'O11 Dynamic EVO', 'Meshify 2', 'Eclipse G360A'];

    for (let i = 0; i < 20; i++) {
        const brand = caseBrands[i % caseBrands.length];
        const model = caseModels[i % caseModels.length];
        products.push({
            name: `${brand} ${model}`,
            brand: brand,
            model: 'Mid-Tower ATX',
            category_id: 'case',
            market_price_min: 50 + (Math.random() * 40),
            market_price_max: 120 + (Math.random() * 100),
            image_url: getSpecificImage(`${brand} ${model}`, 'case'),
            specs: { form_factor: 'Mid-Tower', material: 'Tempered Glass' }
        });
    }

    // --- Monitor (20 produits) ---
    const monitorBrands = ['ASUS', 'LG', 'Samsung', 'Dell', 'Gigabyte'];
    const monitorModels = ['ROG Swift', 'UltraGear', 'Odyssey G7', 'Alienware', 'AORUS'];
    const monitorSpecs = ['27" 1440p 165Hz', '24" 1080p 240Hz', '32" 4K 144Hz', '34" Ultrawide'];

    for (let i = 0; i < 20; i++) {
        const brand = monitorBrands[i % monitorBrands.length];
        const model = monitorModels[i % monitorModels.length];
        const spec = monitorSpecs[i % monitorSpecs.length];
        products.push({
            name: `${brand} ${model} ${spec.split(' ')[0]}`,
            brand: brand,
            model: spec,
            category_id: 'monitor',
            market_price_min: 150 + (Math.random() * 100),
            market_price_max: 400 + (Math.random() * 400),
            image_url: getSpecificImage(`${brand} ${model}`, 'monitor'),
            specs: { resolution: spec.split(' ')[1], refresh_rate: spec.split(' ')[2] }
        });
    }

    // --- Cooling (20 produits) ---
    const coolBrands = ['Noctua', 'Corsair', 'NZXT', 'Cooler Master', 'be quiet!'];
    const coolModels = ['NH-D15', 'iCUE H150i', 'Kraken Elite 360', 'MasterLiquid', 'Dark Rock Pro 4'];
    const coolTypes = ['Air Cooler', 'AIO 240mm', 'AIO 360mm'];

    for (let i = 0; i < 20; i++) {
        const brand = coolBrands[i % coolBrands.length];
        const model = coolModels[i % coolModels.length];
        const type = coolTypes[i % coolTypes.length];
        products.push({
            name: `${brand} ${model}`,
            brand: brand,
            model: type,
            category_id: 'cooling',
            market_price_min: 40 + (Math.random() * 30),
            market_price_max: 100 + (Math.random() * 150),
            image_url: getSpecificImage(`${brand} ${model}`, 'cooling'),
            specs: { type: type, rgb: i % 2 === 0 ? 'Yes' : 'No' }
        });
    }

    return products;
};

const mvpProducts = generateProducts();

async function seedMvp() {
    console.log("🚀 Lancement de l'initialisation de la DB réaliste...");

    // 1. Initialiser les catégories (upsert pour éviter les erreurs de duplicate)
    console.log("📂 1. Mise à jour des catégories...");
    const { error: catError } = await supabase.from('categories').upsert(categories, { onConflict: 'id' });
    if (catError) {
        console.error("❌ Erreur catégories:", catError);
        process.exit(1);
    }
    console.log("✅ Catégories initialisées.");

    // 2. Nettoyer les anciens produits
    // IMPORTANT: Cela supprimera en cascade les listings et user_items associés !
    console.log("🧹 2. Nettoyage de la table 'products' (et des relations via cascade)...");
    const { error: deleteError } = await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (deleteError) {
        console.error("❌ Erreur lors du nettoyage:", deleteError);
        process.exit(1);
    }
    console.log("✅ Anciens produits nettoyés.");

    // 3. Insérer les produits réalistes
    console.log(`📦 3. Insertion de ${mvpProducts.length} produits générés de façon réaliste...`);
    
    // Batch insert par sécurité (Supabase limite la taille des requêtes)
    const batchSize = 50;
    for (let i = 0; i < mvpProducts.length; i += batchSize) {
        const batch = mvpProducts.slice(i, i + batchSize).map(p => ({
            ...p,
            specs: { ...p.specs, note: "Généré automatiquement" }
        }));
        
        const { error: insertError } = await supabase.from('products').insert(batch);
        if (insertError) {
            console.error(`❌ Erreur lors de l'insertion du batch ${i}:`, insertError);
            process.exit(1);
        }
    }
    
    console.log(`🎉 MVP Database Seeded Successfully with ${mvpProducts.length} realistic products!`);
}

seedMvp().catch(console.error);
