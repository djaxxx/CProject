
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing env vars');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkImages() {
    const { data: products, error } = await supabase.from('products').select('id, name, image_url');

    if (error) {
        console.error(error);
        return;
    }

    console.log(`Checking ${products.length} products...`);
    let broken = 0;
    let amazon = 0;

    for (const p of products) {
        if (!p.image_url) {
            console.log(`[NULL] ${p.name}`);
            continue;
        }

        if (p.image_url.includes('amazon')) amazon++;

        try {
            const res = await fetch(p.image_url, { method: 'HEAD' });
            if (!res.ok) {
                console.log(`[${res.status}] ${p.name} - ${p.image_url}`);
                broken++;
            }
        } catch (e) {
            console.log(`[ERR] ${p.name} - ${(e as Error).message}`);
            broken++;
        }
    }

    console.log(`\nSummary:`);
    console.log(`Total: ${products.length}`);
    console.log(`Amazon Links: ${amazon}`);
    console.log(`Broken/Unreachable: ${broken}`);
}

checkImages();
