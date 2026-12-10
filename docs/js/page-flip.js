/* =========================================================================
   EBP Real-Time Paper Curl Engine (Zero-jQuery 120fps Compositor-Optimized)
   Reverse-engineered Turn.js/Heyzine fold-bisector math (Y(), q(), w()):
     - Exact 4-transform pipeline: frontClipper + inverse frontPage +
       foldWrapper + reflected foldPage (180 - 2*deg exact seam reflection)
     - Heyzine w() 2-pass two-circle spine-hinge constraint
     - Seam-locked static GPU sheen/shadow overlays inside rotated clippers
       (ZERO per-frame gradient or box-shadow repaints!)
     - Zero book frame at rest: pure serene web page until hovered/dragged/clicked
     - 410ms cubic-out parabolic arc (2.5x faster than Heyzine, zero dead tail)
   Preserves EBPPageFlip.create({ root, neighbor, preview, onNavigate })
   ========================================================================= */
window.EBPPageFlip = (() => {
  // Two-pass Heyzine w() spine-hinge constraint (keeps corner on physical paper radius)
  function clampToSpine(px, py, corner, W, H) {
    const isRight = corner[1] === 'r';
    const cornerY = corner[0] === 't' ? 0 : H;
    const spineX = isRight ? 0 : W;
    const hinges = [
      { x: spineX, y: cornerY, r: W },
      { x: spineX, y: H - cornerY, r: Math.hypot(W, H) },
    ];
    let x = px, y = py;
    for (let pass = 0; pass < 2; pass++) {
      for (const h of hinges) {
        const dx = x - h.x, dy = y - h.y;
        const d = Math.hypot(dx, dy);
        if (d > h.r && d > 0.001) {
          x = h.x + (dx * h.r) / d;
          y = h.y + (dy * h.r) / d;
        }
      }
    }
    x = isRight ? Math.min(W - 1, x) : Math.max(1, x);
    return { x, y };
  }

  // Exact Turn.js / Heyzine Y() geometry calculation
  function computeFold(pxRaw, pyRaw, corner, W, H, X) {
    const isTop = corner[0] === 't';
    const isLeft = corner[1] === 'l';
    const ox = isLeft ? 0 : W;
    const oy = isTop ? 0 : H;

    let px = isLeft ? Math.max(1, pxRaw) : Math.min(W - 1, pxRaw);
    let py = pyRaw;

    function solve(depth) {
      const tx = ox ? (ox - px) : px;
      const ty = oy ? (oy - py) : py;
      const nx = isLeft ? (W - tx / 2) : (px + tx / 2);
      const ny = ty / 2;

      const c = Math.PI / 2 - Math.atan2(ty, Math.max(0.0001, tx));
      const F = (c / Math.PI) * 180;

      const pAngle = c - Math.atan2(ny, nx);
      const u = Math.max(0, Math.sin(pAngle) * Math.hypot(nx, ny));
      let Wx = u * Math.sin(c);
      let Wy = u * Math.cos(c);
      let Hx = 0, Hy = 0;

      if (c > Math.PI / 2) {
        Wx = Wx + Math.abs((Wy * ty) / Math.max(0.0001, tx));
        Wy = 0;
        if (depth < 2 && Math.round(Wx * Math.tan(Math.PI - c)) < H) {
          const rad = H * H + 2 * nx * tx;
          if (rad > 0) {
            py = Math.sqrt(rad);
            if (isTop) py = H - py;
            return solve(depth + 1);
          }
        }
        const hAng = Math.PI - c;
        const sinH = Math.max(0.001, Math.sin(hAng));
        const fLen = X - H / sinH;
        Hx = Math.round(fLen * Math.cos(hAng));
        Hy = Math.round(fLen * Math.sin(hAng));
        if (isLeft) Hx = -Hx;
        if (isTop) Hy = -Hy;
      }

      const tanC = Math.abs(Math.tan(c)) < 0.0001 ? 0.0001 : Math.tan(c);
      const P = Math.round(Wy / tanC + Wx);
      const m = Math.max(0, W - P);
      const g = m * Math.cos(2 * c);
      const v = m * Math.sin(2 * c);
      const Rx = Math.round(isLeft ? (m - g) : (P + g));
      const Ry = Math.round(isTop ? v : (H - v));

      return { c, F, m, Wx: Math.round(Wx), Wy: Math.round(Wy), Hx, Hy, Rx, Ry, px, py };
    }
    return solve(0);
  }

  // Standalone one-shot physical paper-curl page turn (used by Proyector stanza turns)
  function animatePageTurn({
    host,
    frontNode,
    underNode,
    direction = 1,
    topOffset = 0,
    bottomOffset = 0,
    isDark = false,
    durationMs = 520,
    onComplete = null,
  }) {
    if (!host) { onComplete?.(); return { cancel() {} }; }
    const W = Math.max(320, host.clientWidth || window.innerWidth);
    const H = Math.max(220, (host.clientHeight || window.innerHeight) - topOffset - bottomOffset);
    const X = Math.round(Math.hypot(W, H)) + 4;
    const corner = direction > 0 ? 'br' : 'bl';
    const isTop = false;
    const isLeft = direction < 0;
    const seamCls = 'is-bottom';

    const overlay = document.createElement('div');
    overlay.className = `ebp-curl-overlay ebp-curl-proj ${isDark ? 'is-dark' : 'is-light'}`;
    overlay.style.setProperty('--curl-top', `${topOffset}px`);
    overlay.style.setProperty('--curl-bottom', `${bottomOffset}px`);
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;

    const under = document.createElement('div');
    under.className = 'ebp-curl-under';
    if (underNode) under.appendChild(underNode);

    const castWrap = document.createElement('div');
    castWrap.className = 'ebp-curl-cast-wrap';
    castWrap.style.width = `${X}px`;
    castWrap.style.height = `${X}px`;
    const castBand = document.createElement('div');
    castBand.className = `ebp-curl-cast-band ${seamCls}`;
    castWrap.appendChild(castBand);

    const clip = document.createElement('div');
    clip.className = 'ebp-curl-clip';
    clip.style.width = `${X}px`;
    clip.style.height = `${X}px`;

    const front = document.createElement('div');
    front.className = 'ebp-curl-front';
    front.style.width = `${W}px`;
    front.style.height = `${H}px`;
    if (frontNode) front.appendChild(frontNode);
    clip.append(front);

    const fwrap = document.createElement('div');
    fwrap.className = `ebp-curl-fwrap ${isLeft ? 'is-left' : 'is-right'}`;
    fwrap.style.width = `${X}px`;
    fwrap.style.height = `${X}px`;

    const fpage = document.createElement('div');
    fpage.className = 'ebp-curl-fpage';
    fpage.style.width = `${W}px`;
    fpage.style.height = `${H}px`;

    const fback = document.createElement('div');
    fback.className = 'ebp-curl-fpage-back';
    if (frontNode) fback.appendChild(frontNode.cloneNode(true));

    const flapShade = document.createElement('div');
    flapShade.className = 'ebp-curl-flap-shade';
    flapShade.style.width = `${X}px`;
    flapShade.style.height = `${X}px`;
    const flapBand = document.createElement('div');
    flapBand.className = `ebp-curl-flap-band ${seamCls}`;
    flapShade.appendChild(flapBand);

    fpage.append(fback, flapShade);
    fwrap.append(fpage);

    overlay.append(under, castWrap, clip, fwrap);
    host.appendChild(overlay);

    const pos = isLeft
      ? { left: 'auto', top: 'auto', right: '0', bottom: '0' }
      : { left: '0', top: 'auto', right: 'auto', bottom: '0' };
    Object.assign(front.style, pos);
    Object.assign(fpage.style, pos);
    Object.assign(flapShade.style, pos);

    const oxPct = isLeft ? 100 : 0;
    const oyPct = 100;
    const originStr = `${oxPct}% ${oyPct}%`;
    castWrap.style.transformOrigin = originStr;
    clip.style.transformOrigin = originStr;
    front.style.transformOrigin = originStr;
    fwrap.style.transformOrigin = originStr;
    fpage.style.transformOrigin = originStr;
    flapShade.style.transformOrigin = originStr;

    function paint(pxIn, pyIn) {
      const clamped = clampToSpine(pxIn, pyIn, corner, W, H);
      const g = computeFold(clamped.x, clamped.y, corner, W, H, X);
      const nx = isLeft ? g.Wx : -g.Wx;
      const ny = -g.Wy;
      const deg = (isLeft === isTop) ? g.F : -g.F;
      const uOff = ((W - X) * oxPct) / 100;
      const hOff = ((H - X) * oyPct) / 100;
      const nudge = (Math.abs(deg) !== 90) ? (isLeft ? -1 : 1) : 0;

      const clipTx = `translate3d(${(-nx + uOff - nudge).toFixed(1)}px, ${(-ny + hOff).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;
      castWrap.style.transform = clipTx;
      clip.style.transform = clipTx;
      front.style.transform = `rotate(${deg.toFixed(3)}deg) translate3d(${(nx + nudge).toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;

      fwrap.style.transform = `translate3d(${(-nx + g.Hx + uOff).toFixed(1)}px, ${(-ny + g.Hy + hOff).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;
      const fTx = nx + g.Rx - g.Hx - (W * oxPct) / 100;
      const fTy = ny + g.Ry - g.Hy - (H * oyPct) / 100;
      const reflectDeg = Math.abs(deg) < 0.001 ? 180 : (180 - 2 * deg);
      fpage.style.transform = `rotate(${deg.toFixed(3)}deg) translate3d(${fTx.toFixed(1)}px, ${fTy.toFixed(1)}px, 0) rotate(${reflectDeg.toFixed(3)}deg)`;
      flapShade.style.transform = `rotate(${(-reflectDeg).toFixed(3)}deg) translate3d(${(-fTx).toFixed(1)}px, ${(-fTy).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;

      const cornerX = isLeft ? 0 : W;
      const liftPx = Math.hypot(g.px - cornerX, g.py - H);
      const liftOp = Math.min(1, Math.max(0, liftPx / 48));
      const shadePx = Math.round(Math.max(48, Math.min(140, liftPx * 0.65)));
      castBand.style.opacity = liftOp.toFixed(3);
      castBand.style.height = `${Math.round(Math.max(38, Math.min(88, liftPx * 0.48)))}px`;
      flapBand.style.height = `${shadePx}px`;
      flapBand.style.opacity = liftOp.toFixed(3);
    }

    const startX = direction > 0 ? W - 28 : 28;
    const startY = H - 22;
    const targetX = direction > 0 ? -W : 2 * W;
    const targetY = H;
    const arcLiftY = -Math.min(220, H * 0.25);
    const dur = Math.max(180, durationMs);
    let raf = 0;
    let alive = true;

    paint(startX, startY);
    const t0 = performance.now();

    function cleanup() {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      raf = 0;
      overlay.remove();
    }

    function tick(now) {
      if (!alive) return;
      const raw = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - raw, 3);
      const x = startX + (targetX - startX) * ease;
      const y = startY + (targetY - startY) * ease + Math.sin(raw * Math.PI) * arcLiftY;
      paint(x, y);
      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        cleanup();
        onComplete?.();
      }
    }
    raf = requestAnimationFrame(tick);

    return { cancel: cleanup };
  }

  return {
  animatePageTurn,
  create({ root, neighbor, preview, onNavigate }) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let session = null;
    let drag = null;
    let animRaf = 0;
    let hoverPeel = false;

    const edgeLeft = document.createElement('div');
    edgeLeft.className = 'ebp-curl-edge is-left';
    edgeLeft.setAttribute('aria-hidden', 'true');
    edgeLeft.title = 'Arrastra hacia la derecha para volver a la página anterior';

    const edgeRight = document.createElement('div');
    edgeRight.className = 'ebp-curl-edge is-right';
    edgeRight.setAttribute('aria-hidden', 'true');
    edgeRight.title = 'Arrastra hacia la izquierda para pasar la página';

    root.append(edgeLeft, edgeRight);

    let help = document.getElementById('page-flip-help');
    if (!help) {
      help = document.createElement('p');
      help.id = 'page-flip-help';
      help.className = 'sr-only';
      help.textContent = 'Usa las flechas izquierda y derecha para cambiar de alabanza. En pantalla táctil o con ratón, arrastra o haz clic en los márgenes para doblar la página.';
      root.append(help);
    }
    root.setAttribute('aria-describedby', help.id);

    function isBlocked() {
      if (root.hidden || document.body.classList.contains('projecting')) return true;
      if (document.querySelector('dialog[open]')) return true;
      const ts = document.getElementById('reader-text-settings');
      if (ts && !ts.hidden) return true;
      const mm = document.getElementById('mob-tools-menu');
      if (mm && !mm.hidden) return true;
      if (document.querySelector('.hc-sheet.is-open')) return true;
      return false;
    }

    function available(direction) {
      return !isBlocked() ? neighbor(direction) : null;
    }

    function getTopOffset() {
      const header = root.querySelector('.reader-header');
      return header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 58;
    }

    function getDims() {
      const topOffset = getTopOffset();
      const W = Math.max(320, root.clientWidth || window.innerWidth);
      const H = Math.max(260, window.innerHeight - topOffset);
      const X = Math.round(Math.hypot(W, H)) + 4;
      return { topOffset, W, H, X };
    }

    function openSession(direction, corner) {
      destroySession();
      const targetId = available(direction);
      if (!targetId) return null;

      const { topOffset, W, H, X } = getDims();
      const article = root.querySelector('.reading');
      const curOffset = article ? Math.round(article.getBoundingClientRect().top - topOffset) : 0;

      const isTop = corner[0] === 't';
      const isLeft = corner[1] === 'l';
      const seamCls = isTop ? 'is-top' : 'is-bottom';

      const overlay = document.createElement('div');
      overlay.className = 'ebp-curl-overlay';
      overlay.style.setProperty('--curl-top', `${topOffset}px`);
      overlay.setAttribute('aria-hidden', 'true');
      overlay.inert = true;

      // Layer 0: Revealed incoming hymn underneath
      const under = document.createElement('div');
      under.className = 'ebp-curl-under';
      const nextPreview = preview(targetId);
      if (nextPreview) under.appendChild(nextPreview);

      // Layer 0.5: Cast shadow strictly on the REVEALED next page underneath the fold.
      // Sits at z-index: 2 below opaque `clip` (z-index: 3), so it is mathematically
      // masked off the flat un-turned page and ONLY appears inside the uncovered corner.
      const castWrap = document.createElement('div');
      castWrap.className = 'ebp-curl-cast-wrap';
      castWrap.style.width = `${X}px`;
      castWrap.style.height = `${X}px`;
      const castBand = document.createElement('div');
      castBand.className = `ebp-curl-cast-band ${seamCls}`;
      castWrap.appendChild(castBand);

      // Layer 1: Front turning page clipper + exact inverse inner page
      const clip = document.createElement('div');
      clip.className = 'ebp-curl-clip';
      clip.style.width = `${X}px`;
      clip.style.height = `${X}px`;

      const front = document.createElement('div');
      front.className = 'ebp-curl-front';
      front.style.width = `${W}px`;
      front.style.height = `${H}px`;
      const curPreview = preview();
      if (curPreview) {
        curPreview.style.position = 'relative';
        curPreview.style.top = `${curOffset}px`;
        front.appendChild(curPreview);
      }

      clip.append(front);

      // Layer 2: Folded reverse-paper leaf (strictly clipped to real paper triangle/flap)
      const fwrap = document.createElement('div');
      fwrap.className = `ebp-curl-fwrap ${isLeft ? 'is-left' : 'is-right'}`;
      fwrap.style.width = `${X}px`;
      fwrap.style.height = `${X}px`;

      const fpage = document.createElement('div');
      fpage.className = 'ebp-curl-fpage';
      fpage.style.width = `${W}px`;
      fpage.style.height = `${H}px`;

      const fback = document.createElement('div');
      fback.className = 'ebp-curl-fpage-back';
      const mirrorPreview = preview();
      if (mirrorPreview) {
        mirrorPreview.style.position = 'relative';
        mirrorPreview.style.top = `${curOffset}px`;
        fback.appendChild(mirrorPreview);
      }

      // Cylindrical 3D fold shading inside `fpage` (inverse-transformed to lock to the
      // fold crease, while `fpage`'s overflow:hidden clips it strictly to the triangle!)
      const flapShade = document.createElement('div');
      flapShade.className = 'ebp-curl-flap-shade';
      flapShade.style.width = `${X}px`;
      flapShade.style.height = `${X}px`;
      const flapBand = document.createElement('div');
      flapBand.className = `ebp-curl-flap-band ${seamCls}`;
      flapShade.appendChild(flapBand);

      fpage.append(fback, flapShade);
      fwrap.append(fpage);

      overlay.append(under, castWrap, clip, fwrap);
      root.appendChild(overlay);
      root.setAttribute('aria-busy', 'true');

      const pos = isLeft
        ? (isTop ? { left: 'auto', top: '0', right: '0', bottom: 'auto' } : { left: 'auto', top: 'auto', right: '0', bottom: '0' })
        : (isTop ? { left: '0', top: '0', right: 'auto', bottom: 'auto' } : { left: '0', top: 'auto', right: 'auto', bottom: '0' });
      Object.assign(front.style, pos);
      Object.assign(fpage.style, pos);
      Object.assign(flapShade.style, pos);

      const oxPct = isLeft ? 100 : 0;
      const oyPct = isTop ? 0 : 100;
      const originStr = `${oxPct}% ${oyPct}%`;
      castWrap.style.transformOrigin = originStr;
      clip.style.transformOrigin = originStr;
      front.style.transformOrigin = originStr;
      fwrap.style.transformOrigin = originStr;
      fpage.style.transformOrigin = originStr;
      flapShade.style.transformOrigin = originStr;

      session = {
        direction, targetId, corner, topOffset, W, H, X, oxPct, oyPct,
        overlay, castWrap, castBand, clip, front, fwrap, fpage, flapShade, flapBand,
        px: isLeft ? 1 : W - 1,
        py: isTop ? 0 : H,
      };
      return session;
    }

    function paintPoint(pxIn, pyIn) {
      if (!session) return;
      const { corner, W, H, X, oxPct, oyPct, castWrap, castBand, clip, front, fwrap, fpage, flapShade, flapBand } = session;
      const isTop = corner[0] === 't';
      const isLeft = corner[1] === 'l';

      const clamped = clampToSpine(pxIn, pyIn, corner, W, H);
      const g = computeFold(clamped.x, clamped.y, corner, W, H, X);
      session.px = g.px;
      session.py = g.py;

      const nx = isLeft ? g.Wx : -g.Wx;
      const ny = isTop ? g.Wy : -g.Wy;
      const deg = (isLeft === isTop) ? g.F : -g.F;

      const uOff = ((W - X) * oxPct) / 100;
      const hOff = ((H - X) * oyPct) / 100;
      const nudge = (Math.abs(deg) !== 90) ? (isLeft ? -1 : 1) : 0;

      const clipTx = `translate3d(${(-nx + uOff - nudge).toFixed(1)}px, ${(-ny + hOff).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;
      castWrap.style.transform = clipTx;
      clip.style.transform = clipTx;
      front.style.transform = `rotate(${deg.toFixed(3)}deg) translate3d(${(nx + nudge).toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;

      fwrap.style.transform = `translate3d(${(-nx + g.Hx + uOff).toFixed(1)}px, ${(-ny + g.Hy + hOff).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;
      const fTx = nx + g.Rx - g.Hx - (W * oxPct) / 100;
      const fTy = ny + g.Ry - g.Hy - (H * oyPct) / 100;
      const reflectDeg = Math.abs(deg) < 0.001 ? 180 : (180 - 2 * deg);
      fpage.style.transform = `rotate(${deg.toFixed(3)}deg) translate3d(${fTx.toFixed(1)}px, ${fTy.toFixed(1)}px, 0) rotate(${reflectDeg.toFixed(3)}deg)`;
      // Exact inverse of fpage transform so flapShade stays locked to the fold crease while clipped by fpage!
      flapShade.style.transform = `rotate(${(-reflectDeg).toFixed(3)}deg) translate3d(${(-fTx).toFixed(1)}px, ${(-fTy).toFixed(1)}px, 0) rotate(${(-deg).toFixed(3)}deg)`;

      // Scale shadow depth smoothly by how far the corner has lifted from rest
      const cornerX = isLeft ? 0 : W;
      const cornerY = isTop ? 0 : H;
      const liftPx = Math.hypot(g.px - cornerX, g.py - cornerY);
      const liftOp = Math.min(1, Math.max(0, liftPx / 48));
      const shadePx = Math.round(Math.max(44, Math.min(130, liftPx * 0.65)));
      castBand.style.opacity = liftOp.toFixed(3);
      castBand.style.height = `${Math.round(Math.max(36, Math.min(84, liftPx * 0.48)))}px`;
      flapBand.style.height = `${shadePx}px`;
      flapBand.style.opacity = liftOp.toFixed(3);
    }

    function destroySession() {
      cancelAnimationFrame(animRaf);
      animRaf = 0;
      if (session) {
        session.overlay.remove();
        session = null;
      }
      hoverPeel = false;
      root.removeAttribute('aria-busy');
      edgeRight.classList.remove('is-dragging');
      edgeLeft.classList.remove('is-dragging');
    }

    function animateTo(targetX, targetY, durationMs, arcLiftY, onDone) {
      if (!session) return;
      cancelAnimationFrame(animRaf);
      const sx = session.px, sy = session.py;
      const start = performance.now();
      const dur = Math.max(140, durationMs);

      function tick(now) {
        if (!session) return;
        const raw = Math.min(1, (now - start) / dur);
        const t = 1 - Math.pow(1 - raw, 3);
        const x = sx + (targetX - sx) * t;
        const y = sy + (targetY - sy) * t + Math.sin(raw * Math.PI) * arcLiftY;
        paintPoint(x, y);
        if (raw < 1) {
          animRaf = requestAnimationFrame(tick);
        } else {
          onDone?.();
        }
      }
      animRaf = requestAnimationFrame(tick);
    }

    // Programmatic flip (410ms parabolic full-page curl, interruptible)
    function turn(direction) {
      const targetId = available(direction);
      if (!targetId) return false;
      if (reduced.matches) {
        destroySession();
        onNavigate(targetId);
        return true;
      }
      if (session && !hoverPeel && !drag) {
        const prevTarget = session.targetId;
        destroySession();
        if (prevTarget) onNavigate(prevTarget);
      }
      const nextTarget = available(direction);
      if (!nextTarget) return false;
      const corner = direction > 0 ? 'br' : 'bl';
      const s = openSession(direction, corner);
      if (!s) return false;
      const { W, H } = s;
      paintPoint(direction > 0 ? W - 28 : 28, H - 22);
      const targetX = direction > 0 ? -W : 2 * W;
      const targetY = H;
      const commitId = s.targetId;
      animateTo(targetX, targetY, 410, -Math.min(200, H * 0.24), () => {
        destroySession();
        if (commitId) onNavigate(commitId);
      });
      return true;
    }

    function cancel() {
      drag = null;
      destroySession();
    }

    function getHoverTarget(relY, side, W, H) {
      const sideChar = side === 'right' ? 'r' : 'l';
      const topZone = H * 0.24;
      const botZone = H * 0.74;
      const midY = H * 0.49;

      if (relY <= topZone) {
        return {
          corner: `t${sideChar}`,
          px: side === 'right' ? W - 116 : 116,
          py: 74,
          midSide: false,
        };
      }
      if (relY >= botZone) {
        return {
          corner: `b${sideChar}`,
          px: side === 'right' ? W - 116 : 116,
          py: H - 74,
          midSide: false,
        };
      }

      // Middle / center-side zone: sleek near-vertical page-edge curl that smoothly morphs into corners
      const isUpper = relY < midY;
      const span = isUpper ? (midY - topZone) : (botZone - midY);
      const u = Math.min(1, Math.abs(relY - midY) / Math.max(1, span));
      const tx = 92 + 24 * u;
      const ty = 8 + 66 * (u * u);
      return {
        corner: `${isUpper ? 't' : 'b'}${sideChar}`,
        px: side === 'right' ? W - tx : tx,
        py: isUpper ? ty : (H - ty),
        midSide: true,
      };
    }

    function handleEdgeMove(e, side) {
      if (drag || reduced.matches || isBlocked()) return;
      const dir = side === 'right' ? 1 : -1;
      if (!available(dir)) {
        if (hoverPeel && session) destroySession();
        return;
      }
      const { topOffset, W, H } = getDims();
      const relY = Math.max(0, Math.min(H, e.clientY - topOffset));
      const target = getHoverTarget(relY, side, W, H);
      if (!session || session.corner !== target.corner) {
        if (!openSession(dir, target.corner)) return;
        hoverPeel = true;
      }
      paintPoint(target.px, target.py);
    }

    function handleEdgeLeave() {
      if (!hoverPeel || drag || !session) return;
      const { W, H, corner } = session;
      const isLeft = corner[1] === 'l', isTop = corner[0] === 't';
      animateTo(isLeft ? 1 : W - 1, isTop ? 0 : H, 160, 0, destroySession);
    }

    edgeRight.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') handleEdgeMove(e, 'right'); });
    edgeLeft.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') handleEdgeMove(e, 'left'); });
    edgeRight.addEventListener('pointerleave', handleEdgeLeave);
    edgeLeft.addEventListener('pointerleave', handleEdgeLeave);

    function startDrag(e, forcedSide = null) {
      if (isBlocked() || e.isPrimary === false || e.button !== 0) return;
      if (e.target.closest('button, a, input, textarea, select, [contenteditable], .reader-header, .reader-smart-rail, .mob-menu-fab, .mob-tools-menu, .mob-menu-backdrop, .reader-end-nav, .reader-footer, .audio-dock, #reader-text-settings, #customize-reading-dialog, .hc-sheet')) return;
      // On desktop center-canvas mouse drag (outside edge zones), preserve native text selection over lyrics/headings
      if (!forcedSide && e.pointerType === 'mouse' && e.target.closest('.stanza-lines, .stanza-label, #title, #meta, .end-verse')) return;

      const { topOffset, W, H } = getDims();
      const relY = Math.max(0, Math.min(H, e.clientY - topOffset));
      const side = forcedSide || (e.clientX > W * 0.5 ? 'right' : 'left');
      const dir = side === 'right' ? 1 : -1;

      if (forcedSide && !available(dir)) return;

      const midSide = relY > H * 0.24 && relY < H * 0.74;
      const sideChar = side === 'right' ? 'r' : 'l';
      const corner = (relY < (midSide ? H * 0.49 : H * 0.36) ? 't' : 'b') + sideChar;
      const wasHoverPeel = hoverPeel && session && session.direction === dir;
      const initPull = wasHoverPeel
        ? (side === 'right' ? Math.max(24, W - session.px) : Math.max(24, session.px))
        : (forcedSide ? Math.max(28, Math.min(112, (side === 'right' ? (W - e.clientX) : e.clientX) * 0.75)) : 28);

      hoverPeel = false;
      drag = {
        id: e.pointerId, side, dir, corner, midSide, initPull, topOffset,
        startX: e.clientX, startY: e.clientY,
        lastX: e.clientX, lastT: performance.now(), velocity: 0,
        scrollY: window.scrollY,
        started: Boolean(forcedSide),
      };
      if (forcedSide && !reduced.matches) {
        edgeRight.classList.add('is-dragging');
        edgeLeft.classList.add('is-dragging');
        if (!session || session.corner !== corner) openSession(dir, corner);
        const mappedX = side === 'right' ? W - initPull : initPull;
        const initY = midSide
          ? (corner[0] === 't' ? 10 : H - 10)
          : relY;
        paintPoint(mappedX, initY);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
    }

    edgeRight.addEventListener('pointerdown', e => startDrag(e, 'right'));
    edgeLeft.addEventListener('pointerdown', e => startDrag(e, 'left'));
    root.addEventListener('pointerdown', e => {
      if (drag) return;
      if (e.target === edgeRight || e.target === edgeLeft) return;
      if (e.pointerType === 'touch' || e.pointerType === 'mouse') startDrag(e, null);
    });

    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { topOffset, W, H } = getDims();
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.started) {
        if (Math.abs(window.scrollY - drag.scrollY) > 6 || (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx))) {
          drag = null;
          return;
        }
        if (Math.abs(dx) < 14) return;
        const dir = dx < 0 ? 1 : -1;
        if (!available(dir)) { drag = null; return; }
        drag.started = true;
        drag.dir = dir;
        drag.side = dir > 0 ? 'right' : 'left';
        const relY = Math.max(0, Math.min(H, e.clientY - topOffset));
        drag.midSide = relY > H * 0.24 && relY < H * 0.74;
        const sideChar = drag.side === 'right' ? 'r' : 'l';
        drag.corner = (relY < (drag.midSide ? H * 0.49 : H * 0.36) ? 't' : 'b') + sideChar;
        drag.initPull = 26;
        if (!reduced.matches) openSession(drag.dir, drag.corner);
      }
      const now = performance.now();
      const dt = now - drag.lastT;
      if (dt > 4) {
        drag.velocity = (e.clientX - drag.lastX) / dt;
        drag.lastX = e.clientX;
        drag.lastT = now;
      }
      if (!reduced.matches && session) {
        const moved = drag.dir > 0 ? (drag.startX - e.clientX) : (e.clientX - drag.startX);
        const pullPx = Math.max(6, drag.initPull + moved * 1.65);
        const mappedX = drag.side === 'right' ? (W - pullPx) : pullPx;
        if (drag.midSide) {
          const sideChar = drag.side === 'right' ? 'r' : 'l';
          if (Math.abs(dy) > 20) {
            const wantCorner = (dy > 0 ? 't' : 'b') + sideChar;
            if (session.corner !== wantCorner) {
              openSession(drag.dir, wantCorner);
              drag.corner = wantCorner;
            }
          }
          const ty = Math.max(4, Math.min(H * 0.52, 8 + Math.abs(dy) * 0.65));
          const py = session.corner[0] === 't' ? ty : (H - ty);
          paintPoint(mappedX, py);
        } else {
          const relY = Math.max(0, Math.min(H, e.clientY - topOffset));
          paintPoint(mappedX, relY);
        }
      }
    });

    function endDrag(e) {
      if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
      const d = drag;
      drag = null;
      edgeRight.classList.remove('is-dragging');
      edgeLeft.classList.remove('is-dragging');

      const { W } = getDims();
      const moved = d.dir > 0 ? (d.startX - e.clientX) : (e.clientX - d.startX);
      const speedToward = d.dir > 0 ? -d.velocity : d.velocity;
      const quickTapOnEdge = Math.abs(moved) < 10 && (performance.now() - d.lastT < 260) && d.started;
      const commit = quickTapOnEdge || moved > W * 0.20 || (moved > 32 && speedToward > 0.40);

      if (reduced.matches) {
        destroySession();
        if (commit) {
          const targetId = available(d.dir);
          if (targetId) onNavigate(targetId);
        }
        return;
      }

      if (!session) return;
      const { H, corner, direction, targetId } = session;
      const isLeft = corner[1] === 'l', isTop = corner[0] === 't';

      if (commit && targetId) {
        const targetX = direction > 0 ? -W : 2 * W;
        const targetY = isTop ? 0 : H;
        const arcMag = d.midSide ? Math.min(54, H * 0.065) : Math.min(180, H * 0.22);
        const arcLift = quickTapOnEdge ? (isTop ? arcMag : -arcMag) : 0;
        animateTo(targetX, targetY, quickTapOnEdge ? 410 : 270, arcLift, () => {
          destroySession();
          onNavigate(targetId);
        });
      } else {
        animateTo(isLeft ? 1 : W - 1, isTop ? 0 : H, 220, 0, destroySession);
      }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    document.addEventListener('keydown', e => {
      if (isBlocked() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest('input,textarea,select,button,a,[contenteditable]') || !window.getSelection()?.isCollapsed) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        turn(e.key === 'ArrowRight' ? 1 : -1);
      }
    });

    window.addEventListener('resize', cancel);
    window.addEventListener('hashchange', cancel);
    window.addEventListener('pagehide', cancel);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
    reduced.addEventListener('change', cancel);

    return { turn, cancel };
  },
  };
})();
