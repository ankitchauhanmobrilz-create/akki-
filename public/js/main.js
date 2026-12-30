document.addEventListener('DOMContentLoaded', () => {
  // 0. Particle Rain + Mouse Hover Spotlight Engine
  const canvas = document.getElementById('bg-particles');
  const cursorGlow = document.getElementById('cursor-glow');
  const mouse = { x: -9999, y: -9999, active: false };

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
    if (cursorGlow) {
      cursorGlow.style.setProperty('--mouse-x', `${e.clientX}px`);
      cursorGlow.style.setProperty('--mouse-y', `${e.clientY}px`);
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Snow accumulation bins along the bottom edge
    const BIN_SIZE = 12;
    let snowBins = new Array(Math.ceil(width / BIN_SIZE) + 1).fill(2);

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      snowBins = new Array(Math.ceil(width / BIN_SIZE) + 1).fill(2);
    };
    window.addEventListener('resize', resize, { passive: true });

    const count = Math.min(200, Math.max(110, Math.floor((width * height) / 8500)));
    const particles = Array.from({ length: count }, (_, i) => {
      const isGold = i % 3 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.7 + 0.9,
        vy: Math.random() * 1.0 + 0.4,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: Math.random() * 0.55 + 0.25,
        isGold
      };
    });

    // Interactive 3-Stage Footer Snowman Builder (Click or Hold Left/Right Mouse Button)
    let gatherParticles = [];
    let rippleRings = [];
    let fallingSnowmen = [];
    let snowmanBuilt = false;

    function spawnFallingSnowman(countToAdd = 1) {
      for (let i = 0; i < countToAdd; i++) {
        fallingSnowmen.push({
          x: Math.random() * width,
          y: -40 - Math.random() * 260,
          vy: Math.random() * 1.1 + 0.85,
          vx: (Math.random() - 0.5) * 0.5,
          scale: Math.random() * 0.45 + 0.45,
          angle: (Math.random() - 0.5) * 0.35,
          spin: (Math.random() - 0.5) * 0.012,
          alpha: Math.random() * 0.35 + 0.6
        });
      }
      if (fallingSnowmen.length > 26) {
        fallingSnowmen = fallingSnowmen.slice(-26);
      }
    }

    function drawMiniSnowman(s) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.scale(s.scale, s.scale);
      ctx.globalAlpha = s.alpha;

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 12, 9, 0, Math.PI * 2);
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.arc(0, -10, 4.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#dab381';
      ctx.fillRect(-5, -5.5, 10, 2.2);

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(0, -10.5);
      ctx.lineTo(5, -9.5);
      ctx.lineTo(0, -8.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#18181b';
      ctx.fillRect(-6, -15.5, 12, 1.8);
      ctx.fillRect(-3.8, -21, 7.6, 5.5);

      ctx.restore();
    }

    const footerEl = document.getElementById('site-footer');
    const footerCanvas = document.getElementById('footer-snow-canvas');
    const snowmanHint = document.getElementById('snowman-hint');

    // Dedicated Footer Snow Accumulation + Drag-to-Gather Snowball & Release-to-Stack Engine
    if (footerCanvas && footerEl) {
      const fCtx = footerCanvas.getContext('2d');
      let fw = (footerCanvas.width = footerEl.clientWidth);
      let fh = (footerCanvas.height = footerEl.clientHeight);
      const F_BIN = 10;
      let fBins = new Array(Math.ceil(fw / F_BIN) + 1).fill(5);

      // HTML5 Canvas Water Ripple Effect (throttled + offscreen pause + reduced motion)
      const prefersReducedFooter = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let waterRipples = [];
      let wPointerX = null;
      let wPointerY = null;
      let lastRippleSpawn = 0;
      let footerVisible = true;
      let footerRafId = null;

      const fResize = () => {
        fw = footerCanvas.width = footerEl.clientWidth;
        fh = footerCanvas.height = footerEl.clientHeight;
        fBins = new Array(Math.ceil(fw / F_BIN) + 1).fill(5);
      };
      window.addEventListener('resize', fResize, { passive: true });

      const fParticles = Array.from({ length: 85 }, (_, i) => ({
        x: Math.random() * fw,
        y: Math.random() * fh,
        r: Math.random() * 2.4 + 1.0,
        vy: Math.random() * 1.1 + 0.55,
        vx: (Math.random() - 0.5) * 0.4,
        alpha: Math.random() * 0.6 + 0.3,
        isGold: i % 4 === 0
      }));

      const snowmen = []; // { x, stage: 1|2|3, sway: number }
      let heldBall = null; // { x, y, radius, dragDist, nearIdx }
      let fBursts = [];
      let fRipples = [];
      let dhanushEvent = null; // { targetSm, phase: 'wait'|'aim'|'shoot'|'fade', timer, alpha, draw, bowX, bowY, arrowX, arrowY, targetX, targetY }

      function drawSnowball(x, y, r, isHeld = false) {
        fCtx.save();
        if (isHeld) {
          fCtx.strokeStyle = 'rgba(218, 179, 129, 0.75)';
          fCtx.lineWidth = 2;
          fCtx.beginPath();
          fCtx.arc(x, y, r + 3.5, 0, Math.PI * 2);
          fCtx.stroke();
        }
        const grad = fCtx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.75, '#e6ebf2');
        grad.addColorStop(1, '#cbd5e1');
        fCtx.fillStyle = grad;
        fCtx.beginPath();
        fCtx.arc(x, y, r, 0, Math.PI * 2);
        fCtx.fill();

        // Subtle snow speckles
        fCtx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        fCtx.beginPath();
        fCtx.arc(x - r * 0.25, y + r * 0.15, 1.1, 0, Math.PI * 2);
        fCtx.arc(x + r * 0.22, y - r * 0.18, 0.9, 0, Math.PI * 2);
        fCtx.fill();
        fCtx.restore();
      }

      function drawFooterSnowman(sm, t) {
        const baseY = fh - 22;
        const sway = Math.sin(t * 0.002 + sm.sway) * 1.5;
        const x = sm.x;

        fCtx.save();
        // Ground shadow
        fCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        fCtx.beginPath();
        fCtx.ellipse(x, baseY + 18, 22, 4.5, 0, 0, Math.PI * 2);
        fCtx.fill();

        // Stage 1: Base Snowball
        drawSnowball(x, baseY, 21);

        // Stage 2: Middle Snowball + Stick Arms + Coal Buttons
        if (sm.stage >= 2) {
          const midX = x + sway * 0.5;
          const midY = baseY - 31;

          // Stick arms
          fCtx.strokeStyle = '#6b4423';
          fCtx.lineWidth = 2.6;
          fCtx.lineCap = 'round';
          fCtx.beginPath();
          fCtx.moveTo(midX - 15, midY - 2);
          fCtx.lineTo(midX - 34, midY - 16);
          fCtx.moveTo(midX - 27, midY - 11);
          fCtx.lineTo(midX - 31, midY - 20);
          fCtx.moveTo(midX + 15, midY - 2);
          fCtx.lineTo(midX + 34, midY - 16);
          fCtx.moveTo(midX + 27, midY - 11);
          fCtx.lineTo(midX + 31, midY - 20);
          fCtx.stroke();

          drawSnowball(midX, midY, 16);

          // Coal buttons
          fCtx.fillStyle = '#18181b';
          [-4, 3, 10].forEach((dy) => {
            fCtx.beginPath();
            fCtx.arc(midX, midY + dy, 1.9, 0, Math.PI * 2);
            fCtx.fill();
          });
        }

        // Stage 3: Head + Gold Scarf + Carrot Nose + Top Hat
        if (sm.stage >= 3) {
          const headX = x + sway;
          const headY = baseY - 56;

          // Gold scarf
          fCtx.fillStyle = '#dab381';
          fCtx.beginPath();
          fCtx.roundRect(headX - 13, headY + 9, 26, 6, 3);
          fCtx.fill();
          fCtx.fillStyle = '#c99f68';
          fCtx.beginPath();
          fCtx.roundRect(headX + 4, headY + 12, 6, 15, 2);
          fCtx.fill();

          drawSnowball(headX, headY, 13);

          // Eyes & Smile
          fCtx.fillStyle = '#18181b';
          fCtx.beginPath();
          fCtx.arc(headX - 4.5, headY - 2.5, 1.7, 0, Math.PI * 2);
          fCtx.arc(headX + 4.5, headY - 2.5, 1.7, 0, Math.PI * 2);
          fCtx.fill();
          [-5, -2.5, 0, 2.5, 5].forEach((dx, idx) => {
            const dy = idx === 2 ? 5.5 : idx === 1 || idx === 3 ? 5 : 4;
            fCtx.beginPath();
            fCtx.arc(headX + dx, headY + dy, 0.95, 0, Math.PI * 2);
            fCtx.fill();
          });

          // Carrot nose
          fCtx.fillStyle = '#f97316';
          fCtx.beginPath();
          fCtx.moveTo(headX, headY);
          fCtx.lineTo(headX + 12, headY + 2);
          fCtx.lineTo(headX, headY + 3.8);
          fCtx.closePath();
          fCtx.fill();

          // Top hat
          fCtx.fillStyle = '#18181b';
          fCtx.beginPath();
          fCtx.roundRect(headX - 15, headY - 13, 30, 3.8, 1.8);
          fCtx.roundRect(headX - 10, headY - 31, 20, 18.5, 2);
          fCtx.fill();
          fCtx.fillStyle = '#dab381';
          fCtx.fillRect(headX - 10, headY - 17, 20, 3);
        }

        fCtx.restore();
      }

      function getLocalCoords(e) {
        const rect = footerEl.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: cx - rect.left, y: cy - rect.top };
      }

      footerEl.addEventListener('contextmenu', (e) => {
        if (!e.target.closest('a, button')) e.preventDefault();
      });

      const onPointerDown = (e) => {
        if (e.target.closest('a, button')) return;
        // Only start when LEFT-CLICK (button === 0) is held
        if (e.button !== undefined && e.button !== 0) return;
        if (snowmanHint) snowmanHint.style.opacity = '0';
        const { x, y } = getLocalCoords(e);
        heldBall = { x, y, radius: 8, dragDist: 0, nearIdx: -1 };
      };

      const spawnFooterWaterRipple = (x, y, force) => {
        if (prefersReducedFooter) return;
        const now = performance.now();
        if (!force && now - lastRippleSpawn < 45) return;
        lastRippleSpawn = now;
        wPointerX = x;
        wPointerY = y;
        waterRipples.push({
          x,
          y,
          r: 6,
          maxR: 62 + Math.random() * 26,
          alpha: 0.48
        });
        if (waterRipples.length > 26) waterRipples.shift();
      };

      const onPointerMove = (e) => {
        const { x, y } = getLocalCoords(e);
        spawnFooterWaterRipple(x, y, false);
        if (!heldBall) return;
        const distMoved = Math.hypot(x - heldBall.x, y - heldBall.y);
        heldBall.dragDist += distMoved;
        heldBall.x = x;
        heldBall.y = y;
        if (heldBall.dragDist >= 24) {
          heldBall.radius = Math.min(23, 9 + (heldBall.dragDist - 24) * 0.08);
        }

        // Check proximity to an incomplete snowman (< 68px)
        heldBall.nearIdx = -1;
        for (let i = 0; i < snowmen.length; i++) {
          if (snowmen[i].stage < 3 && Math.abs(snowmen[i].x - heldBall.x) < 68) {
            heldBall.nearIdx = i;
            break;
          }
        }
      };

      const onPointerUp = () => {
        if (!heldBall) return;
        // Only place/stack if user actually dragged while holding right-click
        if (heldBall.dragDist >= 28) {
          if (heldBall.nearIdx !== -1) {
            const target = snowmen[heldBall.nearIdx];
            target.stage += 1;
            if (target.stage === 3) {
              const bx = target.x;
              const by = fh - 78;
              fRipples.push({ x: bx, y: by, r: 14, alpha: 0.8 });
              for (let i = 0; i < 30; i++) {
                const ang = (Math.PI * 2 * i) / 30;
                const spd = Math.random() * 2.0 + 0.8;
                fBursts.push({
                  x: bx,
                  y: by,
                  vx: Math.cos(ang) * spd * 1.5,
                  vy: Math.sin(ang) * spd * 1.5,
                  r: Math.random() * 2.2 + 1.2,
                  isGold: true,
                  life: 1
                });
              }
              snowmanBuilt = true;

              // Trigger Lord Ram's Dhanush at top-right of footer to shoot & shatter this Snowman!
              dhanushEvent = {
                targetSm: target,
                phase: 'wait',
                timer: 0,
                alpha: 0,
                draw: 0,
                bowX: fw - 74,
                bowY: 54,
                arrowX: fw - 74,
                arrowY: 54,
                targetX: target.x,
                targetY: fh - 56
              };
            }
          } else {
            snowmen.push({ x: Math.min(fw - 45, Math.max(45, heldBall.x)), stage: 1, sway: Math.random() * Math.PI * 2 });
          }
        }
        heldBall = null;
      };

      footerEl.addEventListener('mousedown', onPointerDown);
      footerEl.addEventListener('mousemove', onPointerMove, { passive: true });
      footerEl.addEventListener('mouseleave', () => { wPointerX = null; wPointerY = null; });
      footerEl.addEventListener('touchstart', (e) => {
        if (e.touches[0]) {
          const { x, y } = getLocalCoords(e);
          spawnFooterWaterRipple(x, y, true);
        }
      }, { passive: true });
      footerEl.addEventListener('touchmove', (e) => {
        if (e.touches[0]) {
          const { x, y } = getLocalCoords(e);
          spawnFooterWaterRipple(x, y, false);
        }
      }, { passive: true });
      window.addEventListener('mouseup', onPointerUp);

      function drawDhanushAndArrow() {
        if (!dhanushEvent) return;
        const d = dhanushEvent;
        d.timer += 1;

        if (d.phase === 'wait') {
          if (d.timer > 38) {
            d.phase = 'aim';
            d.timer = 0;
          }
          return;
        }

        const angle = Math.atan2(d.targetY - d.bowY, d.targetX - d.bowX);

        if (d.phase === 'aim') {
          d.alpha = Math.min(1, d.alpha + 0.08);
          d.draw = Math.min(14, d.draw + 0.45);
          if (d.timer > 36) {
            d.phase = 'shoot';
            d.timer = 0;
            d.arrowX = d.bowX;
            d.arrowY = d.bowY;
          }
        } else if (d.phase === 'shoot') {
          d.draw = Math.max(0, d.draw - 3);
          const dx = d.targetX - d.arrowX;
          const dy = d.targetY - d.arrowY;
          const dist = Math.hypot(dx, dy);
          const speed = 18;
          if (dist <= speed) {
            // Arrow hits the Snowman -> Shatter Snowman into particles!
            const idx = snowmen.indexOf(d.targetSm);
            if (idx !== -1) snowmen.splice(idx, 1);

            const hitX = d.targetX;
            const hitY = d.targetY;
            fRipples.push({ x: hitX, y: hitY, r: 10, alpha: 0.95 });
            fRipples.push({ x: hitX, y: hitY, r: 22, alpha: 0.65 });

            for (let i = 0; i < 85; i++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = Math.random() * 5.2 + 1.2;
              const yOff = (Math.random() - 0.5) * 58;
              fBursts.push({
                x: hitX + (Math.random() - 0.5) * 26,
                y: hitY + yOff,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.2,
                r: Math.random() * 3.4 + 1.4,
                isGold: i % 4 === 0,
                life: 1.2
              });
            }
            d.phase = 'fade';
            d.timer = 0;
          } else {
            d.arrowX += (dx / dist) * speed;
            d.arrowY += (dy / dist) * speed;
          }
        } else if (d.phase === 'fade') {
          d.alpha = Math.max(0, d.alpha - 0.05);
          if (d.alpha <= 0) {
            dhanushEvent = null;
            return;
          }
        }

        // Draw Golden Dhanush (Bow) at top-right of footer
        fCtx.save();
        fCtx.globalAlpha = d.alpha;
        fCtx.translate(d.bowX, d.bowY);
        fCtx.rotate(angle);

        // Bowstring
        fCtx.strokeStyle = 'rgba(246, 245, 242, 0.85)';
        fCtx.lineWidth = 1.4;
        fCtx.beginPath();
        fCtx.moveTo(-4, -26);
        fCtx.lineTo(-4 - (d.phase === 'aim' ? d.draw : 0), 0);
        fCtx.lineTo(-4, 26);
        fCtx.stroke();

        // Ornate Golden Bow Arc
        fCtx.shadowColor = 'rgba(218, 179, 129, 0.85)';
        fCtx.shadowBlur = 12;
        fCtx.strokeStyle = '#dab381';
        fCtx.lineWidth = 3.5;
        fCtx.lineCap = 'round';
        fCtx.beginPath();
        fCtx.moveTo(-4, -26);
        fCtx.quadraticCurveTo(18, -14, 14, 0);
        fCtx.quadraticCurveTo(18, 14, -4, 26);
        fCtx.stroke();

        // Arrow resting on bow during aim
        if (d.phase === 'aim') {
          const pull = -d.draw;
          fCtx.strokeStyle = '#f6f5f2';
          fCtx.lineWidth = 2;
          fCtx.beginPath();
          fCtx.moveTo(pull - 4, 0);
          fCtx.lineTo(pull + 28, 0);
          fCtx.stroke();
          fCtx.fillStyle = '#dab381';
          fCtx.beginPath();
          fCtx.moveTo(pull + 34, 0);
          fCtx.lineTo(pull + 25, -4);
          fCtx.lineTo(pull + 25, 4);
          fCtx.closePath();
          fCtx.fill();
        }
        fCtx.restore();

        // Flying Golden Arrow (Teer) during shoot phase
        if (d.phase === 'shoot') {
          fCtx.save();
          fCtx.translate(d.arrowX, d.arrowY);
          fCtx.rotate(angle);
          fCtx.shadowColor = 'rgba(218, 179, 129, 0.95)';
          fCtx.shadowBlur = 14;
          fCtx.strokeStyle = '#dab381';
          fCtx.lineWidth = 2.4;
          fCtx.beginPath();
          fCtx.moveTo(-26, 0);
          fCtx.lineTo(12, 0);
          fCtx.stroke();
          fCtx.fillStyle = '#ffffff';
          fCtx.beginPath();
          fCtx.moveTo(18, 0);
          fCtx.lineTo(8, -4.5);
          fCtx.lineTo(8, 4.5);
          fCtx.closePath();
          fCtx.fill();
          fCtx.restore();
        }
      }

      function animateFooterSnow(t) {
        fCtx.clearRect(0, 0, fw, fh);

        // 0. Dark Water Surface + Gentle Ambient Waves + Mouse/Touch Ripples
        fCtx.save();
        const wGrad = fCtx.createLinearGradient(0, 0, 0, fh);
        wGrad.addColorStop(0, 'rgba(11, 14, 20, 0.18)');
        wGrad.addColorStop(0.55, 'rgba(15, 32, 48, 0.34)');
        wGrad.addColorStop(1, 'rgba(7, 15, 24, 0.65)');
        fCtx.fillStyle = wGrad;
        fCtx.fillRect(0, 0, fw, fh);

        const wTime = (t || 0) * 0.0016;
        [0.28, 0.56, 0.82].forEach((lvl, idx) => {
          const baseY = fh * lvl;
          fCtx.beginPath();
          for (let wx = 0; wx <= fw; wx += 18) {
            let wy = baseY + Math.sin(wx * 0.012 + wTime + idx * 1.6) * (4 + idx * 1.2);
            if (wPointerX !== null && wPointerY !== null) {
              const dist = Math.hypot(wx - wPointerX, baseY - wPointerY);
              if (dist < 130) {
                wy += ((130 - dist) / 130) * 10 * Math.sin(dist * 0.07 - wTime * 3);
              }
            }
            if (wx === 0) fCtx.moveTo(wx, wy);
            else fCtx.lineTo(wx, wy);
          }
          fCtx.strokeStyle = idx === 1 ? 'rgba(201, 162, 39, 0.16)' : 'rgba(147, 197, 253, 0.16)';
          fCtx.lineWidth = 1.2;
          fCtx.stroke();
        });

        if (!prefersReducedFooter) {
          if (wPointerX !== null && wPointerY !== null) {
            const glow = fCtx.createRadialGradient(wPointerX, wPointerY, 4, wPointerX, wPointerY, 90);
            glow.addColorStop(0, 'rgba(201, 162, 39, 0.16)');
            glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.1)');
            glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            fCtx.fillStyle = glow;
            fCtx.beginPath();
            fCtx.arc(wPointerX, wPointerY, 90, 0, Math.PI * 2);
            fCtx.fill();
          }

          waterRipples = waterRipples.filter((rp) => rp.alpha > 0.02 && rp.r < rp.maxR);
          for (const rp of waterRipples) {
            rp.r += 1.5;
            rp.alpha *= 0.95;
            fCtx.strokeStyle = `rgba(186, 230, 253, ${rp.alpha})`;
            fCtx.lineWidth = 1.4;
            fCtx.beginPath();
            fCtx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.52, 0, 0, Math.PI * 2);
            fCtx.stroke();
            if (rp.r > 14) {
              fCtx.strokeStyle = `rgba(201, 162, 39, ${rp.alpha * 0.55})`;
              fCtx.lineWidth = 1.0;
              fCtx.beginPath();
              fCtx.ellipse(rp.x, rp.y, rp.r * 0.58, rp.r * 0.3, 0, 0, Math.PI * 2);
              fCtx.stroke();
            }
          }
        }
        fCtx.restore();

        // 1. Accumulated snow mound along footer bottom
        fCtx.fillStyle = 'rgba(248, 250, 252, 0.22)';
        fCtx.beginPath();
        fCtx.moveTo(0, fh);
        for (let i = 0; i < fBins.length; i++) {
          fCtx.lineTo(i * F_BIN, fh - fBins[i]);
        }
        fCtx.lineTo(fw, fh);
        fCtx.closePath();
        fCtx.fill();

        // 2. Falling & gathering particles
        for (const fp of fParticles) {
          if (heldBall && heldBall.dragDist >= 12) {
            const dx = heldBall.x - fp.x;
            const dy = heldBall.y - fp.y;
            const d = Math.hypot(dx, dy);
            if (d < 150 && d > 1) {
              fp.x += (dx / d) * 2.8;
              fp.y += (dy / d) * 2.8;
            }
          }
          fp.y += fp.vy;
          fp.x += fp.vx;
          const bin = Math.min(fBins.length - 1, Math.max(0, Math.floor(fp.x / F_BIN)));
          const groundY = fh - fBins[bin];

          if (fp.y >= groundY) {
            if (fBins[bin] < 28) fBins[bin] += 0.45;
            fp.y = -6;
            fp.x = Math.random() * fw;
          }
          if (fp.x > fw + 6) fp.x = -6;
          if (fp.x < -6) fp.x = fw + 6;

          fCtx.fillStyle = fp.isGold
            ? `rgba(218, 179, 129, ${fp.alpha})`
            : `rgba(255, 255, 255, ${fp.alpha})`;
          fCtx.beginPath();
          fCtx.arc(fp.x, fp.y, fp.r, 0, Math.PI * 2);
          fCtx.fill();
        }

        // 3. Built & stacking snowmen on snow wave
        for (const sm of snowmen) {
          drawFooterSnowman(sm, t || 0);
        }

        // 4. Held snowball (only visible after dragging left/right while holding right-click)
        if (heldBall && heldBall.dragDist >= 24) {
          drawSnowball(heldBall.x, heldBall.y, heldBall.radius, true);
          if (heldBall.nearIdx !== -1) {
            fCtx.save();
            fCtx.font = '11px "JetBrains Mono", monospace';
            fCtx.fillStyle = '#dab381';
            fCtx.fillText('release near snowman to stack', heldBall.x + heldBall.radius + 10, heldBall.y + 4);
            fCtx.restore();
          }
        }

        // 5. Lord Ram's Dhanush & Golden Arrow (appears at top-right after Snowman is built)
        drawDhanushAndArrow();

        // 6. Snowman shatter particles & golden celebration bursts
        fBursts = fBursts.filter((b) => b.life > 0.04);
        for (const b of fBursts) {
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.08;
          b.life -= 0.018;
          const a = Math.min(1, b.life);
          fCtx.fillStyle = b.isGold
            ? `rgba(218, 179, 129, ${a})`
            : `rgba(248, 250, 252, ${a})`;
          fCtx.beginPath();
          fCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          fCtx.fill();
        }

        fRipples = fRipples.filter((r) => r.alpha > 0.02);
        for (const r of fRipples) {
          r.r += 2.4;
          r.alpha *= 0.94;
          fCtx.strokeStyle = `rgba(218, 179, 129, ${r.alpha})`;
          fCtx.lineWidth = 1.4;
          fCtx.beginPath();
          fCtx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
          fCtx.stroke();
        }

        if (footerVisible && !prefersReducedFooter) {
          footerRafId = requestAnimationFrame(animateFooterSnow);
        }
      }

      if ('IntersectionObserver' in window) {
        const fObserver = new IntersectionObserver(
          (entries) => {
            footerVisible = entries[0].isIntersecting;
            if (footerVisible && !prefersReducedFooter && !footerRafId) {
              footerRafId = requestAnimationFrame(animateFooterSnow);
            } else if (!footerVisible && footerRafId) {
              cancelAnimationFrame(footerRafId);
              footerRafId = null;
            }
          },
          { threshold: 0.04 }
        );
        fObserver.observe(footerEl);
      }

      if (prefersReducedFooter) {
        animateFooterSnow(0);
      } else {
        footerRafId = requestAnimationFrame(animateFooterSnow);
      }
    }

    function animateParticles() {
      ctx.clearRect(0, 0, width, height);
      const isLight = document.documentElement.classList.contains('light');

      // 1. Update & draw snow rain particles across viewport
      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx;

        let boost = 0;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const radius = 140;
          if (dist < radius && dist > 0) {
            const force = (radius - dist) / radius;
            p.x += (dx / dist) * force * 2.4;
            p.y += (dy / dist) * force * 2.4;
            boost = force * 0.45;
          }
        }

        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x > width + 10) p.x = -10;
        if (p.x < -10) p.x = width + 10;

        const alpha = Math.min(0.95, p.alpha + boost);
        if (p.isGold) {
          ctx.fillStyle = isLight ? `rgba(131, 80, 28, ${alpha})` : `rgba(218, 179, 129, ${alpha})`;
        } else {
          ctx.fillStyle = isLight ? `rgba(12, 13, 16, ${alpha * 0.55})` : `rgba(246, 245, 242, ${alpha})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + boost * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Update & draw gathering/burst particles + golden ripple rings
      gatherParticles = gatherParticles.filter((gp) => gp.life > 0.05);
      for (const gp of gatherParticles) {
        gp.x += (gp.tx - gp.x) * 0.12;
        gp.y += (gp.ty - gp.y) * 0.12;
        gp.life -= 0.025;
        ctx.fillStyle = gp.isGold
          ? `rgba(218, 179, 129, ${gp.life})`
          : `rgba(255, 255, 255, ${gp.life})`;
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, gp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rippleRings = rippleRings.filter((ring) => ring.alpha > 0.02);
      for (const ring of rippleRings) {
        ring.r += 2.6;
        ring.alpha *= 0.94;
        ctx.strokeStyle = `rgba(218, 179, 129, ${ring.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  // 1. Scroll Progress Bar & Active Nav Link
  const progressBar = document.getElementById('scroll-progress');
  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  const sections = [...document.querySelectorAll('section[id]')];

  function onScroll() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }

    let current = 'home';
    for (const sec of sections) {
      if (scrollTop >= sec.offsetTop - 160) {
        current = sec.id;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.section === current);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Intersection Observer for Reveal Animations
  const revealEls = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  revealEls.forEach((el) => observer.observe(el));

  // 3. Theme Toggle (Dark Default, Optional Light)
  const themeBtn = document.getElementById('theme-toggle');
  const htmlEl = document.documentElement;
  const savedTheme = localStorage.getItem('ankit-theme') || 'dark';
  if (savedTheme === 'light') {
    htmlEl.classList.add('light');
  }
  updateThemeIcon();

  function updateThemeIcon() {
    if (!themeBtn) return;
    const isLight = htmlEl.classList.contains('light');
    themeBtn.innerHTML = isLight
      ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"/></svg>'
      : '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path stroke-linecap="round" d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  }

  themeBtn?.addEventListener('click', () => {
    htmlEl.classList.toggle('light');
    localStorage.setItem('ankit-theme', htmlEl.classList.contains('light') ? 'light' : 'dark');
    updateThemeIcon();
  });

  // 4. Mobile Menu Toggle
  const mobileToggle = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  mobileToggle?.addEventListener('click', () => {
    mobileMenu?.classList.toggle('hidden');
  });
  mobileMenu?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => mobileMenu.classList.add('hidden'));
  });

  // 5. Capabilities Interactive Tabs
  const capabilitiesData = {
    frontend: {
      title: 'Frontend & Shopify Engineering',
      summary:
        'Crafting responsive, high conversion user interfaces and Shopify storefronts with crisp typography, fluid micro interactions, and accessible component architectures.',
      skills: ['Shopify & Liquid', 'React.js & Next.js', 'JavaScript (ES6+)', 'Tailwind CSS', 'HTML5 & CSS3', 'Responsive UI/UX'],
      proof: ['All Modern Rugs', 'SulforaPlus', 'Plescort', '3Owens']
    },
    backend: {
      title: 'Backend, Laravel & Mobile App APIs',
      summary:
        'Architecting reliable server side applications, Laravel platforms, Node.js services, and RESTful APIs powering web and mobile apps.',
      skills: ['Node.js & Express', 'Laravel & PHP', 'Mobile App REST APIs', 'MySQL & MongoDB', 'Auth & Security', 'API Integrations'],
      proof: ['AFS Joints (Laravel)', 'NovaCell (Mobile API)', 'Plescort (Craft CMS)', 'CS Praxis']
    },
    wordpress: {
      title: 'WordPress & CMS Architecture',
      summary:
        'Over 300+ websites delivered — from bespoke WordPress themes and plugins to Craft CMS and high speed business portals.',
      skills: ['WordPress', 'Craft CMS & Twig', 'Custom Themes & Plugins', 'WooCommerce', 'Core Web Vitals', 'Technical SEO'],
      proof: ['The Drone Guy Network', 'OE Genuine Parts', 'CS Praxis', 'Projects On Time Ltd.']
    },
    leadership: {
      title: 'Team Leadership & Delivery',
      summary:
        'Leading engineering squads at Mobrilz Pvt. Ltd., conducting code reviews, mentoring developers, and shipping client projects on tight timelines.',
      skills: ['Team Leading @ Mobrilz', 'Sprint Planning', 'Code Reviews', 'Client Architecture', 'Git & CI/CD', 'QA & Performance'],
      proof: ['300+ Live Websites', 'Mobrilz Pvt. Ltd.', '4+ Years Experience', 'End to End Delivery']
    }
  };

  const capTabs = document.querySelectorAll('.cap-tab');
  const capTitle = document.getElementById('cap-title');
  const capSummary = document.getElementById('cap-summary');
  const capSkills = document.getElementById('cap-skills');
  const capProof = document.getElementById('cap-proof');

  function renderCapability(key) {
    const item = capabilitiesData[key];
    if (!item) return;
    capTabs.forEach((t) => t.classList.toggle('active', t.dataset.cap === key));
    if (capTitle) capTitle.textContent = item.title;
    if (capSummary) capSummary.textContent = item.summary;
    if (capSkills) {
      capSkills.innerHTML = item.skills
        .map(
          (s) =>
            `<span class="px-3 py-1.5 rounded-full text-xs font-mono border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--ink-primary)]">${s}</span>`
        )
        .join('');
    }
    if (capProof) {
      capProof.innerHTML = item.proof
        .map(
          (p) =>
            `<div class="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] text-sm">
              <span class="font-medium text-[var(--ink-primary)]">${p}</span>
              <span class="text-xs font-mono text-[var(--accent)]">Verified ✓</span>
            </div>`
        )
        .join('');
    }
  }

  capTabs.forEach((tab) => {
    tab.addEventListener('click', () => renderCapability(tab.dataset.cap));
  });
  renderCapability('wordpress');

  // 6. Load Projects from Node.js API & Wire Modals
  let projectsStore = { featured: [], archive: [] };

  async function loadProjects() {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error('Failed to load projects');
      projectsStore = await res.json();
      const pageGrid = document.getElementById('projects-page-grid');
      if (pageGrid) {
        const archiveAsCards = (projectsStore.archive || []).map((a) => ({
          id: a.id,
          category: a.sector || 'WordPress',
          year: a.year || '2026',
          title: a.title,
          subtitle: `${a.subtitle} · ${a.sector || 'WordPress'}`,
          description: `Production ${a.sector || 'WordPress'} website built for ${a.title} (${a.domain}) with responsive UI, fast performance, and clean architecture.`,
          domain: a.domain,
          url: a.url,
          image: a.image || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
          tags: a.stack || ['WordPress', 'PHP'],
          highlights: [
            `Custom ${a.sector || 'WordPress'} build tailored for ${a.title}.`,
            'Responsive cross device layout and fast page load speeds.',
            'Clean code structure and production SEO optimization.'
          ]
        }));
        const allProjects = [...(projectsStore.featured || []), ...archiveAsCards];
        projectsStore.allForModal = allProjects;
        renderProjectsGrid(allProjects, pageGrid);
      } else {
        renderFeaturedProjects(projectsStore.featured || []);
      }
      renderArchiveLedger(projectsStore.archive || []);
    } catch (err) {
      console.error(err);
    }
  }

  function renderProjectsGrid(list, gridEl) {
    if (!gridEl || !list.length) return;
    const canHover = window.matchMedia('(hover: hover)').matches;

    gridEl.innerHTML = list
      .map((p) => {
        const chips = (p.tags || [])
          .map((t) => `<span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/[0.05] text-neutral-300 border border-white/[0.08]">${t}</span>`)
          .join('');
        const imgSrc = p.image || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80';
        return `
        <div class="grv-card-slot">
          <article class="grv-card">
            <div class="grv-card-preview">
              <img src="${imgSrc}" alt="${p.title} preview" loading="lazy" />
            </div>
            <div class="grv-card-body">
              <div>
                <div class="flex items-center justify-between gap-2 mb-4">
                  <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border border-[#c9a227]/45 bg-[#c9a227]/12 text-[#c9a227]">
                    ${p.category}
                  </span>
                  <span class="text-xs font-mono text-[var(--ink-muted)]">${p.year}</span>
                </div>
                <h3 class="font-display text-xl font-extrabold text-[var(--ink-primary)] mb-1.5 leading-snug">${p.title}</h3>
                <p class="text-xs font-semibold text-[#c9a227] mb-3">${p.subtitle}</p>
                <p class="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-muted)] mb-4 line-clamp-3">${p.description}</p>
                <div class="flex flex-wrap gap-1.5 mb-5">${chips}</div>
              </div>
              <div>
                <div class="h-px bg-[var(--border-subtle)] mb-3.5"></div>
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <span class="text-[11px] font-mono text-[var(--ink-muted)] truncate max-w-[110px]" title="${p.domain}">${p.domain}</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" data-case-id="${p.id}" class="case-study-btn px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[#c9a227] hover:text-[#c9a227] transition cursor-pointer">
                      View Case Study
                    </button>
                    <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-[#0b0b0b] hover:opacity-90 transition">
                      Live &#8599;
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>`;
      })
      .join('');

    gridEl.querySelectorAll('.case-study-btn').forEach((btn) => {
      btn.addEventListener('click', () => openCaseStudyModal(btn.dataset.caseId));
    });

    if (!canHover) {
      gridEl.querySelectorAll('.grv-card').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('a, button')) return;
          card.classList.toggle('is-preview-open');
        });
      });
    }
  }

  function renderFeaturedProjects(list) {
    const track = document.getElementById('featured-projects-grid');
    const viewport = document.getElementById('grv-slider-viewport');
    const prevBtn = document.getElementById('grv-prev-btn');
    const nextBtn = document.getElementById('grv-next-btn');
    const dotsWrap = document.getElementById('grv-slider-dots');
    if (!track || !viewport || !list.length) return;

    const total = list.length;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover)').matches;

    function getVisibleCount() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 1120) return 2;
      return 3;
    }

    function createCardHTML(p) {
      const chips = (p.tags || [])
        .map((t) => `<span class="px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/[0.05] text-neutral-300 border border-white/[0.08]">${t}</span>`)
        .join('');
      const imgSrc = p.image || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80';

      return `
        <div class="grv-card-slot">
          <article class="grv-card">
            <div class="grv-card-preview">
              <img src="${imgSrc}" alt="${p.title} preview" loading="lazy" />
            </div>
            <div class="grv-card-body">
              <div>
                <div class="flex items-center justify-between gap-2 mb-4">
                  <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border border-[#c9a227]/45 bg-[#c9a227]/12 text-[#c9a227]">
                    ${p.category}
                  </span>
                  <span class="text-xs font-mono text-[var(--ink-muted)]">${p.year}</span>
                </div>
                <h3 class="font-display text-xl font-extrabold text-[var(--ink-primary)] mb-1.5 leading-snug">${p.title}</h3>
                <p class="text-xs font-semibold text-[#c9a227] mb-3">${p.subtitle}</p>
                <p class="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-muted)] mb-4 line-clamp-3">${p.description}</p>
                <div class="flex flex-wrap gap-1.5 mb-5">${chips}</div>
              </div>
              <div>
                <div class="h-px bg-[var(--border-subtle)] mb-3.5"></div>
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <span class="text-[11px] font-mono text-[var(--ink-muted)] truncate max-w-[110px]" title="${p.domain}">${p.domain}</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" data-case-id="${p.id}" class="case-study-btn px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[#c9a227] hover:text-[#c9a227] transition cursor-pointer">
                      View Case Study
                    </button>
                    <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-white text-[#0b0b0b] hover:opacity-90 transition">
                      Live &#8599;
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      `;
    }

    let visibleCount = getVisibleCount();
    let cloneCount = Math.min(visibleCount, total);
    let currentIndex = 0;
    let offsetX = 0;
    let isPaused = false;
    let sliderRafId = null;

    function buildTrack() {
      visibleCount = getVisibleCount();
      cloneCount = Math.min(visibleCount, total);
      // Duplicate cards for seamless continuous infinite loop
      const items = [...list, ...list];

      track.innerHTML = items.map(createCardHTML).join('');
      track.classList.add('is-instant');
      offsetX = 0;
      track.style.transform = 'translate3d(0px, 0, 0)';
      renderDots();

      track.querySelectorAll('.case-study-btn').forEach((btn) => {
        btn.addEventListener('click', () => openCaseStudyModal(btn.dataset.caseId));
      });

      if (!canHover) {
        track.querySelectorAll('.grv-card').forEach((card) => {
          card.addEventListener('click', (e) => {
            if (e.target.closest('a, button')) return;
            card.classList.toggle('is-preview-open');
          });
        });
      }
    }

    function getStepWidth() {
      const slot = track.querySelector('.grv-card-slot');
      if (!slot) return 0;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      return slot.getBoundingClientRect().width + gap;
    }

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = list
        .map((_, i) => `<button type="button" class="grv-dot" data-dot="${i}" aria-label="Slide ${i + 1}"></button>`)
        .join('');
      dotsWrap.querySelectorAll('.grv-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          const step = getStepWidth();
          currentIndex = Number(dot.dataset.dot);
          offsetX = currentIndex * step;
          track.classList.remove('is-instant');
          track.style.transform = `translate3d(${-offsetX}px, 0, 0)`;
          setTimeout(() => track.classList.add('is-instant'), 580);
          updateDots();
        });
      });
      updateDots();
    }

    function updateDots() {
      if (!dotsWrap) return;
      const step = getStepWidth();
      const idx = step > 0 ? Math.round(offsetX / step) % total : 0;
      dotsWrap.querySelectorAll('.grv-dot').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === idx);
      });
    }

    function goTo(delta) {
      const step = getStepWidth();
      if (!step) return;
      const loopWidth = total * step;
      offsetX += delta * step;
      if (offsetX >= loopWidth) offsetX -= loopWidth;
      if (offsetX < 0) offsetX += loopWidth;
      track.classList.remove('is-instant');
      track.style.transform = `translate3d(${-offsetX}px, 0, 0)`;
      setTimeout(() => track.classList.add('is-instant'), 580);
      updateDots();
    }

    viewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') goTo(-1);
      if (e.key === 'ArrowRight') goTo(1);
    });

    let touchStartX = 0;
    let isSwiping = false;
    viewport.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      isSwiping = true;
      isPaused = true;
    }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
      if (!isSwiping) return;
      isSwiping = false;
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 45) goTo(diff < 0 ? 1 : -1);
      isPaused = false;
    }, { passive: true });

    // Continuous smooth autoplay (pauses immediately on hover)
    function animateSlider() {
      if (!prefersReduced && !isPaused) {
        const step = getStepWidth();
        const loopWidth = total * step;
        if (loopWidth > 0) {
          offsetX += 1.45; // faster smooth continuous glide
          if (offsetX >= loopWidth) {
            offsetX -= loopWidth;
          }
          track.style.transform = `translate3d(${-offsetX}px, 0, 0)`;
          updateDots();
        }
      }
      sliderRafId = requestAnimationFrame(animateSlider);
    }

    viewport.addEventListener('mouseenter', () => { isPaused = true; });
    viewport.addEventListener('mouseleave', () => { isPaused = false; });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (getVisibleCount() !== visibleCount) buildTrack();
      }, 150);
    });

    buildTrack();
    if (!prefersReduced && !sliderRafId) {
      sliderRafId = requestAnimationFrame(animateSlider);
    }
  }

  function renderArchiveLedger(list) {
    const container = document.getElementById('archive-ledger-list');
    if (!container) return;

    container.innerHTML = list
      .map(
        (item) => `
      <a href="${item.url}" ${item.url !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''} class="ledger-row py-4 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
        <div class="flex items-start sm:items-center gap-4">
          <span class="text-xs font-mono text-[var(--ink-muted)] w-10 shrink-0">${item.year}</span>
          <div>
            <div class="flex items-center gap-2.5">
              <span class="font-display font-semibold text-base sm:text-lg text-[var(--ink-primary)] group-hover:text-[var(--accent)] transition">${item.title}</span>
              <span class="hidden md:inline-block text-xs px-2 py-0.5 rounded-full bg-[var(--surface-muted)] border border-[var(--border-subtle)] text-[var(--ink-muted)]">${item.sector}</span>
            </div>
            <p class="text-xs sm:text-sm text-[var(--ink-muted)]">${item.subtitle}</p>
          </div>
        </div>
        <div class="flex items-center gap-3 pl-14 sm:pl-0">
          <span class="text-xs font-mono text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)] transition">${item.domain}</span>
          <svg class="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M7 7h10v10"/></svg>
        </div>
      </a>`
      )
      .join('');
  }

  // Case Study Modal
  const caseModal = document.getElementById('case-study-modal');
  const closeCaseModal = document.getElementById('close-case-modal');

  function openCaseStudyModal(id) {
    const pool = projectsStore.allForModal || projectsStore.featured || [];
    const project = pool.find((p) => p.id === id);
    if (!project || !caseModal) return;
    document.getElementById('modal-category').textContent = `${project.category} · ${project.year}`;
    document.getElementById('modal-title').textContent = project.title;
    document.getElementById('modal-subtitle').textContent = project.subtitle;
    document.getElementById('modal-description').textContent = project.description;
    document.getElementById('modal-highlights').innerHTML = (project.highlights || [])
      .map(
        (h) =>
          `<li class="flex items-start gap-2.5 text-sm text-[var(--ink-muted)]"><span class="text-[var(--accent)] mt-0.5">▹</span><span>${h}</span></li>`
      )
      .join('');
    document.getElementById('modal-tags').innerHTML = (project.tags || [])
      .map(
        (t) =>
          `<span class="px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--surface-muted)] border border-[var(--border-subtle)] text-[var(--ink-primary)]">${t}</span>`
      )
      .join('');
    const liveLink = document.getElementById('modal-live-link');
    liveLink.href = project.url;
    caseModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function hideCaseModal() {
    caseModal?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  closeCaseModal?.addEventListener('click', hideCaseModal);
  caseModal?.addEventListener('click', (e) => {
    if (e.target === caseModal) hideCaseModal();
  });

  // Full Archive Modal
  const archiveModal = document.getElementById('archive-modal');
  const openArchiveBtn = document.getElementById('open-archive-btn');
  const closeArchiveBtn = document.getElementById('close-archive-modal');
  const archiveGrid = document.getElementById('archive-modal-grid');
  const filterBtns = document.querySelectorAll('.archive-filter-btn');

  function renderFullArchive(filter = 'all') {
    if (!archiveGrid) return;
    const all = [
      ...(projectsStore.featured || []).map((p) => ({
        title: p.title,
        subtitle: p.subtitle,
        year: p.year,
        domain: p.domain,
        url: p.url,
        stack: p.tags || []
      })),
      ...(projectsStore.archive || []).map((a) => ({
        title: a.title,
        subtitle: a.subtitle,
        year: a.year,
        domain: a.domain,
        url: a.url,
        stack: a.stack || []
      }))
    ];

    const filtered =
      filter === 'all'
        ? all
        : all.filter((item) => item.stack.some((s) => s.toLowerCase().includes(filter.toLowerCase())));

    archiveGrid.innerHTML = filtered
      .map(
        (item) => `
      <div class="surface-card rounded-xl p-4 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between text-xs font-mono text-[var(--ink-muted)] mb-1.5">
            <span>${item.year}</span>
            <span class="truncate max-w-[140px]">${item.domain}</span>
          </div>
          <h4 class="font-display font-bold text-lg text-[var(--ink-primary)]">${item.title}</h4>
          <p class="text-xs text-[var(--ink-muted)] mt-1">${item.subtitle}</p>
        </div>
        <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <div class="flex flex-wrap gap-1">
            ${item.stack
              .slice(0, 3)
              .map((s) => `<span class="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--ink-muted)]">${s}</span>`)
              .join('')}
          </div>
          <a href="${item.url}" ${item.url !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''} class="text-xs font-semibold text-[var(--accent)] hover:underline shrink-0">Visit ↗</a>
        </div>
      </div>`
      )
      .join('');
  }

  openArchiveBtn?.addEventListener('click', () => {
    renderFullArchive('all');
    archiveModal?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  });

  closeArchiveBtn?.addEventListener('click', () => {
    archiveModal?.classList.add('hidden');
    document.body.style.overflow = '';
  });

  archiveModal?.addEventListener('click', (e) => {
    if (e.target === archiveModal) {
      archiveModal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderFullArchive(btn.dataset.filter);
    });
  });

  loadProjects();

  // 7. Copy Email & Phone Buttons
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const emailText = document.getElementById('contact-email-text')?.textContent?.trim() || 'ankitkrajput46@gmail.com';
  copyEmailBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailText);
      const original = copyEmailBtn.textContent;
      copyEmailBtn.textContent = 'Copied ✓';
      setTimeout(() => {
        copyEmailBtn.textContent = original;
      }, 2000);
    } catch {
      // Fallback
    }
  });

  const copyPhoneBtn = document.getElementById('copy-phone-btn');
  const phoneText = document.getElementById('contact-phone-text')?.textContent?.trim() || '9639563696';
  copyPhoneBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(phoneText);
      const original = copyPhoneBtn.textContent;
      copyPhoneBtn.textContent = 'Copied ✓';
      setTimeout(() => {
        copyPhoneBtn.textContent = original;
      }, 2000);
    } catch {
      // Fallback
    }
  });

  // Footer Live IST Clock & Interactive Developer Note Cycler
  const istTimeEl = document.getElementById('footer-ist-time');
  function updateIstTime() {
    if (!istTimeEl) return;
    try {
      const now = new Date();
      const istStr = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).toUpperCase();
      istTimeEl.textContent = `${istStr} IST`;
    } catch {
      istTimeEl.textContent = 'IST';
    }
  }
  updateIstTime();
  setInterval(updateIstTime, 15000);

  const devNotes = [
    '$ git push origin main ✓',
    '$ 300+ websites shipped ✓',
    '$ team-leader @ mobrilz ✓',
    '$ npm run build:fast ✓'
  ];
  let noteIdx = 0;
  const devNoteBtn = document.getElementById('dev-note-btn');
  const devNoteText = document.getElementById('dev-note-text');
  devNoteBtn?.addEventListener('click', () => {
    noteIdx = (noteIdx + 1) % devNotes.length;
    if (devNoteText) devNoteText.textContent = devNotes[noteIdx];
  });

  // 8. Contact Form Inquiry Pills, Char Counter & Web3Forms Submission
  let selectedInquiry = 'Freelance Project';
  const inquiryPills = document.querySelectorAll('.inquiry-pill');
  const inquiryInput = document.getElementById('contact-inquiry-input');
  inquiryPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      inquiryPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      selectedInquiry = pill.dataset.inquiry || pill.textContent.trim();
      if (inquiryInput) inquiryInput.value = selectedInquiry;
    });
  });

  const briefInput = document.getElementById('contact-brief');
  const briefCount = document.getElementById('brief-count');
  briefInput?.addEventListener('input', () => {
    const len = briefInput.value.length;
    if (briefCount) briefCount.textContent = `${len} / 500`;
  });

  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');

  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (inquiryInput) inquiryInput.value = selectedInquiry;

    const formData = new FormData(contactForm);
    formData.set('access_key', '5f17876d-6d57-4959-9cf8-6868acf4ac73');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    formStatus.className = 'hidden text-sm rounded-xl px-4 py-3';

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();

      if (response.ok && data.success) {
        formStatus.textContent = 'Thank you! Your message has been received. I will contact you within 24 hours.';
        formStatus.className =
          'text-sm rounded-xl px-4 py-3 border border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
        contactForm.reset();
        if (inquiryInput) inquiryInput.value = selectedInquiry;
        if (briefCount) briefCount.textContent = '0 / 500';
      } else {
        throw new Error(data.message || 'Could not send message. Please try again.');
      }
    } catch (err) {
      formStatus.textContent = err.message || 'Something went wrong. Please try again.';
      formStatus.className =
        'text-sm rounded-xl px-4 py-3 border border-red-500/30 bg-red-500/10 text-red-400';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML =
        'Send Brief <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M12 5l7 7-7 7"/></svg>';
    }
  });
});
