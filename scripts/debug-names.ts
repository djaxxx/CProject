
import fs from 'fs';
import path from 'path';

const OPEN_DB_PATH = path.join(process.cwd(), 'open-db');

const CATEGORIES_TO_CHECK = ['GPU', 'CPU'];

function debugNames() {
    for (const category of CATEGORIES_TO_CHECK) {
        const categoryPath = path.join(OPEN_DB_PATH, category);
        if (!fs.existsSync(categoryPath)) continue;

        const files = fs.readdirSync(categoryPath).filter(f => f.endsWith('.json')).slice(0, 20); // Check first 20

        console.log(`--- ${category} ---`);
        for (const file of files) {
            const content = fs.readFileSync(path.join(categoryPath, file), 'utf-8');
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

            console.log(`File: ${file}`);
            console.log(`  Name: ${name}`);
            console.log(`  Model: ${model}`);
            console.log(`  Brand: ${brand}`);
        }
    }
}

debugNames();
