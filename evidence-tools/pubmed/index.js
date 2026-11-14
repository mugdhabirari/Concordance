#!/usr/bin/env node
import dotenv from 'dotenv';
import { searchPubmed } from './pubmedClient.js';

dotenv.config({ path: '.env.local' });

function parseArgs(argv) {
  const args = argv.slice(2);
  let limit = 10;
  const queryParts = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--limit' && args[i + 1]) {
      limit = Number(args[i + 1]) || limit;
      i++;
    } else if (a.startsWith('--limit=')) {
      limit = Number(a.split('=')[1]) || limit;
    } else {
      queryParts.push(a);
    }
  }
  return { query: queryParts.join(' '), limit };
}

async function main() {
  const { query, limit } = parseArgs(process.argv);
  if (!query) {
    console.error('Usage: npm run evidence:pubmed -- "search terms" --limit 5');
    process.exitCode = 2;
    return;
  }

  try {
    const results = await searchPubmed(query, limit);
    console.log(JSON.stringify(results, null, 2));
  } catch (err) {
    console.error('Error fetching PubMed:', err.message || err);
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('index.js')) {
  main();
}
