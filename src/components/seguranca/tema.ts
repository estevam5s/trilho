/** Classes do visual deste painel para as telas de segurança. */
export type Tema = Record<"suave" | "linha" | "rotulo" | "campo" | "principal" | "secundario" | "erro", string>;
export const TEMA = {
  suave: "text-slate",
  linha: "border-line",
  rotulo: "label",
  campo: "input",
  principal: "btn btn-primary btn-sm py-2 disabled:opacity-50",
  secundario: "btn btn-ghost btn-sm py-1.5",
  perigo: "btn btn-sm bg-bad text-white hover:bg-bad/90",
  icone: "rounded p-1.5 text-muted hover:bg-line-2 hover:text-ink",
  erro: "rounded-md bg-bad-bg px-3 py-2 text-[13.5px] text-bad",
  certo: "rounded-md bg-ok-bg px-3 py-2 text-[13.5px] text-ok",
  bom: "text-ok",
  cartao: "rounded-[22px] border border-line bg-white",
  selo: "rounded bg-ok-bg px-1.5 py-0.5 text-[12px] font-medium text-ok",
  seloNeutro: "rounded bg-line-2 px-1.5 py-0.5 text-[12px] font-medium text-slate",
  barra: "bg-ok",
  barraVazia: "bg-line",
  janela: "m-auto w-[min(440px,calc(100vw-32px))] rounded-[26px] border border-line bg-white p-6 text-ink shadow-2xl backdrop:bg-black/50",
};
/** O login usa o mesmo tema do painel (classe .painel). */
/** O login usa o mesmo tema do painel (classe .painel). */
/** O login usa o mesmo tema do painel (classe .painel). */
/** O login usa o mesmo tema do painel (classe .painel). */
/** O login usa o mesmo tema do painel (classe .painel). */
export const TEMA_LOGIN: Tema = {
  suave: "text-slate",
  linha: "border-line",
  rotulo: "label",
  campo: "input py-2.5",
  principal: "btn btn-primary py-3 text-[15px] disabled:opacity-60",
  secundario: "btn btn-ghost py-2.5 text-[14px] disabled:opacity-60",
  erro: "rounded-xl bg-bad-bg px-3 py-2 text-[13.5px] text-bad",
};
