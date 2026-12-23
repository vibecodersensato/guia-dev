import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveSpotlightInsertIndex,
  buildSceneTimeline,
  isValidYouTubeId,
  buildYouTubeEmbedUrl,
  buildYouTubeThumbUrl,
  isSafeHttpUrl
} from '../js/timeline.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');

function loadCatalog() {
  const raw = fs.readFileSync(path.join(appRoot, 'data', 'projects.json'), 'utf8');
  return JSON.parse(raw);
}

test('resolveSpotlightInsertIndex calcula o meio da lista e respeita posições numéricas', () => {
  assert.equal(resolveSpotlightInsertIndex(9, 'middle'), 4);
  assert.equal(resolveSpotlightInsertIndex(8, 'middle'), 4);
  assert.equal(resolveSpotlightInsertIndex(9, 2), 2);
  assert.equal(resolveSpotlightInsertIndex(9, '6'), 6);
  assert.equal(resolveSpotlightInsertIndex(9, 99), 9);
  assert.equal(resolveSpotlightInsertIndex(9, -3), 0);
});

test('buildSceneTimeline insere o painel Urdume no meio dos projetos e mantém índices consistentes', () => {
  const catalog = loadCatalog();
  const timeline = buildSceneTimeline(catalog);
  const projectCount = catalog.projects.length;

  assert.equal(timeline.scenes.length, projectCount + 3, 'total de cenas deve incluir capa, projetos, painel e encerramento');
  assert.equal(timeline.scenes[0].type, 'hero');
  assert.equal(timeline.spotlightSectionIndex, Math.floor(projectCount / 2) + 1);
  assert.equal(timeline.scenes[timeline.spotlightSectionIndex].type, 'spotlight');
  assert.equal(timeline.scenes[timeline.spotlightSectionIndex].code, 'UR');
  assert.equal(timeline.closingSectionIndex, projectCount + 2);
  assert.equal(timeline.scenes[timeline.closingSectionIndex].type, 'closing');

  // Projetos antes do painel mantêm índice idx + 1; projetos depois avançam para idx + 2
  const middle = Math.floor(projectCount / 2);
  for (let i = 0; i < projectCount; i++) {
    const expectedIndex = i < middle ? i + 1 : i + 2;
    assert.equal(timeline.projectSectionIndexMap[i], expectedIndex);
    assert.equal(timeline.scenes[expectedIndex].projectIndex, i);
  }
});

test('buildSceneTimeline funciona normalmente quando spotlight está ausente', () => {
  const catalog = loadCatalog();
  const withoutSpotlight = { ...catalog, spotlight: null };
  const timeline = buildSceneTimeline(withoutSpotlight);

  assert.equal(timeline.spotlightSectionIndex, null);
  assert.equal(timeline.scenes.length, catalog.projects.length + 2);
  assert.equal(timeline.closingSectionIndex, catalog.projects.length + 1);
});

test('validação e montagem de URLs do YouTube usam youtube-nocookie.com e bloqueiam entradas inválidas', () => {
  assert.equal(isValidYouTubeId('51Ywx_rT9Tc'), true);
  assert.equal(isValidYouTubeId(''), false);
  assert.equal(isValidYouTubeId('javascript:alert(1)'), false);
  assert.equal(isValidYouTubeId('abc'), false);

  assert.equal(
    buildYouTubeEmbedUrl('51Ywx_rT9Tc'),
    'https://www.youtube-nocookie.com/embed/51Ywx_rT9Tc?autoplay=1&rel=0'
  );
  assert.equal(buildYouTubeEmbedUrl('invalid-id!'), null);
  assert.equal(buildYouTubeThumbUrl('51Ywx_rT9Tc'), 'https://i.ytimg.com/vi/51Ywx_rT9Tc/hqdefault.jpg');

  assert.equal(isSafeHttpUrl('https://youtu.be/51Ywx_rT9Tc'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
});

test('catálogo spotlight e CSP em index.html estão corretamente configurados', () => {
  const catalog = loadCatalog();
  assert.ok(catalog.spotlight, 'bloco spotlight deve existir em projects.json');
  assert.equal(catalog.spotlight.videoId, '51Ywx_rT9Tc');
  assert.match(catalog.spotlight.watchUrl, /^https:\/\/youtu\.be\/51Ywx_rT9Tc$/);
  assert.ok(catalog.spotlight.logoImage, 'logoImage do Urdume deve estar configurado');

  const html = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8');
  assert.match(html, /frame-src https:\/\/www\.youtube-nocookie\.com/, 'CSP deve autorizar frame-src youtube-nocookie.com');
  assert.match(html, /img-src 'self' data: https:\/\/i\.ytimg\.com/, 'CSP deve autorizar miniaturas i.ytimg.com');
  assert.match(html, /script-src 'self'/, 'CSP deve manter script-src self');
});

test('navLabel opcional personaliza o rótulo da trilha lateral sem alterar o título completo', () => {
  const catalog = loadCatalog();
  const timeline = buildSceneTimeline(catalog);

  const gta = timeline.scenes.find((scene) => scene.id === 'scene-gta-2d');
  assert.ok(gta, 'cena gta-2d deve existir');
  assert.equal(gta.name, 'GTA: Missão Vibe Coding');
  assert.equal(gta.navLabel, 'GTA 2D');

  const wifi = timeline.scenes.find((scene) => scene.id === 'scene-simulador-wifi');
  assert.ok(wifi, 'cena simulador-wifi deve existir');
  assert.equal(wifi.name, 'Simulador de Wi-Fi');
  assert.equal(wifi.navLabel, 'Simulador Wi-Fi');

  const hanoi = timeline.scenes.find((scene) => scene.id === 'scene-torre-hanoi');
  assert.ok(hanoi, 'cena torre-hanoi deve existir');
  assert.equal(hanoi.navLabel, hanoi.name, 'sem navLabel deve cair no título completo');

  const gtaProject = catalog.projects.find((project) => project.id === 'gta-2d');
  const customBlank = {
    ...catalog,
    projects: [{ ...gtaProject, navLabel: '   ' }]
  };
  const customTimeline = buildSceneTimeline(customBlank);
  const customScene = customTimeline.scenes.find((scene) => scene.id === 'scene-gta-2d');
  assert.equal(customScene.navLabel, customScene.name, 'navLabel em branco deve cair no título completo');
});

test('trilha lateral desktop permanece recolhida com rótulo flutuante e folga reservada nas cenas', () => {
  const css = fs.readFileSync(path.join(appRoot, 'css', 'style.css'), 'utf8');
  assert.match(css, /--nav-rail-clearance:/, 'variável de folga da trilha lateral deve estar definida');
  assert.match(css, /\.nav-dot-label\s*\{[^}]*position:\s*absolute/s, 'rótulo da trilha deve flutuar sem alargar a barra');
  assert.match(css, /\.nav-dot-label\s*\{[^}]*text-overflow:\s*ellipsis/s, 'rótulo da trilha deve usar reticências de segurança');
  assert.doesNotMatch(css, /\.nav-dot\.is-active\s+\.nav-dot-label\s*,/, 'cena ativa não deve forçar abertura permanente do rótulo');
  assert.doesNotMatch(css, /\.nav-rail:hover\s+\.nav-dot-label/, 'hover na trilha não deve expandir todos os rótulos ao mesmo tempo');
  assert.match(css, /@media\s*\(min-width:\s*1101px\)\s*\{[^}]*padding-right:\s*max\(var\(--nav-rail-clearance\)/s, 'cenas desktop devem reservar margem direita para a trilha');
});
