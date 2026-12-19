/**
 * @file js/parallax.js
 * @description Motor matemático de física LERP, cálculos de projeção em lote (zero layout thrashing)
 * e gerenciamento de coordenadas de rolagem com suporte a prefers-reduced-motion.
 * Zero external dependencies.
 */

export class ParallaxController {
  constructor(options = {}) {
    this.lerpFactor = options.lerpFactor || 0.085;
    this.mouseLerpFactor = options.mouseLerpFactor || 0.055;

    // Estado do scroll
    this.targetScroll = window.scrollY || 0;
    this.currentScroll = this.targetScroll;
    this.maxScroll = 1;
    this.globalProgress = 0;

    // Estado do mouse / touch (normalizado de -1 a 1)
    this.targetMouseX = 0;
    this.targetMouseY = 0;
    this.currentMouseX = 0;
    this.currentMouseY = 0;

    // Estado de toque e preferência de movimento reduzido
    this.isTouchActive = false;
    this.hasTouch = typeof window !== 'undefined' && (
      'ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
    );
    this.lastInteractionTime = performance.now();

    this._motionQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    this.prefersReducedMotion = Boolean(this._motionQuery && this._motionQuery.matches);

    // Cache de seções e métricas calculadas uma vez por frame
    this.sectionElements = [];
    this.sectionMetrics = [];
    this.totalSections = 0;

    this._onScroll = this._onScroll.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
    this._onResize = this._onResize.bind(this);
    this._onMotionChange = this._onMotionChange.bind(this);

    this.initListeners();
    this.updateDimensions();
  }

  initListeners() {
    window.addEventListener('scroll', this._onScroll, { passive: true });
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });
    window.addEventListener('touchstart', this._onTouchStart, { passive: true });
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
    window.addEventListener('touchend', this._onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', this._onTouchEnd, { passive: true });
    window.addEventListener('resize', this._onResize, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._onResize, { passive: true });
    }
    if (this._motionQuery && typeof this._motionQuery.addEventListener === 'function') {
      this._motionQuery.addEventListener('change', this._onMotionChange);
    }
  }

  destroy() {
    window.removeEventListener('scroll', this._onScroll);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('touchstart', this._onTouchStart);
    window.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('touchend', this._onTouchEnd);
    window.removeEventListener('touchcancel', this._onTouchEnd);
    window.removeEventListener('resize', this._onResize);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this._onResize);
    }
    if (this._motionQuery && typeof this._motionQuery.removeEventListener === 'function') {
      this._motionQuery.removeEventListener('change', this._onMotionChange);
    }
  }

  _onMotionChange(event) {
    this.prefersReducedMotion = Boolean(event.matches);
    if (this.prefersReducedMotion) {
      this.currentMouseX = 0;
      this.currentMouseY = 0;
      this.targetMouseX = 0;
      this.targetMouseY = 0;
    }
  }

  _onScroll() {
    this.targetScroll = window.scrollY || window.pageYOffset || 0;
  }

  _onMouseMove(event) {
    if (this.prefersReducedMotion) return;
    const halfWidth = window.innerWidth / 2 || 1;
    const halfHeight = window.innerHeight / 2 || 1;
    this.targetMouseX = (event.clientX - halfWidth) / halfWidth;
    this.targetMouseY = (event.clientY - halfHeight) / halfHeight;
  }

  _onTouchStart(event) {
    this.isTouchActive = true;
    this.lastInteractionTime = performance.now();
    if (!this.prefersReducedMotion && event.touches && event.touches[0]) {
      this._updateTouchCoords(event.touches[0]);
    }
  }

  _onTouchMove(event) {
    this.lastInteractionTime = performance.now();
    if (!this.prefersReducedMotion && event.touches && event.touches[0]) {
      this._updateTouchCoords(event.touches[0]);
    }
  }

  _onTouchEnd() {
    this.isTouchActive = false;
    this.lastInteractionTime = performance.now();
  }

  _updateTouchCoords(touch) {
    const halfWidth = window.innerWidth / 2 || 1;
    const halfHeight = window.innerHeight / 2 || 1;
    this.targetMouseX = (touch.clientX - halfWidth) / halfWidth;
    this.targetMouseY = (touch.clientY - halfHeight) / halfHeight;
  }

  _onResize() {
    this.updateDimensions();
  }

  registerSections(elements) {
    this.sectionElements = Array.from(elements);
    this.totalSections = this.sectionElements.length;
    this.sectionMetrics = new Array(this.totalSections);
    this.updateDimensions();
    this.computeAllSectionMetrics();
  }

  updateDimensions() {
    const docHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.offsetHeight
    );
    const windowHeight = window.innerHeight;
    this.maxScroll = Math.max(docHeight - windowHeight, 1);
  }

  /**
   * Atualiza a interpolação suave (LERP) a cada frame do requestAnimationFrame.
   * @param {number} [time] - Timestamp de alta precisão
   */
  update(time = performance.now()) {
    if (this.prefersReducedMotion) {
      this.currentScroll = this.targetScroll;
      this.globalProgress = Math.min(Math.max(this.currentScroll / this.maxScroll, 0), 1);
      this.currentMouseX = 0;
      this.currentMouseY = 0;
      return;
    }

    const scrollDelta = this.targetScroll - this.currentScroll;
    this.currentScroll += scrollDelta * this.lerpFactor;

    if (Math.abs(scrollDelta) < 0.05) {
      this.currentScroll = this.targetScroll;
    }

    this.globalProgress = Math.min(Math.max(this.currentScroll / this.maxScroll, 0), 1);

    // Respiração 2.5D sutil para dispositivos móveis quando inativos (desligada em telas muito compactas)
    if (!this.isTouchActive && this.hasTouch && window.innerWidth > 768) {
      this.targetMouseX = Math.sin(time * 0.001) * 0.22;
      this.targetMouseY = Math.cos(time * 0.0013) * 0.16;
    }

    this.currentMouseX += (this.targetMouseX - this.currentMouseX) * this.mouseLerpFactor;
    this.currentMouseY += (this.targetMouseY - this.currentMouseY) * this.mouseLerpFactor;
  }

  /**
   * Calcula as métricas espaciais de todas as seções em um único passo de leitura de layout
   * por frame, eliminando layout thrashing entre CanvasEngine e UIManager.
   */
  computeAllSectionMetrics() {
    const windowHeight = window.innerHeight || 1;
    const viewportCenter = windowHeight / 2;

    for (let i = 0; i < this.totalSections; i++) {
      const element = this.sectionElements[i];
      if (!element) {
        this.sectionMetrics[i] = { distanceRatio: 0, visibility: 0, bgAlpha: 0, inView: false, top: 0, height: 0 };
        continue;
      }

      const rect = element.getBoundingClientRect();
      const sectionCenter = rect.top + rect.height / 2;
      const distanceRatio = (sectionCenter - viewportCenter) / windowHeight;

      // Curva de visibilidade dos cartões e elementos 3D
      const visibility = Math.min(Math.max(0, 1 - Math.abs(distanceRatio) * 1.15), 1);

      // Curva mais justa para backgrounds, proporcional à altura real da seção
      // Evita vazamento do próximo fundo antes de a seção realmente entrar em foco
      const effectiveSpan = Math.max(rect.height * 0.85, windowHeight * 0.65);
      const rawBg = Math.min(Math.max(0, 1 - Math.abs(sectionCenter - viewportCenter) / effectiveSpan), 1);
      // Smoothstep para transição suave e sincronizada com a cena ativa
      const bgAlpha = rawBg * rawBg * (3 - 2 * rawBg);

      const inView = rect.bottom > -80 && rect.top < windowHeight + 80;

      this.sectionMetrics[i] = {
        distanceRatio,
        visibility,
        bgAlpha,
        inView,
        top: rect.top,
        height: rect.height
      };
    }
  }

  /**
   * Retorna a métrica espacial cacheada da seção no frame atual.
   * @param {number} index - Índice da seção.
   * @returns {{ distanceRatio: number, visibility: number, inView: boolean, top: number, height: number }}
   */
  getSectionMetrics(index) {
    if (this.sectionMetrics[index]) {
      return this.sectionMetrics[index];
    }
    if (!this.sectionElements[index]) {
      return { distanceRatio: 0, visibility: 0, inView: false, top: 0, height: 0 };
    }
    this.computeAllSectionMetrics();
    return this.sectionMetrics[index] || { distanceRatio: 0, visibility: 0, inView: false, top: 0, height: 0 };
  }

  /**
   * Rola suavemente (ou imediatamente com movimento reduzido) até a seção desejada.
   * @param {number} index - Índice da seção.
   */
  scrollToSection(index) {
    if (!this.sectionElements[index]) return;
    const behavior = this.prefersReducedMotion ? 'auto' : 'smooth';
    if (index === 0) {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    this.sectionElements[index].scrollIntoView({ behavior, block: 'start' });
  }
}
