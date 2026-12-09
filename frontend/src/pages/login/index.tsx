import { useState, useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import {
  PiArrowRightBold,
  PiEyeBold,
  PiEyeSlashBold,
  PiGaugeBold,
  PiKanbanBold,
  PiLockSimpleBold,
  PiShieldCheckBold,
  PiTimerBold,
  PiUserBold,
} from "react-icons/pi";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Brand, APP_NAME } from "../../components/Brand";
import { authService, type Setor } from "../../services/auth";

type LoginFormData = {
  login: string;
  senha: string;
};

const highlights = [
  { icon: <PiKanbanBold />, title: "Fila e quadro", text: "Acompanhe cada chamado do pedido à solução." },
  { icon: <PiTimerBold />, title: "Prazo por prioridade", text: "Saiba o que vence primeiro e o que já atrasou." },
  { icon: <PiGaugeBold />, title: "Indicadores da equipe", text: "Tempo de resposta, resolução e carga de cada pessoa." },
];

const FieldError = ({ id }: { id: string }) => (
  <p id={id} className="text-xs font-medium text-destructive">
    Campo obrigatório
  </p>
);

const Spinner = () => (
  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const demoAccounts: { setor: Setor; label: string; text: string; icon: ReactNode }[] = [
  { setor: "ADMIN", label: "Entrar como administrador", text: "Acesso completo, com cadastros e usuários", icon: <PiShieldCheckBold /> },
  { setor: "GESTAO", label: "Entrar como usuário comum", text: "Abre e acompanha chamados", icon: <PiUserBold /> },
];

export default function Login() {
  const { showMessage } = useToast();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoLoading, setDemoLoading] = useState<Setor | null>(null);

  const {
    register: registerLogin,
    handleSubmit: handleSubmitLogin,
    formState: { errors: errorsLogin },
  } = useForm<LoginFormData>();

  const { login, loginDemo, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/chamados", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Os botões de demonstração só aparecem se o backend estiver com DEMO_LOGIN=true
  useEffect(() => {
    let active = true;
    authService
      .demoStatus()
      .then((enabled) => {
        if (active) setDemoEnabled(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated) return null;

  const busy = submitting || demoLoading !== null;

  const enter = async (action: () => Promise<void>) => {
    try {
      await action();
      showMessage("Login realizado com sucesso!", "success");
      navigate("/chamados");
    } catch (error) {
      let msg = "Erro ao fazer login. Tente novamente.";
      if (axios.isAxiosError(error)) {
        msg = error.response?.data?.error || msg;
      }
      showMessage(msg, "error");
    }
  };

  const handleLogin = async (data: LoginFormData) => {
    setSubmitting(true);
    await enter(() => login({ username: data.login, password: data.senha }));
    setSubmitting(false);
  };

  const handleDemo = async (setor: Setor) => {
    setDemoLoading(setor);
    await enter(() => loginDemo(setor));
    setDemoLoading(null);
  };

  return (
    <div className="flex min-h-[100dvh] w-full bg-white">
      <aside className="relative hidden w-[44%] max-w-[600px] flex-col justify-between bg-ink p-12 text-white lg:flex">
        <Brand size={36} tone="light" />

        <div className="max-w-md">
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight xl:text-[44px]">
            Suporte de TI organizado, <span className="text-white/55">do pedido à solução.</span>
          </h1>
          <ul className="mt-10 space-y-6">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-xl text-accent" aria-hidden="true">
                  {item.icon}
                </span>
                <div>
                  <p className="font-display font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-sm text-white/55">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/40">© {new Date().getFullYear()} {APP_NAME}</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className={cn("w-full max-w-sm transition-all duration-500 ease-out", isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}>
          <div className="mb-10 lg:hidden">
            <Brand size={36} showTagline />
          </div>

          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">Entrar</h2>
          <p className="mt-2 text-sm text-slate-500">Use seu usuário e senha para acessar os chamados.</p>

          <form onSubmit={handleSubmitLogin(handleLogin)} className="mt-8 space-y-5" noValidate>
            <div className="grid gap-1.5">
              <Label htmlFor="login">Usuário</Label>
              <div className="relative">
                <PiUserBold className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input
                  id="login"
                  type="text"
                  autoComplete="username"
                  placeholder="seu.usuario"
                  aria-invalid={!!errorsLogin.login}
                  aria-describedby={errorsLogin.login ? "login-erro" : undefined}
                  className={cn("h-11 pl-10", errorsLogin.login && "border-destructive")}
                  {...registerLogin("login", { required: true })}
                />
              </div>
              {errorsLogin.login && <FieldError id="login-erro" />}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="senha">Senha</Label>
              <div className="relative">
                <PiLockSimpleBold className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input
                  id="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  aria-invalid={!!errorsLogin.senha}
                  aria-describedby={errorsLogin.senha ? "senha-erro" : undefined}
                  className={cn("h-11 pl-10 pr-11", errorsLogin.senha && "border-destructive")}
                  {...registerLogin("senha", { required: true })}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
                </button>
              </div>
              {errorsLogin.senha && <FieldError id="senha-erro" />}
            </div>

            <Button type="submit" disabled={busy} className="group h-11 w-full">
              {submitting ? (
                <Spinner />
              ) : (
                <>
                  Entrar
                  <PiArrowRightBold className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          {demoEnabled && (
            <div className="mt-8">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                ou entre sem senha na demonstração
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="mt-4 space-y-2">
                {demoAccounts.map((account) => (
                  <button
                    key={account.setor}
                    type="button"
                    onClick={() => handleDemo(account.setor)}
                    disabled={busy}
                    className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg text-primary" aria-hidden="true">
                      {demoLoading === account.setor ? <Spinner /> : account.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-800">{account.label}</span>
                      <span className="block text-xs text-slate-500">{account.text}</span>
                    </span>
                    <PiArrowRightBold className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-10 text-center text-xs text-slate-400 lg:hidden">
            © {new Date().getFullYear()} {APP_NAME}
          </p>
        </div>
      </main>
    </div>
  );
}
