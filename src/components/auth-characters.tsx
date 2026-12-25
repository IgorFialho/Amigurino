"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Bichinhos de crochê da tela de entrar/criar conta — cada um com sua personalidade:
 *  · Coelho (curioso): estica e entorta as orelhas para o texto; na senha vira de costas;
 *    com "mostrar senha" espia piscando um olho; no erro as orelhas murcham.
 *  · Gatinho (tímido): balança o rabo; na senha tapa os olhos com as patinhas; com a senha
 *    visível abaixa uma patinha para espiar; no erro deita as orelhas.
 *  · Pintinho (agitado): pula a cada tecla e abre o bico; na senha se esconde afundando;
 *    no erro balança a cabeça e o topete cai.
 *  · Ovelha (calma): respira devagar e cochila se ninguém mexe; acorda quando alguém digita;
 *    na senha fecha os olhos corada; no erro cai uma lagriminha.
 * Os formulários avisam erro/sucesso pelo evento "amg-auth"; campos de senha levam data-secret="true".
 */

type Mood = "idle" | "watch" | "shy" | "peek" | "error" | "happy";
export type AuthSignal = { type: "error" } | { type: "success" };

export function signalAuth(detail: AuthSignal) {
  window.dispatchEvent(new CustomEvent<AuthSignal>("amg-auth", { detail }));
}

const W = 420;
const H = 300;
const PLUM = "#2a1736";
const BLUSH = "#f694c1";
const LILAC = "#cf9cf2";
const PINK = "#f694c1";
const PINK_DARK = "#f06fa9";
const BUTTER = "#ede7b1";
const WOOL = "#f5ead8"; // lã bege bem clarinha
const ORANGE = "#f4a259";

type MouthName = "smile" | "neutral" | "sad" | "o" | "wavy" | "sly" | "grin";
const mouthPath = (m: MouthName, y: number) =>
  ({
    smile: `M-9 ${y - 2} Q0 ${y + 7} 9 ${y - 2}`,
    grin: `M-11 ${y - 3} Q0 ${y + 11} 11 ${y - 3} Z`,
    neutral: `M-7 ${y} L7 ${y}`,
    sad: `M-8 ${y + 4} Q0 ${y - 4} 8 ${y + 4}`,
    o: `M-3.5 ${y} a3.5 4.5 0 1 0 7 0 a3.5 4.5 0 1 0 -7 0`,
    wavy: `M-10 ${y} q2.5 -4 5 0 t5 0 t5 0 t5 0`,
    sly: `M-8 ${y + 1} Q2 ${y + 5} 9 ${y - 4}`,
  })[m];

// boca de cada um por humor (o pintinho tem bico)
const MOUTH: Record<"bunny" | "cat" | "sheep", Record<Mood | "sleepy", MouthName>> = {
  bunny: { idle: "smile", watch: "o", shy: "neutral", peek: "sly", error: "sad", happy: "grin", sleepy: "smile" },
  cat: { idle: "neutral", watch: "smile", shy: "wavy", peek: "wavy", error: "wavy", happy: "grin", sleepy: "neutral" },
  sheep: { idle: "smile", watch: "smile", shy: "smile", peek: "neutral", error: "sad", happy: "grin", sleepy: "o" },
};

const BUNNY = { cx: 150, face: [150, 128] as const, mouthY: 18 };
const CAT = { cx: 245, face: [245, 188] as const, mouthY: 17 };
const CHICK = { cx: 333, face: [333, 222] as const };
const SHEEP = { cx: 105, face: [105, 248] as const, mouthY: 16 };

/** contorno de lã da ovelha: meio círculo feito de "nuvenzinhas" */
function woolPath(cx: number, cy: number, r: number, bumps: number) {
  let d = `M${cx - r} ${cy + 40} L${cx - r} ${cy}`;
  for (let i = 1; i <= bumps; i++) {
    const a = Math.PI - (Math.PI * i) / bumps;
    const chord = 2 * r * Math.sin(Math.PI / bumps / 2);
    d += ` A${(chord * 0.62).toFixed(1)} ${(chord * 0.62).toFixed(1)} 0 0 1 ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
  }
  return d + ` L${cx + r} ${cy + 40} Z`;
}

/** pompom: círculo inteiro com a borda em ondinhas de nuvem */
function cloudPath(cx: number, cy: number, r: number, bumps: number) {
  const pt = (i: number) => {
    const a = (Math.PI * 2 * i) / bumps - Math.PI / 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const br = (r * Math.sin(Math.PI / bumps) * 1.05).toFixed(1);
  const [x0, y0] = pt(0);
  let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 1; i <= bumps; i++) {
    const [x, y] = pt(i);
    d += ` A${br} ${br} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + " Z";
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const f = (n: number) => n.toFixed(2);

export function AuthCharacters({ className = "" }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  // ids únicos por cópia (computador e celular convivem na página; uma delas fica escondida)
  const uid = "amg" + useId().replace(/[^a-zA-Z0-9_-]/g, "") + "-";

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = <T extends Element = SVGGElement>(s: string) => el.querySelector<T>(`[data-a="${s}"]`)!;
    const $$ = <T extends Element = SVGGElement>(s: string) => [...el.querySelectorAll<T>(`[data-a="${s}"]`)];

    const node = {
      bunny: $("bunny"), bunnyFace: $("bunny-face"), bunnyEarL: $("bunny-ear-l"), bunnyEarR: $("bunny-ear-r"),
      bunnyEyeL: $("bunny-eye-l"), bunnyEyeR: $("bunny-eye-r"), bunnyPupils: $$("bunny-pupil"), bunnyTail: $("bunny-tail"),
      bunnyMouth: $<SVGPathElement>("bunny-mouth"), bunnyBrows: $("bunny-brows"),
      cat: $("cat"), catFace: $("cat-face"), catEarL: $("cat-ear-l"), catEarR: $("cat-ear-r"), catEyes: $("cat-eyes"),
      catPupils: $$("cat-pupil"), catPawL: $("cat-paw-l"), catPawR: $("cat-paw-r"), catTail: $("cat-tail"),
      catMouth: $<SVGPathElement>("cat-mouth"), catBrows: $("cat-brows"),
      chick: $("chick"), chickFace: $("chick-face"), chickEyes: $("chick-eyes"), chickPupils: $$("chick-pupil"),
      chickBeak: $("chick-beak"), chickTuft: $("chick-tuft"), chickBrows: $("chick-brows"),
      sheep: $("sheep"), sheepFace: $("sheep-face"), sheepEyes: $("sheep-eyes"), sheepPupils: $$("sheep-pupil"),
      sheepMouth: $<SVGPathElement>("sheep-mouth"), sheepCheeks: $("sheep-cheeks"), sheepTear: $("sheep-tear"),
      sheepZ: $<SVGTextElement>("sheep-z"), sheepBrows: $("sheep-brows"),
    };

    // ---------- estado ----------
    let pointer: { x: number; y: number; t: number } | null = null;
    let flash: { mood: "error" | "happy"; at: number; until: number } | null = null;
    let lastActivity = performance.now();
    let hopAt = -1e9; // pintinho: último pulinho
    let twitchAt = -1e9; // coelho: última mexida de orelha
    let lastMouths = "";
    // valores suavizados
    const s = {
      bunny: { lean: 0, sy: 1, fx: 0, fy: 0, earL: 0, earR: 0, face: 1, tail: 0 },
      cat: { lean: 0, fx: 0, fy: 0, pawL: 150, pawR: 150, ears: 0 },
      chick: { lean: 0, fx: 0, fy: 0, sink: 0, tuft: 0 },
      sheep: { lean: 0, fx: 0, fy: 0, eyes: 1, blush: 0.85, tear: 0, z: 0 },
      pupils: [0, 0, 0, 0].map(() => ({ x: 0, y: 0 })),
    };
    const blinks = [0, 1, 2, 3].map(() => ({ next: performance.now() + 1200 + Math.random() * 4000, until: 0 }));
    const canvas = document.createElement("canvas").getContext("2d");

    const isSecret = (n: Element | null): n is HTMLInputElement => n instanceof HTMLInputElement && n.dataset.secret === "true";
    const isTextInput = (n: Element | null): n is HTMLInputElement | HTMLTextAreaElement =>
      (n instanceof HTMLInputElement && !["checkbox", "radio", "submit", "button", "hidden"].includes(n.type)) || n instanceof HTMLTextAreaElement;

    function caretPoint(input: HTMLInputElement | HTMLTextAreaElement) {
      const r = input.getBoundingClientRect();
      const cs = getComputedStyle(input);
      let w = 0;
      if (canvas) {
        canvas.font = cs.font;
        w = canvas.measureText(input.type === "password" ? "•".repeat(input.value.length) : input.value).width;
      }
      const pad = parseFloat(cs.paddingLeft) || 0;
      return { x: r.left + Math.min(pad + w, r.width - pad), y: r.top + r.height / 2 };
    }
    function toSvg(p: { x: number; y: number }) {
      const r = el!.getBoundingClientRect();
      const scale = Math.min(r.width / W, r.height / H);
      return { x: (p.x - (r.left + (r.width - W * scale) / 2)) / scale, y: (p.y - (r.top + (r.height - H * scale))) / scale };
    }
    function moodNow(now: number): Mood {
      if (flash && now < flash.until) return flash.mood;
      const a = document.activeElement;
      if (isSecret(a)) return a.type === "text" ? "peek" : "shy";
      if (isTextInput(a)) return "watch";
      return "idle";
    }
    /** direção do olhar (−1..1) de um rosto para um ponto */
    function look(from: readonly [number, number], to: { x: number; y: number }) {
      const dx = to.x - from[0];
      const dy = to.y - from[1];
      const d = Math.hypot(dx, dy) || 1;
      const k = clamp(d / 60, 0, 1);
      return { x: (dx / d) * k, y: (dy / d) * k };
    }

    // ---------- eventos ----------
    const onPointer = (e: PointerEvent) => {
      lastActivity = performance.now();
      if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY, t: lastActivity };
    };
    const onInput = (e: Event) => {
      lastActivity = performance.now();
      if (isTextInput(e.target as Element) && !isSecret(e.target as Element)) {
        hopAt = lastActivity;
        if (Math.random() < 0.5) twitchAt = lastActivity;
      }
    };
    const onFocus = () => (lastActivity = performance.now());
    const onSignal = (e: Event) => {
      const d = (e as CustomEvent<AuthSignal>).detail;
      const now = performance.now();
      flash = { mood: d.type === "error" ? "error" : "happy", at: now, until: now + (d.type === "error" ? 2800 : 2200) };
      lastActivity = now;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("input", onInput, true);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("amg-auth", onSignal);

    // ---------- animação ----------
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!el.getClientRects().length) return;

      const mood = moodNow(now);
      const sleepy = mood === "idle" && now - lastActivity > 6000;
      const active = document.activeElement;
      const focusPoint = isTextInput(active) ? toSvg(caretPoint(active)) : null;
      const recentPointer = pointer && now - pointer.t < 6000 ? toSvg(pointer) : null;
      const formSide = focusPoint ?? recentPointer ?? { x: W + 200, y: H * 0.45 };
      const drift = { x: W / 2 + Math.sin(now / 2400) * 120, y: H * 0.35 + Math.cos(now / 3100) * 40 };
      const idleTarget = recentPointer ?? drift;
      const away = { x: formSide.x > W / 2 ? -W : W * 2, y: -40 };
      const awayDir = away.x < 0 ? -1 : 1;
      const tFlash = flash ? now - flash.at : 1e9;
      const shaking = !reduce && mood === "error" && tFlash < 600;
      const ease = mood === "error" || mood === "happy" ? 0.2 : 0.12;
      const lerp = (a: number, b: number, k = ease) => a + (b - a) * k;
      const m = reduce ? 0 : 1; // sem movimento corporal para quem prefere

      // bocas (só quando muda)
      const mk = sleepy ? "sleepy" : mood;
      if (mk !== lastMouths) {
        node.bunnyMouth.setAttribute("d", mouthPath(MOUTH.bunny[mk], BUNNY.mouthY));
        node.catMouth.setAttribute("d", mouthPath(MOUTH.cat[mk], CAT.mouthY));
        node.sheepMouth.setAttribute("d", mouthPath(MOUTH.sheep[mk], SHEEP.mouthY));
        for (const [p, name] of [[node.bunnyMouth, MOUTH.bunny[mk]], [node.catMouth, MOUTH.cat[mk]], [node.sheepMouth, MOUTH.sheep[mk]]] as const)
          p.setAttribute("fill", name === "o" || name === "grin" ? PLUM : "none");
        for (const b of [node.bunnyBrows, node.catBrows, node.chickBrows, node.sheepBrows]) b.style.opacity = mood === "error" ? "1" : "0";
        lastMouths = mk;
      }

      const blinking = blinks.map((b) => {
        if (now > b.next) {
          b.until = now + 130;
          b.next = now + 2200 + Math.random() * 4200;
        }
        return now < b.until;
      });
      const happyBounce = (i: number) => (mood === "happy" && !reduce ? Math.abs(Math.sin(tFlash / 140 + i * 0.9)) * 10 * clamp((2200 - tFlash) / 600, 0, 1) : 0);

      /* ===== COELHO — curioso ===== */
      {
        const b = s.bunny;
        let target = idleTarget, lean = clamp((idleTarget.x - BUNNY.cx) / 320, -1, 1) * 4, sy = 1;
        let earL = 0, earR = 0, face = 1, tail = 0;
        if (mood === "watch") {
          target = focusPoint ?? formSide;
          const dir = clamp((target.x - BUNNY.cx) / 220, -1, 1);
          lean = dir * 13; sy = 1.1; earL = dir * 14 + 6; earR = dir * 14 - 6; // orelhas em pé, viradas para o texto
        } else if (mood === "shy") {
          target = away; lean = awayDir * 7; face = 0; tail = 1; earL = awayDir * 18; earR = awayDir * 18; // de costas
        } else if (mood === "peek") {
          target = focusPoint ?? formSide;
          lean = clamp((target.x - BUNNY.cx) / 200, -1, 1) * 15; sy = 1.08; earL = -22; earR = 22; // orelhas baixas, disfarçando
        } else if (mood === "error") {
          target = { x: formSide.x, y: H + 100 }; lean = -2; sy = 0.95; earL = -48; earR = 48; // orelhas murchas
        } else if (mood === "happy") {
          target = { x: BUNNY.cx, y: 200 }; earL = Math.sin(now / 90) * 14; earR = -Math.sin(now / 90) * 14;
        }
        // mexidinha de orelha ao digitar / de vez em quando
        const tw = now - twitchAt;
        if (tw < 220) earR += Math.sin((tw / 220) * Math.PI) * 16;
        const lk = look(BUNNY.face, target);
        b.lean = lerp(b.lean, lean * m); b.sy = lerp(b.sy, m ? sy : 1);
        b.fx = lerp(b.fx, lk.x * 11); b.fy = lerp(b.fy, lk.y * 7);
        b.earL = lerp(b.earL, earL * m, 0.18); b.earR = lerp(b.earR, earR * m, 0.18);
        b.face = lerp(b.face, face, 0.25); b.tail = lerp(b.tail, tail, 0.25);
        const shake = shaking ? Math.sin(now / 28) * 4 : 0;
        node.bunny.setAttribute("transform", `translate(${f(BUNNY.cx + shake)} ${f(H - happyBounce(0))}) skewX(${f(b.lean)}) scale(1 ${f(b.sy)}) translate(${-BUNNY.cx} ${-H})`);
        node.bunnyEarL.setAttribute("transform", `rotate(${f(-9 + b.earL)} 125 88)`);
        node.bunnyEarR.setAttribute("transform", `rotate(${f(9 + b.earR)} 175 88)`);
        node.bunnyFace.setAttribute("transform", `translate(${f(BUNNY.face[0] + b.fx)} ${f(BUNNY.face[1] + b.fy)})`);
        node.bunnyFace.style.opacity = f(b.face);
        node.bunnyTail.style.opacity = f(b.tail);
        const closed = blinking[0] ? 0.12 : 1;
        node.bunnyEyeL.setAttribute("transform", `scale(1 ${mood === "peek" ? 0.12 : mood === "happy" ? 0.55 : closed})`); // espia com um olho
        node.bunnyEyeR.setAttribute("transform", `scale(1 ${mood === "happy" ? 0.55 : closed})`);
        s.pupils[0] = { x: lerp(s.pupils[0].x, lk.x * 3.2, 0.25), y: lerp(s.pupils[0].y, lk.y * 3, 0.25) };
        node.bunnyPupils.forEach((p) => p.setAttribute("transform", `translate(${f(s.pupils[0].x)} ${f(s.pupils[0].y)})`));
      }

      /* ===== GATINHO — tímido ===== */
      {
        const c = s.cat;
        let target = idleTarget, lean = clamp((idleTarget.x - CAT.cx) / 320, -1, 1) * 5;
        let pawL = 150, pawR = 150, ears = 0, tailSpeed = 520, tailAmp = 10;
        if (mood === "watch") {
          target = focusPoint ?? formSide; lean = clamp((target.x - CAT.cx) / 260, -1, 1) * 8; tailSpeed = 160; tailAmp = 16;
        } else if (mood === "shy") {
          target = away; lean = awayDir * 4; pawL = 0; pawR = 0; ears = 1; tailAmp = 4; // tapa os olhos
        } else if (mood === "peek") {
          target = focusPoint ?? formSide; pawL = 24; pawR = 0; ears = 0.6; tailSpeed = 240; // abaixa uma patinha
        } else if (mood === "error") {
          target = { x: formSide.x, y: H + 100 }; ears = 1.4; tailAmp = 2;
        } else if (mood === "happy") {
          target = { x: CAT.cx, y: 230 }; tailSpeed = 110; tailAmp = 20;
        }
        const lk = look(CAT.face, target);
        c.lean = lerp(c.lean, lean * m); c.fx = lerp(c.fx, lk.x * 10); c.fy = lerp(c.fy, lk.y * 6);
        c.pawL = lerp(c.pawL, pawL, 0.2); c.pawR = lerp(c.pawR, pawR, 0.2); c.ears = lerp(c.ears, ears, 0.18);
        const shake = shaking ? Math.sin(now / 28 + 1) * 4 : 0;
        node.cat.setAttribute("transform", `translate(${f(CAT.cx + shake)} ${f(H - happyBounce(1))}) skewX(${f(c.lean)}) translate(${-CAT.cx} ${-H})`);
        node.catFace.setAttribute("transform", `translate(${f(CAT.face[0] + c.fx)} ${f(CAT.face[1] + c.fy)})`);
        node.catPawL.setAttribute("transform", `translate(-15 ${f(c.pawL)})`);
        node.catPawR.setAttribute("transform", `translate(15 ${f(c.pawR)})`);
        node.catEarL.setAttribute("transform", `rotate(${f(-c.ears * 28 * m)} 221 150)`); // orelhas deitam
        node.catEarR.setAttribute("transform", `rotate(${f(c.ears * 28 * m)} 269 150)`);
        node.catTail.setAttribute("transform", `rotate(${f(m * Math.sin(now / tailSpeed) * tailAmp)} 207 250)`);
        node.catEyes.setAttribute("transform", `scale(1 ${blinking[1] ? 0.12 : mood === "happy" ? 0.55 : 1})`);
        s.pupils[1] = { x: lerp(s.pupils[1].x, lk.x * 3, 0.25), y: lerp(s.pupils[1].y, lk.y * 3, 0.25) };
        node.catPupils.forEach((p) => p.setAttribute("transform", `translate(${f(s.pupils[1].x)} ${f(s.pupils[1].y)})`));
      }

      /* ===== PINTINHO — agitado ===== */
      {
        const k = s.chick;
        let target = idleTarget, lean = clamp((idleTarget.x - CHICK.cx) / 320, -1, 1) * 5, sink = 0, tuft = 0, rot = 0, beak = 0;
        if (mood === "watch") {
          target = focusPoint ?? formSide; lean = clamp((target.x - CHICK.cx) / 260, -1, 1) * 9;
        } else if (mood === "shy") {
          target = away; sink = 62; // se esconde
        } else if (mood === "peek") {
          target = focusPoint ?? formSide; sink = 24; // olhinhos por cima da casca
        } else if (mood === "error") {
          target = { x: formSide.x, y: H + 100 }; tuft = 1;
          if (tFlash < 900 && !reduce) rot = Math.sin(tFlash / 55) * 7 * (1 - tFlash / 900); // "não, não"
        } else if (mood === "happy") {
          target = { x: CHICK.cx, y: 250 }; beak = 1;
        }
        // pulinho + "piu" a cada tecla
        const hop = now - hopAt;
        const hopLift = hop < 260 && !reduce ? Math.sin((hop / 260) * Math.PI) * 13 : 0;
        if (hop < 160) beak = 1;
        const lk = look(CHICK.face, target);
        k.lean = lerp(k.lean, lean * m); k.fx = lerp(k.fx, lk.x * 10); k.fy = lerp(k.fy, lk.y * 6);
        k.sink = lerp(k.sink, sink * m, 0.15); k.tuft = lerp(k.tuft, tuft, 0.15);
        const lift = hopLift + happyBounce(2) - k.sink;
        node.chick.setAttribute("transform", `translate(${f(CHICK.cx)} ${f(H - lift)}) rotate(${f(rot)}) skewX(${f(k.lean)}) translate(${-CHICK.cx} ${-H})`);
        node.chickFace.setAttribute("transform", `translate(${f(CHICK.face[0] + k.fx)} ${f(CHICK.face[1] + k.fy)})`);
        node.chickBeak.setAttribute("transform", `translate(0 ${beak ? 4 : 0})`);
        node.chickTuft.setAttribute("transform", `rotate(${f(k.tuft * 70)} 333 170)`); // topete cai
        node.chickEyes.setAttribute("transform", `scale(1 ${blinking[2] ? 0.12 : mood === "happy" ? 0.55 : 1})`);
        s.pupils[2] = { x: lerp(s.pupils[2].x, lk.x * 3, 0.25), y: lerp(s.pupils[2].y, lk.y * 3, 0.25) };
        node.chickPupils.forEach((p) => p.setAttribute("transform", `translate(${f(s.pupils[2].x)} ${f(s.pupils[2].y)})`));
      }

      /* ===== OVELHA — calma ===== */
      {
        const o = s.sheep;
        let target = idleTarget, lean = clamp((idleTarget.x - SHEEP.cx) / 320, -1, 1) * 3, eyes = 1, blush = 0.85, tear = 0, z = 0, faceMul = 1;
        if (sleepy) {
          target = { x: SHEEP.cx, y: 320 }; eyes = 0.12; z = 1;
        } else if (mood === "watch") {
          target = focusPoint ?? formSide; faceMul = 1.5; lean = clamp((target.x - SHEEP.cx) / 260, -1, 1) * 4;
        } else if (mood === "shy" || mood === "peek") {
          target = { x: SHEEP.cx, y: 320 }; eyes = 0.12; blush = 1; // olhos fechados, corada
        } else if (mood === "error") {
          target = { x: formSide.x, y: H + 100 }; tear = 1;
        } else if (mood === "happy") {
          target = { x: SHEEP.cx, y: 260 };
        }
        const lk = look(SHEEP.face, target);
        o.lean = lerp(o.lean, lean * m); o.fx = lerp(o.fx, lk.x * 12 * faceMul); o.fy = lerp(o.fy, lk.y * 6);
        o.eyes = lerp(o.eyes, eyes, 0.12); o.blush = lerp(o.blush, blush, 0.1); o.tear = lerp(o.tear, tear, 0.1); o.z = lerp(o.z, z, 0.05);
        const breathe = m ? 1 + Math.sin(now / 900) * (sleepy ? 0.025 : 0.012) : 1;
        const shake = shaking ? Math.sin(now / 28 + 3) * 3 : 0;
        node.sheep.setAttribute("transform", `translate(${f(SHEEP.cx + shake)} ${f(H - happyBounce(3))}) skewX(${f(o.lean)}) scale(${f(mood === "happy" ? 1.03 : 1)} ${f(breathe)}) translate(${-SHEEP.cx} ${-H})`);
        node.sheepFace.setAttribute("transform", `translate(${f(SHEEP.face[0] + o.fx)} ${f(SHEEP.face[1] + o.fy)})`);
        node.sheepEyes.setAttribute("transform", `scale(1 ${f(blinking[3] ? 0.12 : mood === "happy" ? 0.55 : o.eyes)})`);
        node.sheepCheeks.style.opacity = f(o.blush);
        node.sheepCheeks.setAttribute("transform", `scale(${f(0.9 + o.blush * 0.25)})`);
        node.sheepTear.style.opacity = f(o.tear);
        node.sheepTear.setAttribute("transform", `translate(0 ${f(((now / 18) % 14) * o.tear)})`);
        node.sheepZ.style.opacity = f(o.z * (0.55 + Math.sin(now / 500) * 0.45));
        node.sheepZ.setAttribute("transform", `translate(${f(Math.sin(now / 700) * 4)} ${f(-((now / 60) % 18))})`);
        s.pupils[3] = { x: lerp(s.pupils[3].x, lk.x * 3, 0.25), y: lerp(s.pupils[3].y, lk.y * 3, 0.25) };
        node.sheepPupils.forEach((p) => p.setAttribute("transform", `translate(${f(s.pupils[3].x)} ${f(s.pupils[3].y)})`));
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("amg-auth", onSignal);
    };
  }, []);

  const stroke = { stroke: PLUM, strokeWidth: 4, strokeLinejoin: "round" as const };
  const line = { stroke: PLUM, strokeWidth: 3, strokeLinecap: "round" as const };
  const mouth = { fill: "none", stroke: PLUM, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const fade = { transition: "opacity .2s" };

  /** olho de segurança de amigurumi: preto brilhante com reflexo */
  const safetyEye = (x: number, r: number) => (
    <>
      <circle cx={x} cy={0} r={r} fill={PLUM} />
      <circle cx={x - r * 0.35} cy={-r * 0.38} r={r * 0.32} fill="#fff" />
      <circle cx={x + r * 0.35} cy={r * 0.3} r={r * 0.13} fill="#fff" opacity="0.8" />
    </>
  );
  /** bochecha de feltro com pesponto */
  const cheek = (x: number, y: number, rx: number, ry: number) => (
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={BLUSH} stroke="#e34b8e" strokeWidth="1.2" strokeDasharray="2 2" strokeOpacity="0.55" />
  );
  /** corpo com volume (degradê) + carreiras de crochê + contorno */
  const plush = (shape: (p: React.SVGProps<SVGElement>) => React.ReactNode, grad: string, texture = "rows") => (
    <>
      {shape({ fill: `url(#${uid}${grad})` })}
      {shape({ fill: `url(#${uid}${texture})` })}
      {shape({ fill: "none", ...stroke })}
    </>
  );
  const rect = (x: number, y: number, w: number, h: number, rx: number) => (p: React.SVGProps<SVGElement>) => (
    <rect x={x} y={y} width={w} height={h} rx={rx} {...(p as React.SVGProps<SVGRectElement>)} />
  );
  const path = (d: string) => (p: React.SVGProps<SVGElement>) => <path d={d} {...(p as React.SVGProps<SVGPathElement>)} />;
  const grad = (id: string, light: string, base: string, dark: string) => (
    <radialGradient id={uid + id} cx="0.36" cy="0.22" r="0.9">
      <stop offset="0" stopColor={light} />
      <stop offset="0.55" stopColor={base} />
      <stop offset="1" stopColor={dark} />
    </radialGradient>
  );
  const wool = woolPath(105, 300, 100, 9);

  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true" focusable="false">
      <defs>
        {grad("g-bunny", "#efdcfd", LILAC, "#b47fe0")}
        {grad("g-ear", "#efdcfd", LILAC, "#bf8ee8")}
        {grad("g-cat", "#fcd0e4", PINK, "#e2709f")}
        {grad("g-paw", "#f9a9cd", PINK_DARK, "#d9588f")}
        {grad("g-chick", "#fbf8e4", BUTTER, "#d6cb84")}
        {grad("g-shell", "#ffffff", "#fffaf3", "#efe3cf")}
        {grad("g-sheep", "#fffbf4", WOOL, "#e2cfb0")}
        {grad("g-face", "#f6e4cf", "#e9cdac", "#d2ad86")}
        {/* carreiras de crochê: pontinhos em "v" desencontrados + linha suave entre as carreiras */}
        <pattern id={uid + "rows"} width="12" height="9" patternUnits="userSpaceOnUse">
          <path d="M1 1.5 L3 6 L5 1.5 M7 1.5 L9 6 L11 1.5" fill="none" stroke="#fff" strokeOpacity="0.38" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M0 8.4 H12" stroke={PLUM} strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
        {/* lã em ponto pipoca (ovelha) */}
        <pattern id={uid + "bobbles"} width="14" height="12" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="3" fill="#fff" fillOpacity="0.4" />
          <circle cx="11" cy="10" r="3" fill="#fff" fillOpacity="0.4" />
          <circle cx="4.6" cy="4.8" r="3" fill="none" stroke={PLUM} strokeOpacity="0.08" strokeWidth="1" />
          <circle cx="11.6" cy="10.8" r="3" fill="none" stroke={PLUM} strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
      </defs>

      {/* ================= COELHO ================= */}
      <g data-a="bunny">
        <g data-a="bunny-ear-l">
          {plush(rect(111, 12, 28, 84, 14), "g-ear")}
          <rect x="119" y="24" width="12" height="56" rx="6" fill={BLUSH} stroke="#e34b8e" strokeWidth="1.2" strokeDasharray="2 2" strokeOpacity="0.5" />
        </g>
        <g data-a="bunny-ear-r">
          {plush(rect(161, 12, 28, 84, 14), "g-ear")}
          <rect x="169" y="24" width="12" height="56" rx="6" fill={BLUSH} stroke="#e34b8e" strokeWidth="1.2" strokeDasharray="2 2" strokeOpacity="0.5" />
        </g>
        {plush(rect(95, 68, 110, 272, 40), "g-bunny")}
        {/* lacinho na cabeça */}
        <g transform="translate(182 80) rotate(-14)">
          <path d="M0 0 L-15 -9 Q-19 0 -15 9 Z M0 0 L15 -9 Q19 0 15 9 Z" fill="#f06fa9" stroke={PLUM} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-12 -4 L-6 -1 M12 -4 L6 -1" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
          <circle r="4.5" fill="#e34b8e" stroke={PLUM} strokeWidth="2.5" />
        </g>
        {/* rabinho de pompom (aparece quando vira de costas) */}
        <g data-a="bunny-tail" style={{ opacity: 0 }}>
          <path d={cloudPath(150, 186, 17, 8)} fill="#ffffff" />
          <path d={cloudPath(150, 186, 17, 8)} fill={`url(#${uid}bobbles)`} />
          <path d={cloudPath(150, 186, 17, 8)} fill="none" {...stroke} strokeWidth={3.5} />
          <circle cx="145" cy="181" r="4" fill="#fff" />
        </g>
        <g data-a="bunny-face">
          <g data-a="bunny-eye-l">
            <g data-a="bunny-pupil">{safetyEye(-18, 7.5)}</g>
          </g>
          <g data-a="bunny-eye-r">
            <g data-a="bunny-pupil">{safetyEye(18, 7.5)}</g>
          </g>
          {cheek(-31, 14, 7.5, 5)}
          {cheek(31, 14, 7.5, 5)}
          <ellipse cx="0" cy="8" rx="4.5" ry="3.2" fill="#f06fa9" stroke={PLUM} strokeWidth="2" />
          <g data-a="bunny-brows" style={{ opacity: 0, ...fade }}>
            <path d="M-27 -11 L-12 -17" {...line} />
            <path d="M27 -11 L12 -17" {...line} />
          </g>
          <path data-a="bunny-mouth" d={mouthPath("smile", 18)} {...mouth} />
        </g>
      </g>

      {/* ================= GATINHO ================= */}
      <g data-a="cat">
        <g data-a="cat-tail">
          <path d="M207 250 C178 248 168 204 186 186" fill="none" stroke={PLUM} strokeWidth="19" strokeLinecap="round" />
          <path d="M207 250 C178 248 168 204 186 186" fill="none" stroke={PINK} strokeWidth="12" strokeLinecap="round" />
          <path d="M184 196 L193 200 M180 212 L190 213 M184 229 L193 226" stroke="#e2709f" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <g data-a="cat-ear-l">
          <path d="M204 160 L209 110 L240 146 Z" fill={`url(#${uid}g-cat)`} {...stroke} />
          <path d="M211 146 L213 124 L227 140 Z" fill={BLUSH} />
        </g>
        <g data-a="cat-ear-r">
          <path d="M286 160 L281 110 L250 146 Z" fill={`url(#${uid}g-cat)`} {...stroke} />
          <path d="M279 146 L277 124 L263 140 Z" fill={BLUSH} />
        </g>
        {plush(rect(200, 138, 90, 202, 32), "g-cat")}
        {/* listrinhas na cabeça (troca de cor do fio) */}
        <path d="M233 141 L235 156 M245 139 L245 158 M257 141 L255 156" stroke="#e2709f" strokeWidth="4.5" strokeLinecap="round" />
        <g data-a="cat-face">
          <g data-a="cat-eyes">
            {[-15, 15].map((x) => (
              <g key={x} data-a="cat-pupil">
                {safetyEye(x, 7)}
              </g>
            ))}
          </g>
          {cheek(-27, 12, 6, 4)}
          {cheek(27, 12, 6, 4)}
          <path d="M-4 7 L4 7 L0 11.5 Z" fill="#e34b8e" stroke={PLUM} strokeWidth="2" strokeLinejoin="round" />
          <g stroke={PLUM} strokeWidth="2" strokeLinecap="round" opacity="0.6">
            <path d="M-32 9 L-45 6" />
            <path d="M-32 14 L-45 15" />
            <path d="M32 9 L45 6" />
            <path d="M32 14 L45 15" />
          </g>
          <g data-a="cat-brows" style={{ opacity: 0, ...fade }}>
            <path d="M-23 -9 L-10 -15" {...line} />
            <path d="M23 -9 L10 -15" {...line} />
          </g>
          <path data-a="cat-mouth" d={mouthPath("neutral", 17)} {...mouth} />
          {/* patinhas: escondidas lá embaixo, sobem para tapar os olhos */}
          {(["l", "r"] as const).map((side) => (
            <g key={side} data-a={`cat-paw-${side}`} transform="translate(0 150)">
              <rect x="-13" y="-15" width="26" height="40" rx="13" fill={`url(#${uid}g-paw)`} stroke={PLUM} strokeWidth={3.5} />
              <ellipse cx="0" cy="-1" rx="5.5" ry="4.5" fill={BLUSH} />
              <circle cx="-6" cy="-9" r="2.2" fill={BLUSH} />
              <circle cx="0" cy="-11" r="2.2" fill={BLUSH} />
              <circle cx="6" cy="-9" r="2.2" fill={BLUSH} />
            </g>
          ))}
        </g>
      </g>

      {/* ================= PINTINHO ================= */}
      <g data-a="chick">
        <g data-a="chick-tuft">
          <path d="M327 172 q-6 -12 2 -19 M333 170 q0 -14 9 -17 M339 172 q6 -10 15 -8" fill="none" stroke={PLUM} strokeWidth="3.5" strokeLinecap="round" />
        </g>
        {plush(rect(291, 166, 84, 174, 42), "g-chick")}
        {/* asinhas */}
        <path d="M296 236 q-18 6 -14 26 q10 -2 16 -10" fill={`url(#${uid}g-chick)`} stroke={PLUM} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M370 236 q18 6 14 26 q-10 -2 -16 -10" fill={`url(#${uid}g-chick)`} stroke={PLUM} strokeWidth="3.5" strokeLinejoin="round" />
        <g data-a="chick-face">
          <g data-a="chick-eyes">
            {[-14, 14].map((x) => (
              <g key={x} data-a="chick-pupil">
                {safetyEye(x, 6.2)}
              </g>
            ))}
          </g>
          {cheek(-26, 12, 6, 4)}
          {cheek(26, 12, 6, 4)}
          {/* bico: a parte de baixo desce no "piu" */}
          <g data-a="chick-beak">
            <path d="M-5 13 L5 13 L0 19 Z" fill={ORANGE} stroke={PLUM} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
          <path d="M-7.5 7 L7.5 7 L0 14.5 Z" fill={ORANGE} stroke={PLUM} strokeWidth="2.5" strokeLinejoin="round" />
          <g data-a="chick-brows" style={{ opacity: 0, ...fade }}>
            <path d="M-22 -8 L-10 -14" {...line} />
            <path d="M22 -8 L10 -14" {...line} />
          </g>
        </g>
      </g>
      {/* casca de ovo (fica parada: o pintinho afunda dentro dela para se esconder) */}
      <g>
        {plush(path("M287 257 Q292 249 298 247 Q303 255 309 259 Q315 250 321 246 Q327 255 333 259 Q339 250 345 246 Q351 255 357 259 Q363 250 369 247 Q375 249 379 257 C389 270 391 298 385 322 Q333 350 281 322 C275 298 277 270 287 257 Z"), "g-shell", "rows")}
        <path d="M296 286 q7 -5 13 1 M354 294 q6 -6 12 0" fill="none" stroke={PLUM} strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* ================= OVELHA ================= */}
      <g data-a="sheep">
        {plush(path(wool), "g-sheep", "bobbles")}
        <g data-a="sheep-face">
          {/* orelhinhas e rostinho creme */}
          <ellipse cx="-40" cy="-4" rx="14" ry="7" transform="rotate(-24 -40 -4)" fill={`url(#${uid}g-face)`} stroke={PLUM} strokeWidth="3.5" />
          <ellipse cx="40" cy="-4" rx="14" ry="7" transform="rotate(24 40 -4)" fill={`url(#${uid}g-face)`} stroke={PLUM} strokeWidth="3.5" />
          <ellipse cx="0" cy="6" rx="34" ry="28" fill={`url(#${uid}g-face)`} stroke={PLUM} strokeWidth="3.5" />
          <path d="M-14 -24 q7 -9 14 0 q7 -9 14 0" fill={`url(#${uid}g-sheep)`} stroke={PLUM} strokeWidth="3" strokeLinejoin="round" />
          <g data-a="sheep-eyes">
            {[-13, 13].map((x) => (
              <g key={x} data-a="sheep-pupil">
                {safetyEye(x, 6)}
              </g>
            ))}
          </g>
          <g data-a="sheep-cheeks">
            {cheek(-22, 13, 6.5, 4.5)}
            {cheek(22, 13, 6.5, 4.5)}
          </g>
          <g data-a="sheep-tear" style={{ opacity: 0 }}>
            <path d="M-15 7 q-4 6 0 9 q4 -3 0 -9 Z" fill="#a9def9" stroke={PLUM} strokeWidth="1.5" />
          </g>
          <g data-a="sheep-brows" style={{ opacity: 0, ...fade }}>
            <path d="M-22 -8 L-9 -14" {...line} />
            <path d="M22 -8 L9 -14" {...line} />
          </g>
          <path data-a="sheep-mouth" d={mouthPath("smile", 16)} {...mouth} />
        </g>
        <text data-a="sheep-z" x="168" y="208" style={{ opacity: 0 }} fontFamily="var(--font-display), sans-serif" fontWeight="700" fontSize="22" fill={PLUM}>
          z
        </text>
      </g>
    </svg>
  );
}
