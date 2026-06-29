import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2] || 'dist/index.js';
const source = readFileSync(file, 'utf8');
writeFileSync(file, source.replace(/[ \t]+$/gm, ''));

