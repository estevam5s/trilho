import Link from "next/link";
import { TrilhoLogo } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="text-center">
        <TrilhoLogo className="mx-auto h-7 w-auto" />
        <h1 className="mt-10 text-[34px] font-[400] tracking-[-0.03em]">Essa página não existe.</h1>
        <p className="mt-2 text-slate">O endereço pode ter mudado ou a conta foi removida.</p>
        <Link href="/" className="btn btn-primary mt-8">Voltar ao início</Link>
      </div>
    </main>
  );
}
