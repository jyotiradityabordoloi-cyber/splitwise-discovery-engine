// Runs before every build: refuses to ship fake (mock) research data.
import fs from 'node:fs';
const meta = JSON.parse(fs.readFileSync(new URL('../public/data/meta.json', import.meta.url), 'utf8'));
if (meta.fake) {
  console.error('public/data holds FAKE test data. Run "python engine/09_export_dashboard.py" to export the real data first.');
  process.exit(1);
}
console.log(`data ok: ${meta.status}, ${meta.tagging.tagged} tagged posts, exported ${meta.generated_at}`);
