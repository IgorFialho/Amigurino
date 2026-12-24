"use client";

import { useEffect } from "react";

/**
 * Troca o balão nativo de validação ("Preencha este campo", desenhado pelo navegador)
 * por um balão no estilo da marca, com mensagens em português.
 * Fica no layout raiz e vale para todos os formulários do site.
 */
function messageFor(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  const v = el.validity;
  if (v.valueMissing) return el instanceof HTMLInputElement && el.type === "checkbox" ? "Marque esta opção para continuar." : "Preencha este campo.";
  if (v.typeMismatch) return el.type === "email" ? "Digite um e-mail válido (ex.: nome@email.com)." : "Formato inválido.";
  if (v.tooShort) return `Use pelo menos ${(el as HTMLInputElement).minLength} caracteres.`;
  if (v.tooLong) return `Use no máximo ${(el as HTMLInputElement).maxLength} caracteres.`;
  if (v.rangeUnderflow) return `O valor mínimo é ${(el as HTMLInputElement).min}.`;
  if (v.rangeOverflow) return `O valor máximo é ${(el as HTMLInputElement).max}.`;
  if (v.stepMismatch || v.badInput) return "Digite um número válido.";
  if (v.patternMismatch) return el.title || "Formato inválido.";
  return el.validationMessage;
}

export function FormValidation() {
  useEffect(() => {
    let bubble: HTMLDivElement | null = null;
    let target: HTMLElement | null = null;
    let lastFocus = 0;

    const hide = () => {
      bubble?.remove();
      bubble = null;
      target = null;
    };

    const place = () => {
      if (!bubble || !target) return;
      const r = target.getBoundingClientRect();
      const left = Math.min(Math.max(12, r.left), window.innerWidth - bubble.offsetWidth - 12);
      bubble.style.left = `${left}px`;
      bubble.style.top = `${r.bottom + 10}px`;
    };

    const onInvalid = (e: Event) => {
      const el = e.target as HTMLInputElement;
      e.preventDefault(); // esconde o balão nativo
      el.setAttribute("aria-invalid", "true");
      // só o primeiro campo inválido de cada envio ganha foco e balão
      const now = Date.now();
      if (now - lastFocus < 300) return;
      lastFocus = now;
      hide();
      target = el.closest<HTMLElement>("[data-field-box]") ?? el;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      bubble = document.createElement("div");
      bubble.setAttribute("role", "alert");
      bubble.className = "amg-bubble";
      bubble.textContent = messageFor(el);
      document.body.appendChild(bubble);
      // posiciona depois da rolagem suave
      place();
      setTimeout(place, 350);
    };

    const onInput = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el.getAttribute?.("aria-invalid") === "true" && (el as HTMLInputElement).checkValidity?.()) {
        el.removeAttribute("aria-invalid");
      }
      if (target && (el === target || target.contains(el))) hide();
    };

    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const timer = setInterval(() => target && !document.contains(target) && hide(), 1000);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      clearInterval(timer);
      hide();
    };
  }, []);
  return null;
}
