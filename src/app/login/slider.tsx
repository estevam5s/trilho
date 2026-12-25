"use client";
import { useEffect, useState } from "react";

/** Imagens que se revezam a cada 4 segundos, deslizando para o lado. */
export function Slider({ imagens, intervalo = 4000 }: { imagens: string[]; intervalo?: number }) {
  const [i, set] = useState(0);
  const [antes, setAntes] = useState(-1);
  const ir = (n: number) => { if (n !== i) { setAntes(i); set(n); } };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => ir((i + 1) % imagens.length), intervalo);
    return () => clearTimeout(t);
  });
  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {imagens.map((src, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" className="slide absolute inset-0 h-full w-full object-cover" data-estado={k === i ? "agora" : k === antes ? "saiu" : "fora"} />
      ))}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2">
        {imagens.map((_, k) => <button key={k} type="button" onClick={() => ir(k)} aria-label={`Mostrar a imagem ${k + 1}`} aria-current={k === i} className="grid size-6 place-items-center"><span className="size-2 rounded-full transition-colors duration-300" style={{ background: k === i ? "#fff" : "rgb(255 255 255 / .5)" }} /></button>)}
      </div>
    </div>
  );
}
