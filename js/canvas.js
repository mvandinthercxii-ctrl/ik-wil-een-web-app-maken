/**
 * SnoeiGids — Interactieve HTML5 Canvas renderer & editor voor snoeistrepen.
 * Ondersteunt inzoomen (knijpen met 2 vingers, scrollwiel, dubbeltik, +/− knoppen),
 * pannen/verslepen, klikken/tikken, verplaatsen van snoeilijnen, zelf tekenen,
 * doelvorm-weergave, wegsnoeien-tint en PNG-export voor in de tuin.
 */

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class PruningCanvas {
  constructor(canvasEl, callbacks = {}) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.callbacks = callbacks;

    this.image = null;
    this.cuts = [];
    this.targetShape = null;
    this.removeZones = [];
    this.selectedCutId = null;

    this.options = {
      showOverlay: true,
      showTargetShape: true,
      showRemoveShade: false,
      showNumbers: true,
    };

    // 'select' | 'edit' | 'draw'
    this.mode = 'select';

    // Zoom & Pan status (in CSS pixels)
    this.zoom = 1;
    this.minZoom = 1;
    this.maxZoom = 4;
    this.panX = 0;
    this.panY = 0;

    // Interactie-status
    this.dragState = null;
    this.panState = null;
    this.draftLine = null;
    this.hoverCutId = null;
    this.activePointers = new Map();
    this.pinchState = null;
    this.lastTapTime = 0;
    this.lastTapPos = null;

    this._bindEvents();
    this._resizeObserver = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) {
      this._resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 150));
  }

  setImage(img) {
    this.image = img;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.callbacks.onZoomChanged?.(this.zoom);
    this.resize();
    this.render();
    requestAnimationFrame(() => this.resize());
  }

  setPlan(plan) {
    this.cuts = (plan?.cuts || []).map(c => ({ ...c }));
    this.targetShape = plan?.targetShape || null;
    this.removeZones = plan?.removeZones || [];
    this.selectedCutId = this.cuts[0]?.id || null;
    this.render();
  }

  setOptions(partial) {
    Object.assign(this.options, partial);
    this.render();
  }

  setMode(mode) {
    this.mode = mode;
    this.draftLine = null;
    this.dragState = null;
    this.panState = null;
    this._updateCursor();
    this.render();
  }

  _updateCursor() {
    if (this.mode === 'draw') {
      this.canvas.style.cursor = 'crosshair';
    } else if (this.mode === 'edit') {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = this.zoom > 1.02 ? 'grab' : 'pointer';
    }
  }

  // ---- Zoom & Pan API ----

  setZoom(nextZoom, anchorX = null, anchorY = null) {
    const w = this.cssWidth || 600;
    const h = this.cssHeight || 450;
    const clampedZoom = clamp(nextZoom, this.minZoom, this.maxZoom);

    const ax = anchorX != null ? anchorX : w / 2;
    const ay = anchorY != null ? anchorY : h / 2;

    // Beeldpunt onder het anker behouden tijdens zoomen
    const imgX = (ax - this.panX) / this.zoom;
    const imgY = (ay - this.panY) / this.zoom;

    this.zoom = clampedZoom;
    this.panX = ax - imgX * this.zoom;
    this.panY = ay - imgY * this.zoom;
    this._clampPan();
    this._updateCursor();
    this.callbacks.onZoomChanged?.(this.zoom);
    this.render();
  }

  zoomBy(factor) {
    this.setZoom(this.zoom * factor);
  }

  resetZoom() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this._updateCursor();
    this.callbacks.onZoomChanged?.(this.zoom);
    this.render();
  }

  focusOnCut(cut) {
    if (!cut || this.zoom <= 1.02) return;
    const w = this.cssWidth || 600;
    const h = this.cssHeight || 450;
    const midX = ((cut.x1 + cut.x2) / 2) * w;
    const midY = ((cut.y1 + cut.y2) / 2) * h;
    this.panX = w / 2 - midX * this.zoom;
    this.panY = h / 2 - midY * this.zoom;
    this._clampPan();
    this.render();
  }

  _clampPan() {
    const w = this.cssWidth || 600;
    const h = this.cssHeight || 450;
    if (this.zoom <= 1) {
      this.panX = 0;
      this.panY = 0;
      return;
    }
    const minPanX = w - w * this.zoom;
    const minPanY = h - h * this.zoom;
    this.panX = clamp(this.panX, minPanX, 0);
    this.panY = clamp(this.panY, minPanY, 0);
  }

  selectCut(cutId, shouldFocus = false) {
    this.selectedCutId = cutId;
    if (shouldFocus) {
      const found = this.cuts.find(c => c.id === cutId);
      if (found) this.focusOnCut(found);
    }
    this.render();
  }

  deleteSelectedCut() {
    if (!this.selectedCutId) return;
    this.cuts = this.cuts.filter(c => c.id !== this.selectedCutId);
    this._renumberCuts();
    this.selectedCutId = this.cuts[0]?.id || null;
    this.render();
    this.callbacks.onCutsChanged?.(this.cuts, this.selectedCutId);
  }

  _renumberCuts() {
    this.cuts.forEach((c, i) => {
      c.number = i + 1;
    });
  }

  resize() {
    if (!this.image || !this.canvas.parentElement) return;
    const prevW = this.cssWidth || 0;
    const prevH = this.cssHeight || 0;

    // Voorkom dat een oude grotere canvas-breedte de container oprekt bij schermverkleining
    this.canvas.style.width = '0px';
    const rawW = this.canvas.parentElement.clientWidth;
    const viewportLimit = Math.max(220, window.innerWidth - 40);
    const containerW = Math.min(rawW > 0 ? rawW : viewportLimit, viewportLimit);
    const maxH = window.innerWidth < 768
      ? Math.min(430, Math.round(window.innerHeight * 0.56))
      : 580;
    const aspect = this.image.naturalWidth / Math.max(1, this.image.naturalHeight);

    let cssW = containerW;
    let cssH = cssW / aspect;
    if (cssH > maxH) {
      cssH = maxH;
      cssW = Math.min(containerW, cssH * aspect);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = Math.max(180, Math.round(cssW));
    this.cssHeight = Math.max(140, Math.round(cssH));
    this.canvas.style.width = `${this.cssWidth}px`;
    this.canvas.style.height = `${this.cssHeight}px`;
    this.canvas.width = Math.round(this.cssWidth * dpr);
    this.canvas.height = Math.round(this.cssHeight * dpr);
    this.dpr = dpr;

    if (prevW > 0 && prevH > 0) {
      this.panX *= this.cssWidth / prevW;
      this.panY *= this.cssHeight / prevH;
      this._clampPan();
    }
    this.render();
  }

  render(targetCtx = null, customW = null, customH = null) {
    if (!this.image) return;
    const ctx = targetCtx || this.ctx;
    const w = customW || this.cssWidth || 600;
    const h = customH || this.cssHeight || 450;
    const isExport = Boolean(targetCtx);

    ctx.save();
    if (!isExport) {
      const dpr = this.dpr || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // Pas zoom & pan transformatie toe
      ctx.translate(this.panX, this.panY);
      ctx.scale(this.zoom, this.zoom);
    } else {
      ctx.clearRect(0, 0, w, h);
    }

    ctx.drawImage(this.image, 0, 0, w, h);

    const invZoomScale = isExport ? 1 : 1 / Math.pow(this.zoom, 0.62);

    if (this.options.showOverlay) {
      // 1. Optionele rode "wegsnoeien"-waas
      if (this.options.showRemoveShade && this.removeZones?.length) {
        ctx.save();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
        for (const poly of this.removeZones) {
          if (poly.length < 3) continue;
          ctx.beginPath();
          poly.forEach(([nx, ny], idx) => {
            const x = nx * w;
            const y = ny * h;
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Optionele groene doelvorm (ideale kroon/haag/koepel)
      if (this.options.showTargetShape && this.targetShape?.length >= 2) {
        ctx.save();
        ctx.beginPath();
        this.targetShape.forEach(([nx, ny], idx) => {
          const x = nx * w;
          const y = ny * h;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = Math.max(3.6, w * 0.006) * invZoomScale;
        ctx.setLineDash([10 * invZoomScale, 8 * invZoomScale]);
        ctx.stroke();

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = Math.max(2.2, w * 0.0038) * invZoomScale;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Snoeistrepen tekenen
      for (const cut of this.cuts) {
        const isSelected = !isExport && cut.id === this.selectedCutId;
        const isHovered = !isExport && cut.id === this.hoverCutId;
        this._drawCut(ctx, cut, w, h, { isSelected, isHovered, isExport, invZoomScale });
      }
    }

    // 4. Tekenlijn (tijdens zelf tekenen)
    if (this.draftLine && !isExport) {
      this._drawCut(ctx, {
        ...this.draftLine,
        number: this.cuts.length + 1,
        type: 'primary'
      }, w, h, { isSelected: true, isHovered: false, isExport: false, isDraft: true, invZoomScale });
    }

    ctx.restore();
  }

  _drawCut(ctx, cut, w, h, state) {
    const x1 = cut.x1 * w;
    const y1 = cut.y1 * h;
    const x2 = cut.x2 * w;
    const y2 = cut.y2 * h;
    const isCurved = Boolean(cut.isCurved && cut.cx != null && cut.cy != null);
    const cx = isCurved ? cut.cx * w : (x1 + x2) / 2;
    const cy = isCurved ? cut.cy * h : (y1 + y2) / 2;

    const midX = isCurved ? 0.25 * x1 + 0.5 * cx + 0.25 * x2 : (x1 + x2) / 2;
    const midY = isCurved ? 0.25 * y1 + 0.5 * cy + 0.25 * y2 : (y1 + y2) / 2;

    const scale = Math.max(0.75, w / 680) * (state.invZoomScale || 1);
    const primaryColor = cut.type === 'secondary' ? '#f59e0b' : '#ef4444';
    const glowColor = cut.type === 'secondary' ? 'rgba(245, 158, 11, 0.45)' : 'rgba(239, 68, 68, 0.45)';
    const lineW = (state.isSelected ? 4.4 : state.isHovered ? 3.8 : 3.2) * scale;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      if (isCurved) ctx.quadraticCurveTo(cx, cy, x2, y2);
      else ctx.lineTo(x2, y2);
    };

    if (state.isSelected) {
      tracePath();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = lineW + 8 * scale;
      ctx.setLineDash([]);
      ctx.stroke();
    }

    tracePath();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = lineW + 3.2 * scale;
    ctx.setLineDash([12 * scale, 8 * scale]);
    ctx.stroke();

    tracePath();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = lineW;
    ctx.setLineDash([12 * scale, 8 * scale]);
    ctx.stroke();
    ctx.setLineDash([]);

    const dotR = 3.5 * scale;
    for (const [px, py] of [[x1, y1], [x2, y2]]) {
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2 * scale;
      ctx.strokeStyle = primaryColor;
      ctx.stroke();
    }

    if (!state.isExport && this.mode === 'edit' && (state.isSelected || state.isHovered)) {
      const handleR = 8 * scale;
      const pts = isCurved ? [[x1, y1], [cx, cy], [x2, y2]] : [[x1, y1], [x2, y2]];
      pts.forEach(([px, py], idx) => {
        ctx.beginPath();
        ctx.arc(px, py, handleR, 0, Math.PI * 2);
        ctx.fillStyle = isCurved && idx === 1 ? '#fef3c7' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2.5 * scale;
        ctx.strokeStyle = primaryColor;
        ctx.stroke();
      });
    }

    if (this.options.showNumbers && !state.isDraft) {
      const badgeR = (state.isSelected ? 14.5 : 12.5) * scale;
      const bx = x2;
      const by = y2;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 6 * scale;
      ctx.shadowOffsetY = 2 * scale;

      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = state.isSelected ? '#111827' : primaryColor;
      ctx.fill();
      ctx.lineWidth = 2.4 * scale;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(12 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cut.number), bx, by + 0.5);

      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len > 54 * scale || state.isSelected) {
        const scR = 10.5 * scale;
        ctx.beginPath();
        ctx.arc(midX, midY, scR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fill();
        ctx.lineWidth = 1.6 * scale;
        ctx.strokeStyle = primaryColor;
        ctx.stroke();

        ctx.fillStyle = primaryColor;
        ctx.font = `700 ${Math.round(12 * scale)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✂', midX, midY + 0.5);
      }
    }

    ctx.restore();
  }

  /**
   * Exporteer de volledige foto + snoeistrepen + legenda als hoge-resolutie PNG.
   */
  exportAnnotatedPNG(plantName = 'Snoei-advies') {
    if (!this.image) return null;
    const maxW = 1400;
    const aspect = this.image.naturalWidth / Math.max(1, this.image.naturalHeight);
    const imgW = Math.min(maxW, Math.max(800, this.image.naturalWidth));
    const imgH = Math.round(imgW / aspect);
    const footerH = 72;

    const exp = document.createElement('canvas');
    exp.width = imgW;
    exp.height = imgH + footerH;
    const ctx = exp.getContext('2d');

    this.render(ctx, imgW, imgH);

    ctx.fillStyle = '#143325';
    ctx.fillRect(0, imgH, imgW, footerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SnoeiGids · ${plantName}`, 24, imgH + 26);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Rood = Hoofdsnoei  ·  Oranje = Optioneel / Verjonging  ·  Groen = Ideale vorm  (${this.cuts.length} snedes)`,
      24,
      imgH + 52
    );

    return exp.toDataURL('image/png');
  }

  // ---- Pointer interactie (muis, touch, knijp-zoom & pannen) ----

  _getPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left; // scherm-px op canvas
    const sy = e.clientY - rect.top;
    // Converteer door inverse zoom/pan naar beeld-px (0..cssWidth)
    const ix = (sx - this.panX) / this.zoom;
    const iy = (sy - this.panY) / this.zoom;
    return {
      sx,
      sy,
      px: ix,
      py: iy,
      x: clamp(ix / Math.max(1, rect.width), 0.01, 0.99),
      y: clamp(iy / Math.max(1, rect.height), 0.01, 0.99)
    };
  }

  _hitTest(pt) {
    if (!this.options.showOverlay) return null;
    const w = this.cssWidth || 600;
    const h = this.cssHeight || 450;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    // Schaal raakmarge terug met zoom zodat op het scherm altijd ~22-28px raakvlak geldt
    const handleRadius = (isTouch ? 26 : 18) / this.zoom;
    const lineRadius = (isTouch ? 28 : 22) / this.zoom;

    if (this.mode === 'edit') {
      for (let i = this.cuts.length - 1; i >= 0; i--) {
        const c = this.cuts[i];
        const handles = [
          { part: 'p1', x: c.x1 * w, y: c.y1 * h },
          { part: 'p2', x: c.x2 * w, y: c.y2 * h }
        ];
        if (c.isCurved && c.cx != null) {
          handles.push({ part: 'ctrl', x: c.cx * w, y: c.cy * h });
        }
        for (const hdl of handles) {
          if (Math.hypot(pt.px - hdl.x, pt.py - hdl.y) <= handleRadius) {
            return { cut: c, part: hdl.part };
          }
        }
      }
    }

    let best = null;
    let bestDist = lineRadius;
    for (const c of this.cuts) {
      const bd = Math.hypot(pt.px - c.x2 * w, pt.py - c.y2 * h);
      if (bd < handleRadius) return { cut: c, part: 'body' };

      const d = this._distToCut(pt.px, pt.py, c, w, h);
      if (d < bestDist) {
        bestDist = d;
        best = { cut: c, part: 'body' };
      }
    }
    return best;
  }

  _distToCut(px, py, c, w, h) {
    const x1 = c.x1 * w, y1 = c.y1 * h;
    const x2 = c.x2 * w, y2 = c.y2 * h;
    if (c.isCurved && c.cx != null) {
      const cx = c.cx * w, cy = c.cy * h;
      let minD = Infinity;
      for (let t = 0; t <= 1; t += 0.08) {
        const qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
        const qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
        minD = Math.min(minD, Math.hypot(px - qx, py - qy));
      }
      return minD;
    }
    return distToSegment(px, py, x1, y1, x2, y2);
  }

  _startPinchIfTwoPointers() {
    if (this.activePointers.size !== 2) return;
    const pts = [...this.activePointers.values()];
    const dist = Math.max(10, Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy));
    const midX = (pts[0].sx + pts[1].sx) / 2;
    const midY = (pts[0].sy + pts[1].sy) / 2;

    // Stop lopende 1-vinger acties zodra 2e vinger het scherm raakt
    this.draftLine = null;
    this.dragState = null;
    this.panState = null;

    this.pinchState = {
      startDist: dist,
      startZoom: this.zoom,
      startPanX: this.panX,
      startPanY: this.panY,
      startMidX: midX,
      startMidY: midY
    };
  }

  _bindEvents() {
    // Scrollwiel zoom (desktop)
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.image) return;
      e.preventDefault();
      const pt = this._getPoint(e);
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      this.setZoom(this.zoom * factor, pt.sx, pt.sy);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.image) return;
      this.canvas.setPointerCapture(e.pointerId);
      const pt = this._getPoint(e);
      this.activePointers.set(e.pointerId, pt);

      // Twee vingers -> knijp-zoom + pannen
      if (this.activePointers.size === 2) {
        this._startPinchIfTwoPointers();
        return;
      }
      if (this.activePointers.size > 2) return;

      // Tekenmodus (1 vinger/muis)
      if (this.mode === 'draw' && this.options.showOverlay) {
        this.draftLine = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
        this.render();
        return;
      }

      const hit = this._hitTest(pt);

      // Verplaatsmodus: sleep lijn als er een streep is geraakt, anders pan als ingezoomd
      if (this.mode === 'edit') {
        if (hit) {
          this.selectedCutId = hit.cut.id;
          this.callbacks.onSelectCut?.(hit.cut);
          this.dragState = {
            cut: hit.cut,
            part: hit.part,
            startX: pt.x,
            startY: pt.y,
            orig: { ...hit.cut }
          };
          this.canvas.style.cursor = 'grabbing';
          this.render();
          return;
        }
      }

      // In 'select' modus (of buiten een lijn in 'edit' bij zoom > 1): voorbereiden op pannen of tikken
      if (this.zoom > 1.02) {
        this.panState = {
          startSX: pt.sx,
          startSY: pt.sy,
          origPanX: this.panX,
          origPanY: this.panY,
          moved: false,
          hitCut: hit?.cut || null
        };
        this.canvas.style.cursor = 'grabbing';
      } else if (hit) {
        this.selectedCutId = hit.cut.id;
        this.callbacks.onSelectCut?.(hit.cut);
        this.render();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.image) return;
      const pt = this._getPoint(e);

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, pt);
      }

      // 2-vinger knijp-zoom & pannen
      if (this.pinchState && this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        const dist = Math.max(10, Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy));
        const midX = (pts[0].sx + pts[1].sx) / 2;
        const midY = (pts[0].sy + pts[1].sy) / 2;

        const nextZoom = clamp(
          this.pinchState.startZoom * (dist / this.pinchState.startDist),
          this.minZoom,
          this.maxZoom
        );

        const imgAnchorX = (this.pinchState.startMidX - this.pinchState.startPanX) / this.pinchState.startZoom;
        const imgAnchorY = (this.pinchState.startMidY - this.pinchState.startPanY) / this.pinchState.startZoom;

        this.zoom = nextZoom;
        this.panX = midX - imgAnchorX * this.zoom;
        this.panY = midY - imgAnchorY * this.zoom;
        this._clampPan();
        this.callbacks.onZoomChanged?.(this.zoom);
        this.render();
        return;
      }

      // Zelf tekenen
      if (this.mode === 'draw' && this.draftLine) {
        this.draftLine.x2 = pt.x;
        this.draftLine.y2 = pt.y;
        this.render();
        return;
      }

      // Bestaande snoeistreep verslepen
      if (this.dragState) {
        const { cut, part, startX, startY, orig } = this.dragState;
        const dx = pt.x - startX;
        const dy = pt.y - startY;

        if (part === 'p1') {
          cut.x1 = clamp(pt.x, 0.02, 0.98);
          cut.y1 = clamp(pt.y, 0.02, 0.98);
        } else if (part === 'p2') {
          cut.x2 = clamp(pt.x, 0.02, 0.98);
          cut.y2 = clamp(pt.y, 0.02, 0.98);
        } else if (part === 'ctrl') {
          cut.cx = clamp(pt.x, 0.02, 0.98);
          cut.cy = clamp(pt.y, 0.02, 0.98);
        } else {
          cut.x1 = clamp(orig.x1 + dx, 0.02, 0.98);
          cut.y1 = clamp(orig.y1 + dy, 0.02, 0.98);
          cut.x2 = clamp(orig.x2 + dx, 0.02, 0.98);
          cut.y2 = clamp(orig.y2 + dy, 0.02, 0.98);
          if (cut.isCurved && orig.cx != null) {
            cut.cx = clamp(orig.cx + dx, 0.02, 0.98);
            cut.cy = clamp(orig.cy + dy, 0.02, 0.98);
          }
        }
        this.render();
        return;
      }

      // Pannen over ingezoomde foto
      if (this.panState) {
        const dx = pt.sx - this.panState.startSX;
        const dy = pt.sy - this.panState.startSY;
        if (Math.hypot(dx, dy) > 6) {
          this.panState.moved = true;
        }
        if (this.panState.moved) {
          this.panX = this.panState.origPanX + dx;
          this.panY = this.panState.origPanY + dy;
          this._clampPan();
          this.render();
        }
        return;
      }

      // Hover feedback (desktop)
      const hit = this._hitTest(pt);
      const nextHover = hit ? hit.cut.id : null;
      if (nextHover !== this.hoverCutId) {
        this.hoverCutId = nextHover;
        this.render();
      }
    });

    const finishPointer = (e) => {
      const pt = this._getPoint(e);
      this.activePointers.delete(e.pointerId);

      if (this.pinchState) {
        if (this.activePointers.size < 2) {
          this.pinchState = null;
        }
        this._updateCursor();
        return;
      }

      if (this.mode === 'draw' && this.draftLine) {
        const len = Math.hypot(this.draftLine.x2 - this.draftLine.x1, this.draftLine.y2 - this.draftLine.y1);
        if (len > 0.03) {
          const newCut = {
            id: `cut_custom_${Date.now()}`,
            number: this.cuts.length + 1,
            type: 'primary',
            x1: this.draftLine.x1,
            y1: this.draftLine.y1,
            x2: this.draftLine.x2,
            y2: this.draftLine.y2,
            title: `Eigen snoeistreep #${this.cuts.length + 1}`,
            reason: 'Zelf toegevoegde snoeilijn op de foto voor een specifieke tak die je wilt wegnemen of inkorten.',
            howTo: 'Snoei schuin (45°) op ca. 0,5–1 cm boven een gezond, naar buiten wijzend oog of net buiten de verdikte takkraag.',
            effect: 'De plant vertakt netjes onder de snede naar buiten toe, met minder kans op schimmel door waterafvoer.',
            tip: 'Gebruik de knop "Verplaatsen" om het begin- of eindpunt van je streep precies bij te stellen.'
          };
          this.cuts.push(newCut);
          this.selectedCutId = newCut.id;
          this.callbacks.onCutsChanged?.(this.cuts, newCut.id);
        }
        this.draftLine = null;
        this.render();
      }

      if (this.dragState) {
        this.dragState = null;
        this._updateCursor();
        this.callbacks.onCutsChanged?.(this.cuts, this.selectedCutId);
      }

      if (this.panState) {
        const wasTap = !this.panState.moved;
        const hitCut = this.panState.hitCut;
        this.panState = null;
        this._updateCursor();
        if (wasTap && hitCut) {
          this.selectedCutId = hitCut.id;
          this.callbacks.onSelectCut?.(hitCut);
          this.render();
        }
      }

      // Dubbeltik om snel in/uit te zoomen op een tak (alleen in 'select' modus)
      if (this.mode === 'select' && e.type === 'pointerup') {
        const now = Date.now();
        if (
          this.lastTapPos &&
          now - this.lastTapTime < 300 &&
          Math.hypot(pt.sx - this.lastTapPos.sx, pt.sy - this.lastTapPos.sy) < 28
        ) {
          if (this.zoom > 1.25) {
            this.resetZoom();
          } else {
            this.setZoom(2.2, pt.sx, pt.sy);
          }
          this.lastTapTime = 0;
          this.lastTapPos = null;
        } else {
          this.lastTapTime = now;
          this.lastTapPos = { sx: pt.sx, sy: pt.sy };
        }
      }
    };

    this.canvas.addEventListener('pointerup', finishPointer);
    this.canvas.addEventListener('pointercancel', finishPointer);
  }
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
