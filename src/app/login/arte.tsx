"use client";
import { useEffect, useState } from "react";
import { GrainGradient } from "@paper-design/shaders-react";

/** Fundo granulado do lado direito. Parado para quem pede menos movimento, e só carrega quando a coluna aparece. */
export function Arte() {
  const [modo, setModo] = useState<"nada" | "parado" | "vivo">("nada");
  useEffect(() => {
    const larga = matchMedia("(min-width: 1024px)"), calma = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setModo(!larga.matches ? "nada" : calma.matches ? "parado" : "vivo");
    f(); larga.addEventListener("change", f); calma.addEventListener("change", f);
    return () => { larga.removeEventListener("change", f); calma.removeEventListener("change", f); };
  }, []);
  if (modo === "nada") return null;
  return <GrainGradient speed={modo === "vivo" ? 1 : 0} scale={1} rotation={0} offsetX={0} offsetY={0} softness={0.5} intensity={0.5} noise={0.25} shape="corners" frame={2854.5}
    colors={["#FFFFFF", "#8B7BFF", "#36C5E0", "#FFFFFF"]} colorBack="#00000000" className="absolute inset-0 bg-black" />;
}
