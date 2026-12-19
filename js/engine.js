/**
 * @file js/engine.js
 * @description Motor gráfico Canvas 2D adaptativo com cache offscreen de vinheta/sombra,
 * DPR e partículas ajustados para dispositivos móveis, pausa automática em aba inativa
 * e suporte a prefers-reduced-motion.
 * Zero external dependencies.
 */

import { buildSceneTimeline } from './timeline.js';

export class CanvasEngine {
  constructor(canvasElement, parallaxController, projectData, imageMap) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { alpha: false });
    this.parallax = parallaxController;
    this.projectData = projectData;
    this.timeline = buildSceneTimeline(projectData);
    this.imageMap = imageMap;

    this.dpr = 1;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isCompactMobile = this.width <= 768;
    this.isLightMode = false;

    this.particles = [];
    this.isRunning = false;
    this.isPausedByVisibility = false;
    this.animationFrameId = null;

    // Sprites offscreen cacheados (evita recriar gradientes radiais a 60 FPS)
    this.vignetteCanvas = document.createElement('canvas');
    this.shadowSprite = this.createShadowSprite();

    this._onResize = this.resize.bind(this);
    this._onVisibilityChange = this.handleVisibilityChange.bind(this);

    this.resize();
    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  /**
   * Pré-renderiza um sprite de sombra suave reutilizável sob os elementos 3D.
   */
  createShadowSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = 256;
    sprite.height = 256;
    const sctx = sprite.getContext('2d');
    const grad = sctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
    return sprite;
  }

  /**
   * Pré-renderiza a vinheta cinematográfica apenas no redimensionamento.
   */
  rebuildVignetteCache() {
    const w = Math.max(1, Math.round(this.width));
    const h = Math.max(1, Math.round(this.height));
    this.vignetteCanvas.width = w;
    this.vignetteCanvas.height = h;
    const vctx = this.vignetteCanvas.getContext('2d');
    vctx.clearRect(0, 0, w, h);

    const radius = Math.max(w, h) * 0.78;
    const vignette = vctx.createRadialGradient(w / 2, h / 2, radius * 0.38, w / 2, h / 2, radius);
    vignette.addColorStop(0, 'rgba(8, 11, 18, 0)');
    vignette.addColorStop(0.68, 'rgba(8, 11, 18, 0.34)');
    vignette.addColorStop(1, 'rgba(8, 11, 18, 0.84)');

    vctx.fillStyle = vignette;
    vctx.fillRect(0, 0, w, h);
  }

  detectLightMode() {
    const reduced = Boolean(this.parallax.prefersReducedMotion);
    const lowCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    return reduced || this.width <= 768 || (this.parallax.hasTouch && Boolean(lowCores));
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isCompactMobile = this.width <= 768;
    this.isLightMode = this.detectLightMode();

    const maxDpr = this.parallax.prefersReducedMotion ? 1 : (this.isLightMode ? 1.25 : 1.5);
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const targetParticles = this.parallax.prefersReducedMotion ? 0 : (this.isLightMode ? 22 : 56);
    if (this.particles.length !== targetParticles) {
      this.initParticles(targetParticles);
    }

    this.rebuildVignetteCache();
  }

  initParticles(count) {
    this.particles = [];
    const colors = ['#00f2fe', '#4facfe', '#9d4edd', '#ffffff', '#ffd166'];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z: 0.25 + Math.random() * 0.75,
        radius: 0.8 + Math.random() * 1.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        baseAlpha: 0.14 + Math.random() * 0.48,
        speedY: 0.14 + Math.random() * 0.3,
        pulseSpeed: 0.001 + Math.random() * 0.0025
      });
    }
  }

  handleVisibilityChange() {
    if (document.hidden) {
      if (this.isRunning && this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
        this.isPausedByVisibility = true;
      }
    } else if (this.isPausedByVisibility && this.isRunning) {
      this.isPausedByVisibility = false;
      this.scheduleNextFrame();
    }
  }

  scheduleNextFrame() {
    this.animationFrameId = requestAnimationFrame((time) => {
      if (!this.isRunning || document.hidden) return;
      this.parallax.update(time);
      this.parallax.computeAllSectionMetrics();
      this.render(time);
      if (typeof this.onFrame === 'function') {
        this.onFrame(time);
      }
      this.scheduleNextFrame();
    });
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isPausedByVisibility = false;
    this.scheduleNextFrame();
  }

  stop() {
    this.isRunning = false;
    this.isPausedByVisibility = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }

  /**
   * Ciclo principal de renderização do Canvas 2D.
   */
  render(time) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Limpeza do quadro com cor base escura
    ctx.fillStyle = '#080b12';
    ctx.fillRect(0, 0, w, h);

    // 2. Fundos cenográficos dos projetos (Camada 0)
    this.renderBackgroundLayers(ctx, w, h);

    // 3. Partículas atmosféricas (desativadas com movimento reduzido)
    if (this.particles.length > 0) {
      this.renderParticles(ctx, w, h, time);
    }

    // 4. Elementos 3D em parallax no desktop e tablet (> 768px)
    // No mobile (<= 768px), o elemento visual entra integrado ao fluxo do cartão para evitar sobreposição
    if (!this.isCompactMobile) {
      this.render3DElements(ctx, w, h, time);
    }

    // 5. Vinheta pré-renderizada
    ctx.drawImage(this.vignetteCanvas, 0, 0, w, h);
  }

  /**
   * Renderiza os fundos cenográficos com deslocamento suave (profundidade de horizonte).
   */
  renderBackgroundLayers(ctx, w, h) {
    const projects = this.projectData.projects;
    const reduced = this.parallax.prefersReducedMotion;
    const parallaxScale = reduced ? 0 : (this.isLightMode ? 0.08 : 0.16);

    // Impede vazamento de backgrounds de projetos enquanto a Capa (índice 0),
    // o Painel Informativo (quando presente) ou o Encerramento estiverem dominando a tela,
    // usando curva suave (smoothstep) para evitar saltos bruscos no início da rolagem
    const smoothMask = (alpha, start, span) => {
      const t = Math.min(Math.max((alpha - start) / span, 0), 1);
      return 1 - (t * t * (3 - 2 * t));
    };
    const heroMetrics = this.parallax.getSectionMetrics(0);
    const closingMetrics = this.parallax.getSectionMetrics(this.timeline.closingSectionIndex);
    const heroMask = smoothMask(heroMetrics.bgAlpha, 0.12, 0.78);
    const closingMask = smoothMask(closingMetrics.bgAlpha, 0.18, 0.72);
    let spotlightMask = 1;
    if (this.timeline.spotlightSectionIndex !== null) {
      const spotlightMetrics = this.parallax.getSectionMetrics(this.timeline.spotlightSectionIndex);
      spotlightMask = smoothMask(spotlightMetrics.bgAlpha, 0.12, 0.78);
    }
    const sceneEnvelope = Math.min(heroMask, closingMask, spotlightMask);

    if (sceneEnvelope <= 0.01) return;

    for (let index = 0; index < projects.length; index++) {
      const proj = projects[index];
      const sectionIndex = this.timeline.projectSectionIndexMap[index];
      const metrics = this.parallax.getSectionMetrics(sectionIndex);
      const alpha = (metrics.bgAlpha !== undefined ? metrics.bgAlpha : metrics.visibility) * sceneEnvelope;

      if (!metrics.inView || alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = Math.min(Math.max(alpha, 0), 1);

      const bgImage = this.imageMap.get(proj.backgroundImage);
      if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
        const bgParallaxOffset = metrics.distanceRatio * (h * parallaxScale);
        this.drawCoverImage(ctx, bgImage, 0, bgParallaxOffset, w, h);
      } else {
        ctx.fillStyle = proj.backgroundColor || '#132338';
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }
  }

  /**
   * Renderiza as partículas atmosféricas com profundidade Z.
   */
  renderParticles(ctx, w, h, time) {
    ctx.save();
    const scrollDelta = Math.max(Math.min(this.parallax.targetScroll - this.parallax.currentScroll, 120), -120);
    const mouseX = this.parallax.currentMouseX;
    const mouseY = this.parallax.currentMouseY;
    const mouseAmp = this.isLightMode ? 10 : 20;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y -= p.speedY * p.z;
      p.y -= scrollDelta * 0.06 * p.z;

      if (p.y < 0) {
        p.y = h;
        p.x = Math.random() * w;
      } else if (p.y > h) {
        p.y = 0;
        p.x = Math.random() * w;
      }

      const pulse = Math.sin(time * p.pulseSpeed) * 0.18;
      const finalAlpha = Math.min(Math.max(p.baseAlpha + pulse, 0.05), 0.85);

      const drawX = p.x + mouseX * mouseAmp * p.z;
      const drawY = p.y + mouseY * mouseAmp * p.z;

      ctx.beginPath();
      ctx.arc(drawX, drawY, p.radius * p.z, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = finalAlpha;
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renderiza os elementos 3D em desktop (> 1100px) e tablet (769px–1100px)
   * com posicionamento proporcional à largura útil da grade (sem faixas vazias excessivas).
   */
  render3DElements(ctx, w, h, time) {
    const projects = this.projectData.projects;
    const isTablet = w <= 1100;
    const reduced = this.parallax.prefersReducedMotion;

    for (let index = 0; index < projects.length; index++) {
      const proj = projects[index];
      const sectionIndex = this.timeline.projectSectionIndexMap[index];
      const metrics = this.parallax.getSectionMetrics(sectionIndex);

      if (!metrics.inView || metrics.visibility <= 0.01) continue;

      const elementImg = this.imageMap.get(proj.element3D);
      if (!elementImg || !elementImg.complete || elementImg.naturalWidth === 0) continue;

      ctx.save();

      const scaleFactor = reduced ? 1 : Math.min(Math.max(0.76 + (metrics.visibility * 0.24), 0.65), 1.04);
      const rotation = reduced
        ? 0
        : (metrics.distanceRatio * (isTablet ? 0.05 : 0.07)) + (this.parallax.currentMouseX * 0.025);

      // Normalização por área visual constante: mantém peso equilibrado entre elementos verticais e horizontais
      const aspect = elementImg.naturalWidth / elementImg.naturalHeight;
      const tabletSidePad = 28; // padding lateral em @media (max-width: 1100px) (1.75rem)
      const tabletGap = 24;
      const tabletCardWidth = Math.min(460, w * 0.54);
      const tabletFreeWidth = Math.max(140, w - (tabletSidePad * 2) - tabletCardWidth - tabletGap);

      const targetSide = isTablet
        ? Math.min(tabletFreeWidth * 0.88, h * 0.44, 340)
        : Math.min(w * 0.34, h * 0.50, 450);
      const rawW = targetSide * Math.sqrt(aspect);
      const rawH = targetSide / Math.sqrt(aspect);
      const maxW = isTablet ? Math.min(tabletFreeWidth - 12, 400) : Math.min(w * 0.40, 540);
      const maxH = isTablet ? Math.min(h * 0.56, 440) : Math.min(h * 0.64, 560);
      const fit = Math.min(1, maxW / rawW, maxH / rawH);
      const drawWidth = rawW * fit * scaleFactor;
      const drawHeight = rawH * fit * scaleFactor;

      // Em tablets (769px–1100px), centraliza o elemento 3D no espaço livre real ao lado do cartão
      // evitando que o cartão cubra a ilustração; no desktop (> 1100px), mantém ancoragem próxima ao centro
      let targetCenterX;
      if (isTablet) {
        targetCenterX = (index % 2 === 0)
          ? (w - tabletSidePad) - (tabletFreeWidth / 2)
          : tabletSidePad + (tabletFreeWidth / 2);
      } else {
        const innerAnchor = 18;
        const centerOffset = innerAnchor + (drawWidth / 2);
        targetCenterX = (index % 2 === 0)
          ? (w * 0.5) + centerOffset
          : (w * 0.5) - centerOffset;
      }
      const targetCenterY = h * 0.5;

      const parallaxSpeedFactor = reduced ? 0 : (isTablet ? 0.36 : 0.52);
      const elementParallaxY = metrics.distanceRatio * (h * parallaxSpeedFactor);
      const levitation = reduced ? 0 : Math.sin(time * 0.002 + index * 1.5) * (isTablet ? 9 : 14);

      const mouseAmpX = reduced ? 0 : (isTablet ? 14 : 22);
      const mouseAmpY = reduced ? 0 : (isTablet ? 10 : 16);
      const finalX = targetCenterX + (this.parallax.currentMouseX * mouseAmpX);
      const finalY = targetCenterY + elementParallaxY + levitation + (this.parallax.currentMouseY * mouseAmpY);

      ctx.translate(finalX, finalY);
      ctx.rotate(rotation);

      // Sombra volumétrica usando sprite pré-renderizado
      const shadowW = drawWidth * 0.85;
      const shadowH = drawWidth * 0.22;
      ctx.globalAlpha = Math.min(metrics.visibility * 0.78, 0.78);
      ctx.drawImage(this.shadowSprite, -shadowW / 2, drawHeight * 0.42 - shadowH / 2, shadowW, shadowH);

      // Elemento 3D principal
      ctx.globalAlpha = Math.min(Math.max(metrics.visibility * 1.2, 0), 1);
      ctx.drawImage(elementImg, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

      ctx.restore();
    }
  }

  /**
   * Desenha imagem com redimensionamento proporcional do tipo 'cover'.
   */
  drawCoverImage(ctx, img, offsetX, offsetY, targetWidth, targetHeight) {
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    const imgAspect = imgWidth / imgHeight;
    const targetAspect = targetWidth / targetHeight;

    let renderWidth, renderHeight, renderX, renderY;

    if (imgAspect > targetAspect) {
      renderHeight = targetHeight;
      renderWidth = targetHeight * imgAspect;
      renderX = (targetWidth - renderWidth) / 2 + offsetX;
      renderY = offsetY;
    } else {
      renderWidth = targetWidth;
      renderHeight = targetWidth / imgAspect;
      renderX = offsetX;
      renderY = (targetHeight - renderHeight) / 2 + offsetY;
    }

    ctx.drawImage(img, renderX, renderY, renderWidth, renderHeight);
  }
}
