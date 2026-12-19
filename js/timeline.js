/**
 * @file js/timeline.js
 * @description Funções puras para montar a sequência de cenas do portfólio
 * (incluindo painel informativo no meio da lista) e validar URLs/IDs de vídeo.
 * Zero external dependencies.
 */

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Valida se o identificador de vídeo do YouTube possui formato seguro de 11 caracteres.
 * @param {string} videoId
 * @returns {boolean}
 */
export function isValidYouTubeId(videoId) {
  return typeof videoId === 'string' && YOUTUBE_ID_REGEX.test(videoId.trim());
}

/**
 * Monta a URL de incorporação do YouTube em modo de privacidade aprimorada.
 * @param {string} videoId
 * @returns {string | null}
 */
export function buildYouTubeEmbedUrl(videoId) {
  if (!isValidYouTubeId(videoId)) return null;
  const cleanId = videoId.trim();
  return `https://www.youtube-nocookie.com/embed/${cleanId}?autoplay=1&rel=0`;
}

/**
 * Monta a URL da miniatura de prévia do vídeo no YouTube.
 * @param {string} videoId
 * @returns {string | null}
 */
export function buildYouTubeThumbUrl(videoId) {
  if (!isValidYouTubeId(videoId)) return null;
  const cleanId = videoId.trim();
  return `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`;
}

/**
 * Valida se uma URL externa utiliza protocolo HTTP ou HTTPS seguro.
 * @param {string} url
 * @returns {boolean}
 */
export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Calcula após quantos projetos o painel informativo deve ser inserido.
 * Com "middle" (padrão), divide a lista ao meio (Math.floor(total / 2)).
 * @param {number} projectCount
 * @param {string | number | undefined} position
 * @returns {number}
 */
export function resolveSpotlightInsertIndex(projectCount, position = 'middle') {
  const safeCount = Math.max(0, Number.isFinite(projectCount) ? Math.floor(projectCount) : 0);
  if (typeof position === 'number' && Number.isFinite(position)) {
    return Math.min(Math.max(Math.floor(position), 0), safeCount);
  }
  if (typeof position === 'string' && /^\d+$/.test(position.trim())) {
    const parsed = Number.parseInt(position.trim(), 10);
    return Math.min(Math.max(parsed, 0), safeCount);
  }
  return Math.floor(safeCount / 2);
}

/**
 * Monta a sequência completa e ordenada de cenas do portfólio.
 * @param {object} projectData
 * @returns {{
 *   scenes: Array<{
 *     sectionIndex: number,
 *     type: 'hero' | 'project' | 'spotlight' | 'closing',
 *     id: string,
 *     name: string,
 *     navLabel: string,
 *     code: string,
 *     pillIndex: string,
 *     projectIndex?: number,
 *     data?: object
 *   }>,
 *   projectSectionIndexMap: number[],
 *   spotlightSectionIndex: number | null,
 *   closingSectionIndex: number
 * }}
 */
export function buildSceneTimeline(projectData) {
  const projects = Array.isArray(projectData?.projects) ? projectData.projects : [];
  const spotlight = projectData?.spotlight && typeof projectData.spotlight === 'object'
    ? projectData.spotlight
    : null;

  const heroLabel = projectData?.hero?.navLabel || 'Início';
  const closingLabel = projectData?.closing?.navLabel || 'Contatos';
  const totalProjects = projects.length;
  const pad2 = (n) => String(n).padStart(2, '0');

  const insertAfterCount = spotlight
    ? resolveSpotlightInsertIndex(totalProjects, spotlight.position)
    : -1;

  const scenes = [];
  const projectSectionIndexMap = new Array(totalProjects);
  let spotlightSectionIndex = null;

  // 0: Capa (Hero)
  scenes.push({
    sectionIndex: 0,
    type: 'hero',
    id: 'scene-hero',
    name: heroLabel,
    navLabel: heroLabel,
    code: 'IN',
    pillIndex: 'Início',
    data: projectData?.hero || {}
  });

  const pushSpotlight = () => {
    spotlightSectionIndex = scenes.length;
    const code = spotlight.navCode || 'UR';
    const spotlightLabel = spotlight.navLabel || spotlight.title || 'Urdume';
    scenes.push({
      sectionIndex: spotlightSectionIndex,
      type: 'spotlight',
      id: `scene-${spotlight.id || 'urdume'}`,
      name: spotlightLabel,
      navLabel: spotlightLabel,
      code,
      pillIndex: spotlight.pillIndex || code,
      data: spotlight
    });
  };

  if (spotlight && insertAfterCount === 0) {
    pushSpotlight();
  }

  projects.forEach((proj, idx) => {
    const sectionIndex = scenes.length;
    projectSectionIndexMap[idx] = sectionIndex;
    const shortLabel = (typeof proj.navLabel === 'string' && proj.navLabel.trim())
      ? proj.navLabel.trim()
      : proj.title;
    scenes.push({
      sectionIndex,
      type: 'project',
      id: `scene-${proj.id}`,
      name: proj.title,
      navLabel: shortLabel,
      code: pad2(idx + 1),
      pillIndex: `${pad2(idx + 1)}/${pad2(totalProjects)}`,
      projectIndex: idx,
      data: proj
    });

    if (spotlight && insertAfterCount === idx + 1) {
      pushSpotlight();
    }
  });

  const closingSectionIndex = scenes.length;
  scenes.push({
    sectionIndex: closingSectionIndex,
    type: 'closing',
    id: 'scene-closing',
    name: closingLabel,
    navLabel: closingLabel,
    code: 'CT',
    pillIndex: 'Fim',
    data: projectData?.closing || {}
  });

  return {
    scenes,
    projectSectionIndexMap,
    spotlightSectionIndex,
    closingSectionIndex
  };
}
