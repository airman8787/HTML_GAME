import { WIDTH, HEIGHT, TAU, ECLIPSE_DURATION, LOADOUTS } from './data.js';
import { FORMS, SPIRITS, bulletSprite } from './patterns.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewScale = 1;

  function fitCanvas() {
    viewScale = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(WIDTH * viewScale);
    const h = Math.round(HEIGHT * viewScale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function baseTransform(shakeX, shakeY) {
    ctx.setTransform(viewScale, 0, 0, viewScale, shakeX * viewScale, shakeY * viewScale);
  }

  function polygon(points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function oval(x, y, rx, ry, fill, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawCharacter(artwork, name, x, y, size) {
    const image = artwork[name];
    if (!image) return;
    const scale = size / Math.max(image.width, image.height);
    const w = Math.round(image.width * scale);
    const h = Math.round(image.height * scale);
    ctx.drawImage(image, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }

  function drawNote(x, y, tilt, color = '#ffe9a8') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(3, -11);
    ctx.quadraticCurveTo(11, -8, 7, -4);
    ctx.stroke();
    oval(0, 0, 5, 4, color, -0.35);
    ctx.restore();
  }

  function drawBackground(state) {
    ctx.fillStyle = '#0b0e21';
    ctx.fillRect(-16, -16, WIDTH + 32, HEIGHT + 32);

    const river = state.artwork[state.chapter.map];
    if (river) {
      const rs = river.artScale || 1;
      const overlap = 70;
      const stride = river.height / rs - overlap;
      const offset = Math.floor((state.scenery * 24 + state.scrollTime * 5) % stride);
      for (let y = offset - 2 * stride; y < HEIGHT; y += stride) {
        ctx.drawImage(river, 0, overlap * rs, WIDTH * rs, stride * rs, 0, y + overlap, WIDTH, stride);
        for (let strip = 0; strip < overlap; strip += 5) {
          ctx.globalAlpha = (strip + 2.5) / overlap;
          ctx.drawImage(river, 0, strip * rs, WIDTH * rs, 5 * rs, 0, y + strip, WIDTH, 5);
        }
        ctx.globalAlpha = 1;
      }
    }

    // Spell Card dedicated atmospheric background overlay (crossfades smoothly)
    if (state.spellBgAlpha > 0.01) {
      const th = state.chapter.theme;
      ctx.save();
      ctx.globalAlpha = state.spellBgAlpha * 0.78;
      const grad = ctx.createRadialGradient(WIDTH / 2, 160, 20, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.85);
      grad.addColorStop(0, th.bgA);
      grad.addColorStop(0.55, th.bgB);
      grad.addColorStop(1, '#060612');
      ctx.fillStyle = grad;
      ctx.fillRect(-16, -16, WIDTH + 32, HEIGHT + 32);

      // Slow rotating celestial mandala / eclipse rings in spell background
      ctx.translate(WIDTH / 2, 230);
      ctx.rotate(state.scrollTime * 0.18);
      ctx.strokeStyle = th.primary + '38';
      ctx.lineWidth = 1.5;
      for (let r = 80; r <= 340; r += 65) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 65, Math.sin(a) * 65);
        ctx.lineTo(Math.cos(a) * 360, Math.sin(a) * 360);
        ctx.stroke();
      }
      // Subtle floating musical staves / particles in background
      ctx.rotate(-state.scrollTime * 0.3);
      ctx.strokeStyle = th.secondary + '2c';
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 140, Math.sin(a) * 140, 48, 20, a, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Rotating Eclipse Sonata ring + circular phase HP arc around boss
  function drawSonataRing(enemy, state) {
    const th = state.chapter.theme;
    const isBoss = enemy.kind === 'boss';
    const beatPulse = state.beat?.beatPulse || 0;
    const baseR = (isBoss ? 68 : 52) + beatPulse * 4.5;
    const t = enemy.age;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Outer rotating crescent & staff ring
    ctx.save();
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = th.ring + '88';
    ctx.lineWidth = 1.6 + beatPulse * 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR - 6, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Eclipse harmonic polygon
    const pts = isBoss ? 6 : 4;
    ctx.strokeStyle = th.primary + '66';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      const a1 = i * TAU / pts;
      const a2 = ((i + 2) % pts) * TAU / pts;
      ctx.moveTo(Math.cos(a1) * (baseR - 8), Math.sin(a1) * (baseR - 8));
      ctx.lineTo(Math.cos(a2) * (baseR - 8), Math.sin(a2) * (baseR - 8));
    }
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating ring
    ctx.save();
    ctx.rotate(-t * 0.9);
    ctx.strokeStyle = th.secondary + '70';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.62, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      ctx.fillStyle = th.ring + 'aa';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * baseR * 0.62, Math.sin(a) * baseR * 0.62, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Circular movement HP arc
    let phaseRatio = enemy.hp / enemy.maxHP;
    if (isBoss) {
      const slice = enemy.maxHP / 4;
      const floor = enemy.maxHP - enemy.phase * slice;
      phaseRatio = Math.max(0, Math.min(1, (enemy.hp - floor) / slice));
    } else if (enemy.phase === 2) {
      phaseRatio = Math.max(0, Math.min(1, enemy.hp / (enemy.maxHP / 2)));
    }
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#090918aa';
    ctx.beginPath();
    ctx.arc(0, 0, baseR + 9, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = isBoss ? '#ffd38c' : '#8bf5e2';
    ctx.beginPath();
    ctx.arc(0, 0, baseR + 9, -Math.PI / 2, -Math.PI / 2 + TAU * phaseRatio);
    ctx.stroke();

    ctx.restore();
  }

  function drawBossMarker(state) {
    const boss = state.enemies.find(e => e.hp > 0 && (e.kind === 'boss' || e.kind === 'mid'));
    if (!boss || state.mode !== 'playing') return;
    const x = Math.max(26, Math.min(WIDTH - 26, boss.x));
    const y = HEIGHT - 4;
    ctx.save();
    ctx.fillStyle = '#ffd58c';
    ctx.shadowColor = '#ff9248';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x - 7, y);
    ctx.lineTo(x + 7, y);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 9px "IBM Plex Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffeec9';
    ctx.fillText('ENEMY', x, y - 12);
    ctx.restore();
  }

  function drawStageBanner(state) {
    const b = state.stageBanner;
    if (!b || b.left <= 0) return;
    const total = 3.8;
    const elapsed = total - b.left;
    const alpha = elapsed < 0.5 ? elapsed / 0.5 : b.left < 0.7 ? b.left / 0.7 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(WIDTH / 2, 235);

    // Subtle dark ribbon behind banner
    const g = ctx.createLinearGradient(-220, 0, 220, 0);
    g.addColorStop(0, '#0a091800');
    g.addColorStop(0.2, '#0c0b20c8');
    g.addColorStop(0.8, '#0c0b20c8');
    g.addColorStop(1, '#0a091800');
    ctx.fillStyle = g;
    ctx.fillRect(-230, -48, 460, 102);

    ctx.strokeStyle = '#d9b37c88';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-170, -44); ctx.lineTo(170, -44);
    ctx.moveTo(-170, 50); ctx.lineTo(170, 50);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.shadowColor = '#05040d';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#f0cc92';
    ctx.font = '13px "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillText(b.act, 0, -23);

    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 30px "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillText(b.title, 0, 12);

    ctx.fillStyle = '#c5c9e6';
    ctx.font = '12px "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillText('― ' + b.subtitle + ' ―', 0, 36);
    ctx.restore();
  }

  function showMovement(state) {
    const { spell, left } = state.warning;
    const final = spell > 0;
    const elapsed = 1.9 - left;
    const enter = Math.min(1, elapsed / 0.25);
    const exit = Math.max(0, 1 - left / 0.22);

    // Subtle screen dim + converging lunar ring
    ctx.save();
    ctx.fillStyle = `rgba(6, 5, 18, ${(0.34 * Math.min(1, enter) * (1 - exit)).toFixed(3)})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const boss = state.enemies[0];
    if (boss) {
      const ringR = Math.max(12, 220 * (1 - Math.min(1, elapsed / 0.55)));
      ctx.strokeStyle = state.chapter.theme.ring;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 0.65) * 0.85;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, ringR, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(WIDTH * ((1 - enter) ** 3 - exit ** 2), 0);
    ctx.beginPath();
    ctx.rect(0, 224, WIDTH, 168);
    ctx.closePath();
    ctx.clip();

    const zoom = 1.05 + 0.045 * elapsed;
    if (state.hiddenBoss && state.artwork.cut_urone) {
      const img = state.artwork.cut_urone;
      ctx.drawImage(img, -elapsed * 10, 214, WIDTH * zoom, 196);
    } else {
      const sheet = final ? state.artwork.cutboss : state.artwork.cutmid;
      if (sheet) {
        const ss = sheet.artScale || 1;
        const stripHeight = sheet.height / ss / 5;
        if (state.hiddenBoss) ctx.filter = 'hue-rotate(135deg) saturate(1.6)';
        ctx.drawImage(
          sheet,
          0, (state.chapterIndex * stripHeight + 1) * ss,
          sheet.width, (stripHeight - 2) * ss,
          -elapsed * 8, 214, WIDTH * zoom, 194
        );
        ctx.filter = 'none';
      }
    }

    // 5-line musical staff overlay (Eclipse Sonata Movement motif)
    ctx.strokeStyle = 'rgba(255, 238, 195, 0.24)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 5; s++) {
      const sy = 266 + s * 16;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(WIDTH, sy);
      ctx.stroke();
    }

    for (let i = 0; i < 6; i++) {
      const x = (i * 86 + elapsed * 54) % WIDTH;
      drawNote(x, 356 - 18 * Math.sin(i + elapsed * 2.4), -0.18, state.chapter.theme.ring);
    }

    const shade = ctx.createLinearGradient(120, 0, WIDTH, 0);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(0.58, '#100b26c2');
    shade.addColorStop(1, '#0d0920f4');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 220, WIDTH, 176);

    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, (elapsed - 0.1) * 5));
    ctx.translate(24 * (1 - ctx.globalAlpha), 0);
    ctx.textAlign = 'right';
    ctx.shadowColor = '#10071e';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffe0ac';
    ctx.font = '16px "Yu Mincho", serif';
    ctx.fillText(state.chapter.names[final ? 1 : 0], WIDTH - 18, 282);
    ctx.fillStyle = '#fff9ec';
    ctx.font = 'bold 29px "Yu Mincho", serif';
    ctx.fillText(state.chapter.spells[spell], WIDTH - 18, 330, 310);
    ctx.fillStyle = '#d4c8f0';
    ctx.font = '11px "IBM Plex Mono", sans-serif';
    const mvLabel = final ? `MOVEMENT ${spell} — 楽章開演` : 'PRELUDE MOVEMENT — 序楽章';
    ctx.fillText(mvLabel, WIDTH - 18, 358);
    ctx.restore();

    ctx.strokeStyle = final ? '#ffd48a' : '#8ceddd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 225); ctx.lineTo(WIDTH, 225);
    ctx.moveTo(0, 391); ctx.lineTo(WIDTH, 391);
    ctx.stroke();
    ctx.restore();
  }

  function drawEclipseBurst(state) {
    if (state.eclipseLeft <= 0) return;
    const progress = 1 - state.eclipseLeft / ECLIPSE_DURATION;
    const isEmber = state.player.pilot === 'ember';
    const loadout = LOADOUTS[state.player.pilot];

    ctx.save();
    if (isEmber) {
      const beam = ctx.createLinearGradient(state.eclipseX - 62, 0, state.eclipseX + 62, 0);
      beam.addColorStop(0, '#f4511900');
      beam.addColorStop(0.28, '#ff5c24');
      beam.addColorStop(0.5, '#fff7be');
      beam.addColorStop(0.72, '#ff5c24');
      beam.addColorStop(1, '#f4511900');
      ctx.globalAlpha = (1 - progress) * 0.92;
      ctx.fillStyle = beam;
      ctx.fillRect(state.eclipseX - 62, 0, 124, HEIGHT);
      ctx.strokeStyle = '#ffe496';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 16; i++) {
        const x = state.eclipseX + Math.sin(i * 2.4 + progress * 5) * 58;
        const y = HEIGHT * (1 - (progress * 2.2 + i / 16) % 1);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sin(i) * 8, y - 28);
        ctx.stroke();
      }
    } else {
      ctx.globalAlpha = 0.72 * (1 - progress);
      ctx.strokeStyle = '#ffe8a8';
      ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(state.player.x, state.player.y, 20 + ((progress + i * 0.19) % 1) * 880, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = '#c8b4ff';
      ctx.globalAlpha = 0.16 * (1 - progress);
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Eclipse Burst cut-in banner (first 1.1s)
    if (progress < 0.72) {
      const enter = Math.min(1, progress / 0.16);
      const exit = Math.max(0, (progress - 0.54) / 0.18);
      ctx.globalAlpha = (1 - exit) * 0.94;
      ctx.translate(-WIDTH * ((1 - enter) ** 3 + exit ** 2), 0);

      ctx.beginPath();
      ctx.rect(0, 456, WIDTH, 114);
      ctx.closePath();
      ctx.clip();

      const bg = ctx.createLinearGradient(0, 456, WIDTH, 570);
      bg.addColorStop(0, isEmber ? '#3a1014ee' : '#1b1438ee');
      bg.addColorStop(1, '#0b0a18cc');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 456, WIDTH, 114);

      const cutArt = state.artwork[loadout.portrait] || state.artwork[loadout.fallbackPortrait];
      if (cutArt) {
        const aspect = cutArt.width / cutArt.height;
        const h = 148, w = h * aspect;
        ctx.drawImage(cutArt, 14, 448, w, h);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = loadout.color;
      ctx.font = 'bold 24px "Yu Mincho", serif';
      ctx.shadowColor = '#070512';
      ctx.shadowBlur = 6;
      ctx.fillText(loadout.eclipseName, WIDTH - 20, 520);
      ctx.fillStyle = '#ece6f5';
      ctx.font = '12px "IBM Plex Mono", sans-serif';
      ctx.fillText(loadout.name + '  ECLIPSE BURST', WIDTH - 20, 544);
    }
    ctx.restore();
  }

  function drawBullets(state) {
    const beatScale = 1 + 0.11 * (state.beat?.beatPulse || 0);
    for (const pass of [0, 1]) {
      for (const b of state.bullets) {
        if (b.delay > 0 || (b.form === 'big') !== (pass === 0)) continue;
        const img = bulletSprite(b.form, b.color, b.phase);
        const f = FORMS[b.form];
        const birth = Math.min(1, b.t / 0.14);
        const scale = 0.5 * (1 + (1 - birth) * 1.3) * beatScale;
        const angle = f.dir ? b.a : f.spin ? b.t * 4.2 : 0;
        ctx.globalAlpha = 0.38 + 0.62 * birth;
        const c = Math.cos(angle) * scale, sn = Math.sin(angle) * scale;
        ctx.setTransform(
          c * viewScale, sn * viewScale, -sn * viewScale, c * viewScale,
          (b.x + state.shakeX) * viewScale, (b.y + state.shakeY) * viewScale
        );
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
      }
    }
    baseTransform(state.shakeX, state.shakeY);
    ctx.globalAlpha = 1;
  }

  function draw(state) {
    baseTransform(state.shakeX, state.shakeY);
    drawBackground(state);

    // Player shots (tinted by current Moon Phase)
    for (const shot of state.shots) {
      const isNew = shot.phase === 'new';
      if (shot.struck) {
        const r = shot.radius;
        polygon([[shot.x, shot.y - 26], [shot.x + r, shot.y], [shot.x, shot.y + 14], [shot.x - r, shot.y]], isNew ? '#c45cff' : '#ee7142');
        ctx.fillStyle = isNew ? '#f2dcff' : '#fff5b8';
        ctx.fillRect(shot.x - 1.8, shot.y - 18, 3.6, 26);
        continue;
      }
      if (shot.orb) {
        oval(shot.x, shot.y, 4.5, 9, isNew ? '#b86cff' : '#ff9a5a');
        oval(shot.x, shot.y, 2.2, 5, '#fff6cc');
        continue;
      }
      const thickness = 2.4 + (shot.damage || 1) * 1.7;
      ctx.fillStyle = isNew ? '#c29eff' : (shot.damage > 1.5 ? '#ffdfa0' : '#8bf8d1');
      ctx.fillRect(shot.x - thickness / 2, shot.y - 11, thickness, 20);
    }

    // Enemies
    for (const enemy of state.enemies) {
      if (enemy.kind === 'boss' || enemy.kind === 'mid') {
        const hoverY = Math.sin(enemy.age * 2.6) * 4.5;
        drawSonataRing(enemy, state);
        const final = enemy.kind === 'boss';
        ctx.save();
        if (enemy.hitFlash > 0) ctx.filter = 'brightness(1.75)';
        if (state.hiddenBoss) {
          if (!state.artwork.urone) {
            ctx.filter = (enemy.hitFlash > 0 ? 'brightness(1.5) ' : '') + 'hue-rotate(135deg) saturate(1.6)';
          }
          for (let i = 0; i < 6; i++) {
            const a = enemy.age * 1.5 + i * TAU / 6;
            drawNote(enemy.x + 58 * Math.cos(a), enemy.y + hoverY + 26 * Math.sin(a), a, '#ffb8df');
          }
        }
        const artKey = final
          ? (state.hiddenBoss && state.artwork.urone ? 'urone' : state.chapter.boss)
          : state.chapter.mid;
        drawCharacter(state.artwork, artKey, enemy.x, enemy.y + hoverY, final ? 112 : 90);
        ctx.restore();

        for (const [x, y, color] of (!state.warning && enemy.sats) || []) {
          const pulse = 1 + 0.16 * Math.sin(state.age * 8);
          ctx.globalAlpha = 0.9;
          ctx.drawImage(bulletSprite('big', color), x - 22.4 * pulse, y - 22.4 * pulse, 44.8 * pulse, 44.8 * pulse);
          ctx.globalAlpha = 1;
        }
      } else if (enemy.age >= 0) {
        ctx.save();
        if (enemy.hitFlash > 0) ctx.filter = 'brightness(1.9)';
        drawCharacter(state.artwork, enemy.kind, enemy.x, enemy.y, SPIRITS[enemy.kind].size);
        ctx.restore();
      }
    }

    // Drops (Coins, Power, StarBonus, and Eclipse Musical Notes!)
    for (const item of state.drops) {
      if (item.kind === 'note') {
        drawNote(item.x, item.y, Math.sin(state.age * 8 + item.x) * 0.25, item.color || '#ffe9a8');
      } else if (item.kind === 'starBonus') {
        ctx.save();
        ctx.shadowColor = '#ffd84a';
        ctx.shadowBlur = 8;
        drawCharacter(state.artwork, 'power', item.x, item.y, 22);
        ctx.restore();
      } else {
        drawCharacter(state.artwork, item.kind, item.x, item.y, item.kind === 'power' ? 26 : 21);
      }
    }

    // Player, Lunar Absorption Field & Phase-Driven Options
    const p = state.player;
    const beatPulse = state.beat?.beatPulse || 0;
    if (p.life > 0 && (p.invincible <= 0 || Math.floor(p.invincible * 13) % 2 === 0)) {
      const isFull = p.phase === 'full';
      // Moon Phase Absorption Aura (26px) + Beat Resonance Pulse Ring
      ctx.save();
      ctx.translate(p.x, p.y);
      const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      if (isFull) {
        auraGrad.addColorStop(0, 'rgba(255, 248, 220, 0.28)');
        auraGrad.addColorStop(0.75, 'rgba(255, 232, 165, 0.14)');
        auraGrad.addColorStop(1, 'rgba(255, 232, 165, 0)');
      } else {
        auraGrad.addColorStop(0, 'rgba(18, 8, 38, 0.55)');
        auraGrad.addColorStop(0.75, 'rgba(154, 108, 255, 0.24)');
        auraGrad.addColorStop(1, 'rgba(154, 108, 255, 0)');
      }
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, TAU);
      ctx.fill();

      // Solid lunar polarity ring (rotates gently)
      ctx.rotate(state.age * (isFull ? 1.4 : -1.4));
      ctx.strokeStyle = isFull ? 'rgba(255, 244, 200, 0.78)' : 'rgba(182, 138, 255, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash(isFull ? [] : [10, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer Beat Resonance Ring (flashes on BGM beat!)
      ctx.strokeStyle = `rgba(255, 234, 160, ${(0.18 + beatPulse * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.2 + beatPulse * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 30 + beatPulse * 6, 0, TAU);
      ctx.stroke();
      ctx.restore();

      const optCount = Math.min(3, Math.ceil(state.power / 3));
      const pLerp = p.phaseBlend || 0; // 0 = Full Moon (wide), 1 = New Moon (forward)
      for (let i = 1; i <= optCount; i++) {
        for (const side of [-1, 1]) {
          if (p.pilot === 'rabbit') {
            const wx = side * (22 + i * 14);
            const wy = i * 4;
            const nx = side * (12 + i * 7);
            const ny = -20 - i * 4;
            const ox = p.x + wx + (nx - wx) * pLerp;
            const oy = p.y + wy + (ny - wy) * pLerp + Math.sin(state.age * 7 + i) * 2;
            drawCharacter(state.artwork, 'cat', ox, oy, 20);
          } else {
            const wx = side * (24 + i * 11);
            const wy = -4 + i * 5;
            const nx = side * (10 + i * 5);
            const ny = -24 - i * 3;
            const ox = p.x + wx + (nx - wx) * pLerp;
            const oy = p.y + wy + (ny - wy) * pLerp + Math.sin(state.age * 9 + i) * 2.5;
            oval(ox, oy, 6, 8, isFull ? '#ff773899' : '#a864ffaa');
            oval(ox, oy, 3, 4.5, '#fff4bd');
          }
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y - 8);
      ctx.rotate(p.lean);
      if (p.flip) ctx.scale(-1, 1);
      drawCharacter(state.artwork, p.pilot === 'ember' ? 'ember_' + p.facing : p.facing, 0, 0, 66);
      ctx.restore();
    }

    drawBullets(state);

    // Precision hitbox dot (shown on Shift slow-move)
    if (p.life > 0 && p.focus) {
      const isFull = p.phase === 'full';
      oval(p.x, p.y, p.radius + 2.6, p.radius + 2.6, isFull ? '#2a2040' : '#f4e8ff');
      oval(p.x, p.y, p.radius + 0.8, p.radius + 0.8, isFull ? '#ffffff' : '#140826');
    }

    // Eclipse grace window ring on impending hit
    if (p.hitPending > 0) {
      const ratio = p.hitPending / 0.16;
      ctx.save();
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 + ratio * 52, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Sparks & Shockwave rings
    for (const spark of state.sparks) {
      if (spark.ring) {
        const prog = 1 - spark.time / spark.maxTime;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog) * 0.85;
        ctx.strokeStyle = spark.color;
        ctx.lineWidth = Math.max(1, 5 * (1 - prog));
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.r0 + prog * spark.r1, 0, TAU);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.globalAlpha = Math.min(1, spark.time * 2.2);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x, spark.y, spark.size || 3, spark.size || 3);
    }
    ctx.globalAlpha = 1;

    // Floating score / status popups
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.time * 1.6);
      ctx.font = 'bold 11px "IBM Plex Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.color || '#ffe8a8';
      ctx.shadowColor = '#080614';
      ctx.shadowBlur = 4;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    drawEclipseBurst(state);
    drawBossMarker(state);
    drawStageBanner(state);
    if (state.warning) showMovement(state);

    if (state.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = state.flash * 0.52;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }

  return { fitCanvas, draw };
}
