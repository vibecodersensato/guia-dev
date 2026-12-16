/**
 * @file js/loader.js
 * @description Leitor assíncrono do catálogo de dados JSON e preloader progressivo/resiliente de imagens.
 * Zero external dependencies — HTML5 / ES6 Modules nativo.
 */

const inFlightLoads = new Map();

/**
 * Carrega e valida os dados do catálogo centralizado de projetos.
 * @param {string} url - Caminho relativo do JSON de dados.
 * @returns {Promise<{author: Object, projects: Array}>}
 */
export async function loadProjectData(url = 'data/projects.json') {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Falha na requisição de dados: HTTP ${response.status}`);
    }
    const data = await response.json();

    if (!data || !Array.isArray(data.projects)) {
      throw new Error('Formato inválido de projects.json: a propriedade projects deve ser uma lista.');
    }

    return data;
  } catch (error) {
    console.error('[Loader] Erro ao carregar catálogo de dados:', error);
    throw error;
  }
}

/**
 * Pré-carrega uma imagem individualmente, retornando uma Promise com o objeto HTMLImageElement.
 * Evita downloads duplicados simultâneos da mesma URL e resolve com null em caso de erro.
 * @param {string} src - Caminho da imagem.
 * @param {Map<string, HTMLImageElement>} [imageMap] - Mapa compartilhado de cache.
 * @returns {Promise<HTMLImageElement|null>}
 */
export function preloadSingleImage(src, imageMap = null) {
  if (!src) {
    return Promise.resolve(null);
  }
  if (imageMap && imageMap.has(src)) {
    return Promise.resolve(imageMap.get(src));
  }
  if (inFlightLoads.has(src)) {
    return inFlightLoads.get(src);
  }

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (imageMap) imageMap.set(src, img);
      inFlightLoads.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      console.warn(`[Loader] Imagem não encontrada ou indisponível: ${src}. Usando fallback procedural.`);
      inFlightLoads.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  inFlightLoads.set(src, promise);
  return promise;
}

/**
 * Seleciona apenas as imagens essenciais para a abertura imediata:
 * ativos da capa (avatar e logo) e do primeiro projeto do catálogo.
 * @param {Object} projectData - Dados carregados de projects.json.
 * @returns {string[]}
 */
export function getEssentialImageUrls(projectData) {
  const urls = [];
  const pushUnique = (u) => {
    if (u && !urls.includes(u)) urls.push(u);
  };

  pushUnique(projectData.hero?.avatarImage || projectData.author?.avatar || 'images/guanabara-gafanhoto.webp');
  pushUnique(projectData.hero?.logoImage || projectData.author?.logo || 'images/logo-gafanhoto.webp');
  pushUnique(projectData.closing?.logo || projectData.author?.logo || 'images/logo-gafanhoto.webp');

  const firstProject = Array.isArray(projectData.projects) ? projectData.projects[0] : null;
  if (firstProject) {
    pushUnique(firstProject.backgroundImage);
    pushUnique(firstProject.element3D);
  }

  return urls;
}

/**
 * Retorna as imagens dos projetos que ainda não estão na lista inicial.
 * @param {Array} projects - Lista de projetos do catálogo.
 * @param {string[]} [alreadyQueued] - URLs já enfileiradas ou carregadas.
 * @returns {string[]}
 */
export function getRemainingImageUrls(projects, alreadyQueued = []) {
  const urls = [];
  const skip = new Set(alreadyQueued);

  if (!Array.isArray(projects)) return urls;
  projects.forEach((proj) => {
    if (proj.backgroundImage && !skip.has(proj.backgroundImage) && !urls.includes(proj.backgroundImage)) {
      urls.push(proj.backgroundImage);
    }
    if (proj.element3D && !skip.has(proj.element3D) && !urls.includes(proj.element3D)) {
      urls.push(proj.element3D);
    }
  });

  return urls;
}

/**
 * Pré-carrega uma lista específica de URLs no imageMap com relatório de progresso.
 * @param {string[]} urls - Lista de caminhos de imagem.
 * @param {Map<string, HTMLImageElement>} [imageMap] - Mapa de destino.
 * @param {Function} [onProgress] - Callback (percentual, carregadas, total).
 * @returns {Promise<Map<string, HTMLImageElement>>}
 */
export async function preloadImageList(urls, imageMap = new Map(), onProgress = null) {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  const total = uniqueUrls.length;
  let loadedCount = 0;

  if (total === 0) {
    if (onProgress) onProgress(100, 0, 0);
    return imageMap;
  }

  await Promise.all(
    uniqueUrls.map(async (src) => {
      await preloadSingleImage(src, imageMap);
      loadedCount += 1;
      if (onProgress) {
        const percentage = Math.round((loadedCount / total) * 100);
        onProgress(percentage, loadedCount, total);
      }
    })
  );

  return imageMap;
}

/**
 * Prioriza o carregamento imediato das imagens de um projeto específico (ex.: ao saltar via navegação rápida).
 * @param {Object} project - Objeto do projeto.
 * @param {Map<string, HTMLImageElement>} imageMap - Mapa compartilhado.
 */
export function ensureProjectImagesLoaded(project, imageMap) {
  if (!project || !imageMap) return;
  if (project.backgroundImage && !imageMap.has(project.backgroundImage)) {
    preloadSingleImage(project.backgroundImage, imageMap);
  }
  if (project.element3D && !imageMap.has(project.element3D)) {
    preloadSingleImage(project.element3D, imageMap);
  }
}

/**
 * Carrega gradualmente as imagens restantes em segundo plano, em pequenos lotes,
 * para não competir com a fluidez inicial em dispositivos móveis limitados.
 * @param {Array} projects - Lista de projetos do catálogo.
 * @param {Map<string, HTMLImageElement>} imageMap - Mapa compartilhado.
 * @param {string[]} [alreadyLoaded] - URLs já carregadas na etapa essencial.
 */
export function preloadRemainingImagesInBackground(projects, imageMap, alreadyLoaded = []) {
  const queue = getRemainingImageUrls(projects, alreadyLoaded);
  if (queue.length === 0) return;

  const batchSize = 2;
  let cursor = 0;

  const scheduleNext = (fn) => {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn, { timeout: 600 });
    } else {
      setTimeout(fn, 60);
    }
  };

  const processBatch = async () => {
    if (cursor >= queue.length) return;
    const batch = queue.slice(cursor, cursor + batchSize);
    cursor += batchSize;
    await Promise.all(batch.map((src) => preloadSingleImage(src, imageMap)));
    if (cursor < queue.length) {
      scheduleNext(processBatch);
    }
  };

  scheduleNext(processBatch);
}

/**
 * Pré-carrega todos os ativos de imagem dos projetos concorrentemente com relatório de progresso.
 * Mantida para compatibilidade com páginas de diagnóstico.
 * @param {Array} projects - Lista de projetos do catálogo.
 * @param {Function} [onProgress] - Callback chamado a cada imagem carregada com (percentual, carregadas, total).
 * @param {Array<string>} [additionalImages] - Lista de URLs de imagens extras a pré-carregar.
 * @returns {Promise<Map<string, HTMLImageElement>>}
 */
export async function preloadAllProjectImages(projects, onProgress = null, additionalImages = []) {
  const imageMap = new Map();
  const urlsToLoad = [];

  if (Array.isArray(additionalImages)) {
    additionalImages.forEach((imgUrl) => {
      if (imgUrl && !urlsToLoad.includes(imgUrl)) {
        urlsToLoad.push(imgUrl);
      }
    });
  }

  if (Array.isArray(projects)) {
    projects.forEach((proj) => {
      if (proj.element3D && !urlsToLoad.includes(proj.element3D)) {
        urlsToLoad.push(proj.element3D);
      }
      if (proj.backgroundImage && !urlsToLoad.includes(proj.backgroundImage)) {
        urlsToLoad.push(proj.backgroundImage);
      }
    });
  }

  return preloadImageList(urlsToLoad, imageMap, onProgress);
}
