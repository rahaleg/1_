#!/usr/bin/env node
/* بيحوّل data/products.json لـ data/products.js
   (النسخة اللي المتجر بيقراها لما الصفحة تتفتح من غير سيرفر) */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function buildProductsJs(root = ROOT) {
  const json = JSON.parse(readFileSync(join(root, 'data/products.json'), 'utf8'));
  const body =
    '/* نسخة من data/products.json عشان المتجر يشتغل لما تفتح الملفات من غير سيرفر */\n' +
    'window.RAHAL_PRODUCTS = ' + JSON.stringify(json, null, 2) + ';\n';
  writeFileSync(join(root, 'data/products.js'), body, 'utf8');
  return json.products.length;
}

if (process.argv[1] && process.argv[1].endsWith('build-products-js.mjs')) {
  const n = buildProductsJs();
  console.log('data/products.js rebuilt — ' + n + ' products');
}
