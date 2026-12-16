import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEssentialImageUrls, getRemainingImageUrls } from '../js/loader.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');

function loadCatalog() {
  const raw = fs.readFileSync(path.join(appRoot, 'data', 'projects.json'), 'utf8');
  return JSON.parse(raw);
}

test('catálogo projects.json possui estrutura válida e URLs seguras', () => {
  const catalog = loadCatalog();
  assert.ok(catalog.hero, 'bloco hero deve existir');
  assert.ok(catalog.author, 'bloco author deve existir');
  assert.ok(Array.isArray(catalog.projects) && catalog.projects.length > 0, 'lista de projetos não pode ser vazia');

  for (const proj of catalog.projects) {
    assert.ok(proj.id && typeof proj.id === 'string', 'projeto deve ter id');
    assert.ok(proj.title && typeof proj.title === 'string', `projeto ${proj.id} deve ter title`);
    assert.ok(proj.backgroundImage, `projeto ${proj.id} deve ter backgroundImage`);
    assert.ok(proj.element3D, `projeto ${proj.id} deve ter element3D`);
    if (proj.projectUrl) {
      assert.match(proj.projectUrl, /^https:\/\//, `projectUrl de ${proj.id} deve usar HTTPS`);
    }
  }

  for (const link of catalog.author.socialLinks || []) {
    assert.match(link.url, /^https:\/\//, `link social ${link.platform} deve usar HTTPS`);
  }
});

test('todos os ativos visuais referenciados existem em app/images/ em formato WebP otimizado', () => {
  const catalog = loadCatalog();
  const assetPaths = new Set([
    catalog.author?.avatar,
    catalog.author?.logo,
    catalog.hero?.avatarImage,
    catalog.hero?.logoImage,
    catalog.spotlight?.logoImage,
    catalog.closing?.logo
  ].filter(Boolean));

  for (const proj of catalog.projects) {
    assetPaths.add(proj.backgroundImage);
    assetPaths.add(proj.element3D);
  }

  let totalBytes = 0;
  for (const relPath of assetPaths) {
    assert.match(relPath, /\.webp$/i, `ativo ${relPath} deve estar em formato .webp`);
    const absPath = path.join(appRoot, relPath);
    assert.ok(fs.existsSync(absPath), `arquivo de imagem ausente: ${relPath}`);
    const size = fs.statSync(absPath).size;
    totalBytes += size;
    assert.ok(size > 0 && size <= 400 * 1024, `ativo ${relPath} excede limite de 400 KB (${Math.round(size / 1024)} KB)`);
  }

  assert.ok(totalBytes <= 3 * 1024 * 1024, `total de imagens deve ficar abaixo de 3 MB (atual: ${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
});

test('carregamento progressivo separa ativos essenciais dos demais projetos sem duplicatas', () => {
  const catalog = loadCatalog();
  const essential = getEssentialImageUrls(catalog);
  const remaining = getRemainingImageUrls(catalog.projects, essential);

  assert.ok(essential.includes(catalog.hero.avatarImage), 'essenciais devem incluir avatar da capa');
  assert.ok(essential.includes(catalog.hero.logoImage), 'essenciais devem incluir logo da capa');
  assert.ok(essential.includes(catalog.projects[0].backgroundImage), 'essenciais devem incluir fundo do primeiro projeto');
  assert.ok(essential.includes(catalog.projects[0].element3D), 'essenciais devem incluir elemento 3D do primeiro projeto');

  if (catalog.projects.length > 1) {
    assert.ok(!essential.includes(catalog.projects[1].backgroundImage), 'segundo projeto deve carregar em segundo plano');
    assert.ok(remaining.includes(catalog.projects[1].backgroundImage), 'segundo projeto deve constar na fila de segundo plano');
  }

  for (const url of remaining) {
    assert.ok(!essential.includes(url), `ativo ${url} não deve ser duplicado entre essencial e segundo plano`);
  }
});

test('index.html mantém CSP ativa, controles de navegação acessível e referências WebP', () => {
  const html = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8');
  assert.match(html, /Content-Security-Policy/i, 'CSP deve estar declarada em index.html');
  assert.match(html, /script-src 'self'/, 'CSP deve manter script-src self');
  assert.match(html, /id="nav-dots"[^>]*class="nav-rail"/, 'trilha lateral desktop deve existir');
  assert.match(html, /id="mobile-nav-pill"/, 'pílula flutuante mobile deve existir');
  assert.match(html, /id="mobile-nav-drawer"/, 'lista rápida mobile deve existir');
  assert.doesNotMatch(html, /images\/(logo-gafanhoto|guanabara-gafanhoto)\.png/, 'index.html não deve apontar para PNGs substituídos');
});
