import { useState, useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { IoEyeOff, IoEye } from "react-icons/io5";
import { FiUser, FiLock, FiArrowRight, FiShield } from "react-icons/fi";
import { MdOutlineViewKanban, MdOutlineInsights, MdOutlineBolt } from "react-icons/md";
import axios from "axios";
import { Brand, APP_NAME } from "../../components/Brand";
import { authService, type Setor } from "../../services/auth";

type LoginFormData = {
  login: string;
  senha: string;
};

const highlights = [
  { icon: <MdOutlineViewKanban />, title: "Quadro visual", text: "Acompanhe cada chamado do registro à resolução." },
  { icon: <MdOutlineInsights />, title: "Indicadores em tempo real", text: "SLA, tempo de resposta e carga por técnico." },
  { icon: <MdOutlineBolt />, title: "Prioridades claras", text: "Alertas para o que precisa de atenção agora." },
];

const inputClass =
  "w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-200";

const FieldError = () => <p className="text-xs text-rose-500 font-medium">Campo obrigatório</p>;

const Spinner = () => (
  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const demoAccounts: { setor: Setor; label: string; text: string; icon: ReactNode }[] = [
  { setor: "ADMIN", label: "Entrar como administrador", text: "Acesso completo, com usuários e arquivados", icon: <FiShield /> },
  { setor: "GESTAO", label: "Entrar como usuário comum", text: "Abre e acompanha chamados", icon: <FiUser /> },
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
    <div className="w-full min-h-screen flex bg-white">
      {/* Brand panel */}
      <aside className="hidden lg:flex relative w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-ink p-12 text-white">
        <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 translate-x-1/3 translate-y-1/3 rounded-full bg-accent/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative">
          <Brand size={40} tone="light" />
        </div>

        <div className="relative max-w-md">
          <h1 className="font-display text-4xl xl:text-5xl font-extrabold leading-[1.1] tracking-tight">
            Suporte de TI organizado,{" "}
            <span className="bg-gradient-to-r from-primary-light to-accent-light bg-clip-text text-transparent">
              do pedido à solução.
            </span>
          </h1>
          <ul className="mt-10 space-y-5">
            {highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/10 text-xl text-accent-light">
                  {item.icon}
                </span>
                <div>
                  <p className="font-display font-semibold">{item.title}</p>
                  <p className="text-sm text-white/55">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} {APP_NAME}</p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div
          className={`w-full max-w-sm transition-all duration-700 ease-out ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="lg:hidden mb-10">
            <Brand size={40} showTagline />
          </div>

          <h2 className="font-display text-3xl font-extrabold text-slate-900">Bem-vindo de volta</h2>
          <p className="mt-2 text-sm text-slate-500">Entre com suas credenciais para acessar os chamados.</p>

          <form onSubmit={handleSubmitLogin(handleLogin)} className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="login" className="text-sm font-semibold text-slate-700">
                Usuário
              </label>
              <div className="relative group">
                <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  id="login"
                  type="text"
                  autoComplete="username"
                  placeholder="seu.usuario"
                  className={inputClass}
                  {...registerLogin("login", { required: true })}
                />
              </div>
              {errorsLogin.login && <FieldError />}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="senha" className="text-sm font-semibold text-slate-700">
                Senha
              </label>
              <div className="relative group">
                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                  id="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  className={`${inputClass} pr-12`}
                  {...registerLogin("senha", { required: true })}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <IoEye className="w-5 h-5" /> : <IoEyeOff className="w-5 h-5" />}
                </button>
              </div>
              {errorsLogin.senha && <FieldError />}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="group w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 px-6 font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:bg-primary-dark hover:shadow-primary/35 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <Spinner />
              ) : (
                <>
                  Entrar
                  <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          {demoEnabled && (
            <div className="mt-8">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                ou entre sem senha na demonstração
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="mt-4 space-y-3">
                {demoAccounts.map((account) => (
                  <button
                    key={account.setor}
                    type="button"
                    onClick={() => handleDemo(account.setor)}
                    disabled={busy}
                    className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-all duration-200 hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg text-primary">
                      {demoLoading === account.setor ? <Spinner /> : account.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-800">{account.label}</span>
                      <span className="block text-xs text-slate-500">{account.text}</span>
                    </span>
                    <FiArrowRight className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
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
