// 모션그래픽: 앱 화면 위에 풀스크린으로 덮어 보여주는 애니메이션 2종.
//   __dm.forest(data)  RandomForest 가 나무 N그루의 투표를 모아 평균내는 과정
//   __dm.report(data)  분석 결과 요약 (막대 → Scope 3 확장 → 한 줄 요약)
// 둘 다 즉시 반환하고(총 재생 시간(초) 반환), 재생은 requestAnimationFrame/CSS 로 진행된다.
// 숫자는 전부 Python 이 앱 화면(Plotly 데이터)에서 읽어 넘긴 실제 값이다.
(() => {
  const C = { bg: '#0d0d0d', sf: '#1a1a19', sf2: '#202220', ink: '#f0efec', ink2: '#c3c2b7', mut: '#898781',
              line: '#2c2c2a', blue: '#3987e5', orange: '#d95926', good: '#0ca30c', warn: '#fab219' };
  const FONT = '"Pretendard Variable", system-ui, sans-serif';
  const MONO = '"JetBrains Mono", monospace';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const mix = (a, b, t) => a + (b - a) * t;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lerpColor = (c1, c2, t) => { const a = hex(c1), b = hex(c2); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(',')})`; };

  let raf = 0;
  function layer() {
    cancelAnimationFrame(raf);
    const old = document.getElementById('dm-mo'); if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'dm-mo';
    el.style.cssText = `position:fixed;inset:0;z-index:2147483620;background:${C.bg};opacity:0;transition:opacity .6s ease;` +
      `font-family:${FONT};color:${C.ink}`;
    document.documentElement.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = '1'; }));
    return el;
  }

  window.__dm.motionHide = () => {
    const el = document.getElementById('dm-mo'); if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => { cancelAnimationFrame(raf); el.remove(); }, 700);
  };

  // ── RandomForest ───────────────────────────────────────────────────────────
  window.__dm.forest = (d) => {
    const el = layer();
    const cv = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1, W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr);

    const preds = d.preds, N = preds.length;
    const sorted = [...preds].sort((a, b) => a - b);
    const hi = sorted[Math.min(N - 1, Math.floor(N * 0.97))] * 1.05;
    const NB = 26;
    const bin = preds.map((p) => Math.min(NB - 1, Math.floor((p / hi) * NB)));
    const finalCounts = new Array(NB).fill(0); bin.forEach((b) => finalCounts[b]++);
    const maxCount = Math.max(...finalCounts) * 1.12;

    const T_IN = 0.5, T_V0 = 3.8, T_V1 = 9.2, T_MEAN = 9.8, T_NUM = 11.6, T_END = 15.0;
    const tv = (i) => T_V0 + (T_V1 - T_V0) * Math.pow(i / N, 0.75);

    const COLS = 20, ROWS = Math.ceil(N / COLS), CELL = 24;
    const FX = 400, FY = 195, FW = COLS * CELL, FH = ROWS * CELL;
    const HX = 935, HW = 425, HB = FY + FH + 8, HH = FH + 6;
    const meanX = HX + (Math.min(d.mean, hi) / hi) * HW;

    function tree(x, y, s, col) {
      g.fillStyle = col;
      g.fillRect(x - 1 * s, y + 2 * s, 2 * s, 5 * s);
      g.beginPath(); g.moveTo(x, y - 7 * s); g.lineTo(x + 5 * s, y + 3 * s); g.lineTo(x - 5 * s, y + 3 * s); g.closePath(); g.fill();
    }
    const text = (s, x, y, size, color, weight = 600, align = 'left', fam = FONT) => {
      g.font = `${weight} ${size}px ${fam}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
    };
    const fade = (t, t0, dur = 0.5) => clamp((t - t0) / dur);

    const start = performance.now();
    function frame(now) {
      const t = (now - start) / 1000;
      g.clearRect(0, 0, W, H);

      // 제목
      text('RandomForest 가 예측하는 과정', 80, 78, 34, C.ink, 800);
      text(d.subtitle || '', 80, 112, 17, C.mut, 500);

      // 입력 3개 + log1p
      d.inputs.forEach((inp, i) => {
        const a = easeOut(fade(t, T_IN + i * 0.5, 0.6));
        const x = 80 - (1 - a) * 40, y = 215 + i * 105;
        g.globalAlpha = a;
        g.fillStyle = C.sf; g.strokeStyle = i === 2 ? C.orange : C.line; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(x, y, 270, 82, 10); g.fill(); g.stroke();
        text(inp.label, x + 18, y + 30, 13, C.mut, 700, 'left', MONO);
        text(inp.value, x + 18, y + 62, 21, C.ink, 800, 'left', MONO);
        g.globalAlpha = 1;
      });
      const aLog = easeOut(fade(t, 2.3, 0.6));
      g.globalAlpha = aLog;
      g.fillStyle = 'rgba(57,135,229,.12)'; g.strokeStyle = C.blue; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(80, 530, 270, 52, 10); g.fill(); g.stroke();
      text('log(1+x) 로 변환', 215, 563, 17, C.blue, 700, 'center', MONO);
      g.globalAlpha = 1;

      // 입력 → 숲 연결선 + 흐르는 입자
      const aFlow = fade(t, 2.9, 0.8) * (1 - fade(t, T_V0 + 0.5, 1.0) * 0.7);
      if (aFlow > 0) {
        for (let i = 0; i < 3; i++) {
          const sx = 350, sy = 256 + i * 105, ex = FX - 14, ey = FY + FH / 2;
          g.globalAlpha = 0.35 * aFlow; g.strokeStyle = C.blue; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(sx, sy); g.bezierCurveTo(sx + 50, sy, ex - 50, ey, ex, ey); g.stroke();
          for (let k = 0; k < 4; k++) {
            const p = ((t * 0.55 + k / 4 + i * 0.13) % 1);
            const u = p, x = mix(sx, ex, u) , y = mix(sy, ey, easeInOut(u));
            g.globalAlpha = aFlow * Math.sin(p * Math.PI); g.fillStyle = C.blue;
            g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
          }
        }
        g.globalAlpha = 1;
      }

      // 숲
      const aForest = easeOut(fade(t, 2.6, 0.9));
      let votes = 0;
      for (let i = 0; i < N; i++) {
        const cx = FX + (i % COLS) * CELL + CELL / 2, cy = FY + Math.floor(i / COLS) * CELL + CELL / 2 + 4;
        const v = clamp((t - tv(i)) / 0.5);
        if (t >= tv(i)) votes++;
        const pulse = v > 0 && v < 1 ? 1 + 0.9 * Math.sin(v * Math.PI) : 1;
        let col = lerpColor('#3a3a37', C.blue, easeOut(v));
        const dim = t > T_MEAN ? 1 - 0.55 * easeOut(fade(t, T_MEAN, 0.6)) : 1;
        g.globalAlpha = aForest * dim * (v > 0 ? 1 : 0.8);
        if (v > 0 && v < 0.6) { g.shadowColor = C.blue; g.shadowBlur = 14; }
        tree(cx, cy, 1.15 * pulse, col);
        g.shadowBlur = 0;
      }
      g.globalAlpha = 1;
      text(`나무 ${N}그루 — 각자 독립적으로 예측`, FX, FY - 22, 15, C.ink2, 700);
      if (t > T_V0 - 0.3) text(`투표 ${Math.min(votes, N)} / ${N}`, FX + FW, FY - 22, 15, C.blue, 700, 'right', MONO);

      // 히스토그램
      const aHist = easeOut(fade(t, 3.0, 0.7));
      g.globalAlpha = aHist;
      g.strokeStyle = C.line; g.lineWidth = 1;
      g.beginPath(); g.moveTo(HX, HB); g.lineTo(HX + HW, HB); g.stroke();
      text('나무들의 예측값 분포', HX, FY - 22, 15, C.ink2, 700);
      const counts = new Array(NB).fill(0);
      for (let i = 0; i < N; i++) counts[bin[i]] += easeOut(clamp((t - tv(i)) / 0.45));
      const bw = HW / NB;
      for (let b = 0; b < NB; b++) {
        const h = (counts[b] / maxCount) * HH;
        g.fillStyle = C.blue; g.globalAlpha = aHist * 0.9;
        g.fillRect(HX + b * bw + 1.5, HB - h, bw - 3, h);
      }
      g.globalAlpha = aHist;
      [0, 0.5, 1].forEach((f) => text((hi * f / 1e6).toFixed(1) + 'M', HX + f * HW, HB + 20, 12, C.mut, 600, f === 0 ? 'left' : f === 1 ? 'right' : 'center', MONO));
      g.globalAlpha = 1;

      // 평균선
      const aMean = easeInOut(fade(t, T_MEAN, 1.1));
      if (aMean > 0) {
        const x = mix(HX, meanX, aMean);
        g.strokeStyle = C.orange; g.lineWidth = 2.5; g.setLineDash([7, 5]);
        g.beginPath(); g.moveTo(x, HB + 4); g.lineTo(x, HB - HH - 8); g.stroke(); g.setLineDash([]);
        g.fillStyle = C.orange; g.beginPath(); g.arc(x, HB - HH - 8, 5, 0, 7); g.fill();
        if (aMean > 0.95) text('평균', x, HB - HH - 20, 15, C.orange, 800, 'center');
      }

      // 결과 숫자
      const aNum = easeOut(fade(t, T_NUM, 0.8));
      if (aNum > 0) {
        const cur = d.mean * easeOut(clamp((t - T_NUM) / 1.4));
        g.globalAlpha = aNum;
        g.fillStyle = 'rgba(57,135,229,.10)'; g.strokeStyle = C.blue; g.lineWidth = 2;
        g.beginPath(); g.roundRect(FX, 628, HX + HW - FX, 96, 14); g.fill(); g.stroke();
        text('expm1 역변환 → 회귀모델 최종 추정치', FX + 28, 664, 15, C.ink2, 700);
        text(fmt(cur) + ' ' + (d.unit || 'tCO2eq'), FX + 28, 705, 38, C.blue, 800, 'left', MONO);
        if (d.std) text('± ' + fmt(d.std), HX + HW - 28, 705, 22, C.mut, 700, 'right', MONO);
        g.globalAlpha = 1;
      }

      // 단계 안내
      const stage = t < 3.6 ? '① 입력 3개를 log(1+x)로 변환해 모든 나무에 전달' : t < T_MEAN ? '② 나무 한 그루 한 그루가 각자 예측값에 투표' : '③ 모든 예측값을 평균내고 원래 단위로 복원';
      text(stage, 80, 772, 20, C.ink2, 700);

      if (t < T_END) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return T_END;
  };

  // ── 분석 결과 요약 ─────────────────────────────────────────────────────────
  window.__dm.report = (d) => {
    const el = layer();
    el.innerHTML = `
      <style>
        #dm-mo .h1{position:absolute;left:80px;top:48px;font-size:34px;font-weight:800;letter-spacing:-.02em}
        #dm-mo .sub{position:absolute;left:80px;top:98px;font-size:17px;color:${C.mut};font-weight:500}
        #dm-mo .sec{position:absolute;opacity:0;transform:translateY(14px);transition:opacity .7s ease,transform .7s ease}
        #dm-mo .sec.on{opacity:1;transform:none}
        #dm-mo .lab{font:700 13px ${MONO};color:${C.mut};letter-spacing:.08em;margin-bottom:16px}
        #dm-mo .row{display:flex;align-items:center;gap:16px;margin-bottom:18px}
        #dm-mo .row .n{width:150px;text-align:right;font-weight:700;font-size:18px;color:${C.ink2}}
        #dm-mo .trk{flex:1;height:40px;background:${C.sf};border-radius:8px;position:relative;overflow:hidden}
        #dm-mo .bar{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:8px}
        #dm-mo .row .v{width:190px;font:800 20px ${MONO}}
        #dm-mo .pill{display:inline-block;margin-top:6px;padding:8px 16px;border-radius:8px;font:700 16px ${MONO}}
        #dm-mo .eq{display:flex;height:64px;border-radius:12px;overflow:hidden;background:${C.sf}}
        #dm-mo .eq div{display:flex;align-items:center;justify-content:center;font:800 17px ${MONO};width:0;white-space:nowrap;overflow:hidden}
        #dm-mo .big{font:800 44px ${MONO};margin-top:18px}
        #dm-mo .w{display:inline-block;opacity:0;transform:translateY(10px);transition:opacity .5s ease,transform .5s ease;margin-right:.28em}
        #dm-mo .w.on{opacity:1;transform:none}
      </style>
      <div class="h1">분석 결과 요약</div><div class="sub"></div>
      <div class="sec" id="mA" style="left:80px;top:160px;width:740px"><div class="lab">SCOPE 1+2 · 세 가지 방법 비교</div><div id="rows"></div><div id="pill"></div></div>
      <div class="sec" id="mB" style="left:880px;top:160px;width:480px">
        <div class="lab">SCOPE 3 · CDP 배율 ×3 로 확장</div>
        <div class="eq"><div id="e1" style="background:${C.blue};color:#fff">Scope 1+2</div><div id="e2" style="background:${C.orange};color:#fff">Scope 3 (추정)</div></div>
        <div style="display:flex;justify-content:space-between;margin-top:14px;font:700 15px ${MONO};color:${C.ink2}"><span id="n1"></span><span id="n2"></span></div>
        <div style="margin-top:28px;font:700 13px ${MONO};color:${C.mut};letter-spacing:.08em">총 배출량 (Scope 1+2+3)</div>
        <div class="big" id="tot">0</div>
      </div>
      <div class="sec" id="mC" style="left:80px;top:520px;width:1280px">
        <div class="lab">AI 리포트 · 한 줄 요약</div>
        <div id="sum" style="font-size:30px;line-height:1.55;font-weight:700;color:${C.ink}"></div>
      </div>`;
    el.querySelector('.sub').textContent = d.subtitle || '';
    const $ = (s) => el.querySelector(s);
    const on = (id, ms) => setTimeout(() => $(id).classList.add('on'), ms);

    // A) 막대 3개
    const maxV = Math.max(...d.bars.map((b) => b.value));
    d.bars.forEach((b) => {
      const r = document.createElement('div'); r.className = 'row';
      r.innerHTML = `<div class="n">${b.label}</div><div class="trk"><div class="bar" style="background:${b.color}"></div></div><div class="v" style="color:${b.color}">0</div>`;
      $('#rows').appendChild(r); b._el = r;
    });
    on('#mA', 400);
    const countUp = (node, to, ms, delay, suffix = '') => setTimeout(() => {
      const s = performance.now();
      const step = (now) => { const u = easeOut(clamp((now - s) / ms)); node.textContent = fmt(to * u) + suffix; if (u < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, delay);
    d.bars.forEach((b, i) => {
      const bar = b._el.querySelector('.bar');
      setTimeout(() => { bar.style.transition = 'width 1.4s cubic-bezier(.2,.8,.2,1)'; bar.style.width = (b.value / maxV * 100) + '%'; }, 1000 + i * 450);
      countUp(b._el.querySelector('.v'), b.value, 1400, 1000 + i * 450);
    });
    setTimeout(() => {
      const ok = d.typical;
      $('#pill').innerHTML = `<span class="pill" style="background:${ok ? 'rgba(12,163,12,.16)' : 'rgba(250,178,25,.16)'};color:${ok ? '#5fd65f' : C.warn}">${d.verdict}</span>`;
    }, 3600);

    // B) Scope 3 확장
    on('#mB', 4400);
    const s12 = d.scope12, s3 = d.scope3, tot = s12 + s3;
    setTimeout(() => {
      const e1 = $('#e1'), e2 = $('#e2');
      e1.style.transition = e2.style.transition = 'width 1.5s cubic-bezier(.2,.8,.2,1)';
      e1.style.width = (s12 / tot * 100) + '%'; e2.style.width = (s3 / tot * 100) + '%';
    }, 5000);
    countUp($('#n1'), s12, 1500, 5000, ' t'); countUp($('#n2'), s3, 1500, 5000, ' t');
    countUp($('#tot'), tot, 1900, 5400, ' tCO2eq');

    // C) 한 줄 요약 (단어 단위 등장)
    on('#mC', 8200);
    const words = (d.summary || '').split(/\s+/).filter(Boolean);
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.textContent = w; $('#sum').appendChild(s);
      setTimeout(() => s.classList.add('on'), 8700 + i * 110);
    });
    return 8.7 + words.length * 0.11 + 2.6;
  };
})();
