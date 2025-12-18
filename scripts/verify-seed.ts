
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing env vars');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function verify() {
    const productsToCheck = [
        'RTX 4090', 'RTX 3080', 'RX 7900 XTX', 'i9-14900K', 'Ryzen 7 7800X3D'
    ];

    console.log('Verifying premium images...');

    for (const term of productsToCheck) {
        const { data, error } = await supabase
            .from('products')
            .select('name, model, image_url')
            .ilike('name', `%${term}%`)
            .limit(1);

        if (error) {
            console.error(`Error checking ${term}:`, error);
        } else if (data && data.length > 0) {
            console.log(`[${term}] Found: ${data[0].name}`);
            console.log(`   Image: ${data[0].image_url}`);
        } else {
            console.log(`[${term}] NOT FOUND`);
        }
    }
}

verify();
