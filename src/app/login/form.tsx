"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [show, setShow] = useState(false);
  const [ajuda, setAjuda] = useState(false);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.com.br" required className="input py-2.5" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">Senha</label>
          <button type="button" onClick={() => setAjuda(!ajuda)} aria-expanded={ajuda} className="mb-1 text-[13px] font-medium text-brand hover:underline">Esqueceu a senha?</button>
        </div>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="input py-2.5 pr-11" />
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted" aria-label={show ? "Esconder senha" : "Mostrar senha"}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {ajuda && <p className="mt-2 text-[12.5px] text-slate">Não há redefinição por e-mail. A senha é trocada direto no servidor, com o script criar-admin.</p>}
      </div>
      {state?.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-[13.5px] text-bad">{state.error}</p>}
      <button disabled={pending} className="btn btn-primary w-full justify-center py-3 text-[15px]">{pending && <Loader2 className="size-4 animate-spin" />} Entrar</button>
    </form>
  );
}
