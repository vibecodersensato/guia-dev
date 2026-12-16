/**
 * @file js/main.js
 * @description Ponto de entrada (Bootstrap) do Portfólio Parallax Imersivo.
 * Orquestra o carregamento progressivo de dados e ativos, inicialização gráfica e interface.
 * Zero external dependencies.
 */

import {
  loadProjectData,
  getEssentialImageUrls,
  preloadImageList,
  preloadRemainingImagesInBackground,
  ensureProjectImagesLoaded
} from './loader.js';
import { ParallaxController } from './parallax.js';
import { CanvasEngine } from './engine.js';
import { UIManager } from './ui.js';

class App {
  constructor() {
    this.preloader = document.getElementById('preloader');
    this.progressBarFill = document.querySelector('.preloader-bar-fill');
    this.preloaderText = document.querySelector('.preloader-text');
    this.canvas = document.getElementById('parallax-canvas');

    this.parallax = null;
    this.engine = null;
    this.ui = null;
  }

  async init() {
    try {
      this.updatePreloader(15, 'Carregando catálogo...');

      // 1. Carregar catálogo de dados declarativo
      const projectData = await loadProjectData('data/projects.json');
      this.updatePreloader(30, 'Preparando capa e primeiro projeto...');

      // 2. Carregamento progressivo: pré-carrega apenas os ativos essenciais para abertura imediata
      const imageMap = new Map();
      const essentialUrls = getEssentialImageUrls(projectData);
      await preloadImageList(essentialUrls, imageMap, (pct, loaded, total) => {
        const visualPct = 30 + Math.round((pct / 100) * 60);
        this.updatePreloader(visualPct, `Carregando ativos iniciais (${loaded}/${total})...`);
      });

      this.updatePreloader(95, 'Inicializando motor 2D...');

      // 3. Inicializar o controlador de física e paralaxe LERP
      this.parallax = new ParallaxController({
        lerpFactor: 0.085,
        mouseLerpFactor: 0.055
      });

      // 4. Inicializar gerenciador de interface e renderizar seções
      this.ui = new UIManager(this.parallax, projectData, {
        onRequestProjectAssets: (projectIndex) => {
          const project = projectData.projects[projectIndex];
          ensureProjectImagesLoaded(project, imageMap);
        }
      });
      this.ui.initDOM();

      // 5. Inicializar motor gráfico Canvas 2D
      this.engine = new CanvasEngine(this.canvas, this.parallax, projectData, imageMap);
      this.engine.onFrame = (time) => {
        this.ui.update(time);
      };

      // 6. Concluir preloader, iniciar loop e carregar o restante dos projetos em segundo plano
      this.updatePreloader(100, 'Tudo pronto!');

      setTimeout(() => {
        this.hidePreloader();
        this.engine.start();
        preloadRemainingImagesInBackground(projectData.projects, imageMap, essentialUrls);
        console.log('[App] Portfólio Parallax inicializado com carregamento progressivo.');
      }, 220);

    } catch (error) {
      console.error('[App] Erro crítico na inicialização:', error);
      this.showFatalError(error);
    }
  }

  updatePreloader(percentage, text) {
    if (this.progressBarFill) {
      this.progressBarFill.style.width = `${percentage}%`;
    }
    if (this.preloaderText) {
      this.preloaderText.textContent = text;
    }
  }

  hidePreloader() {
    if (this.preloader) {
      this.preloader.classList.add('is-hidden');
    }
  }

  showFatalError(error) {
    if (this.preloader) {
      this.preloader.innerHTML = `
        <div style="text-align: center; color: #ff6b6b; font-family: monospace; padding: 2rem;">
          <h2 style="margin-bottom: 1rem;">Falha ao carregar experiência</h2>
          <p style="color: #9aa5b5; margin-bottom: 1.5rem;">${error.message || 'Verifique sua conexão ou servidor local.'}</p>
          <button onclick="window.location.reload()" style="padding: 0.75rem 1.5rem; background: #00f2fe; color: #080b12; border-radius: 8px; font-weight: bold; cursor: pointer;">
            Tentar Novamente
          </button>
        </div>
      `;
    }
  }
}

// Inicializa a aplicação assim que o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
  });
} else {
  const app = new App();
  app.init();
}
