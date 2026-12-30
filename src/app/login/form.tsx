"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction } from "./actions";

const CAIXA = "flex h-14 items-center gap-3 sm:gap-4 rounded-[10px] border border-black/25 bg-white px-5 text-lg leading-none transition-colors focus-within:border-black xl:text-xl";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [ajuda, setAjuda] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className={CAIXA}>
        <input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="peer w-full min-w-0 flex-1 truncate bg-transparent outline-none" />
        <span className="order-last shrink-0 text-black/60">E-mail</span>
      </label>
      <div className={CAIXA}>
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))} onBlur={() => setCaps(false)} className="w-full min-w-0 flex-1 truncate bg-transparent outline-none" />
        <button type="button" onClick={() => setShow(!show)} className="grid size-9 shrink-0 place-items-center rounded-md text-black/55 hover:text-black" aria-label={show ? "Esconder senha" : "Mostrar senha"}>
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
        <label htmlFor="password" className="shrink-0 text-black/60">Senha</label>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 text-[15px]">
        <span role="status" className="text-[#8a4b00]">{caps ? "Caps Lock ligado" : ""}</span>
        <button type="button" onClick={() => setAjuda(!ajuda)} aria-expanded={ajuda} className="font-medium underline underline-offset-4">Esqueceu a senha?</button>
      </div>
      {ajuda && <p className="rounded-[10px] bg-black/[0.05] px-4 py-3 text-[15px] leading-6 text-black/75">Não há redefinição por e-mail. A senha é trocada direto no servidor, com o script <code className="font-mono text-[14px]">criar-admin</code>.</p>}
      {state?.error && <p role="alert" className="rounded-[10px] border border-[#b3121a]/30 bg-[#b3121a]/[0.06] px-4 py-3 text-[15px] font-medium text-[#99101a]">{state.error}</p>}
      <button disabled={pending} className="!mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-black/40 bg-black text-xl font-medium text-white transition-colors hover:bg-black/85 disabled:opacity-60">{pending && <Loader2 className="size-5 animate-spin" />}Entrar</button>
    </form>
  );
}
