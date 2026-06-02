import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { IoEyeOff, IoEye } from "react-icons/io5";
import { FiUser, FiLock } from "react-icons/fi";
import axios from "axios";

type LoginFormData = {
  login: string;
  senha: string;
};

export default function Login() {
  const { showMessage } = useToast();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const {
    register: registerLogin,
    handleSubmit: handleSubmitLogin,
    formState: { errors: errorsLogin },
  } = useForm<LoginFormData>();

  const { login, isAuthenticated } = useAuth();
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

  if (isAuthenticated) return null;

  const handleLogin = async (data: LoginFormData) => {
    setSubmitting(true);
    try {
      await login({
        username: data.login,
        password: data.senha,
      });
      showMessage("Login realizado com sucesso!", "success");
      navigate("/chamados");
    } catch (error) {
      let msg = "Erro ao fazer login. Tente novamente.";
      if (axios.isAxiosError(error)) {
        msg = error.response?.data?.error || msg;
      }
      showMessage(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center relative overflow-hidden py-8">
      {/* Base gradient background */}
      <div className="absolute inset-0" style={{
        background: 'linear-gradient(135deg, #c8dff0 0%, #dceef8 20%, #eaf4fb 40%, #f4f9fd 60%, #e8f0f8 80%, #c5d8ec 100%)'
      }} />

      {/* LEFT circuit panel — anchored to left edge, scales with viewport height */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 260 600"
        preserveAspectRatio="xMinYMid meet"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: '100%',
          width: 'auto',
          maxWidth: '22%',
          opacity: 0.22,
          pointerEvents: 'none',
        }}
      >
        <g stroke="#0fb6cf" strokeWidth="1.8" fill="none">
          <polyline points="0,60  55,60  55,100 120,100" />
          <polyline points="0,100 35,100 35,140  90,140" />
          <polyline points="0,140 70,140 70,180 150,180" />
          <polyline points="0,180 45,180 45,220 115,220" />
          <polyline points="0,220 60,220 60,260 130,260" />
          <polyline points="0,260 80,260 80,300 160,300" />
          <polyline points="0,300 50,300 50,340 120,340" />
          <polyline points="0,340 90,340 90,380 170,380" />
          <polyline points="0,380 65,380 65,420 145,420" />
          <polyline points="0,420 40,420 40,460 110,460" />
          <polyline points="0,460 75,460 75,500 155,500" />
          <polyline points="0,500 55,500 55,540 125,540" />
          {/* Branch lines going up/right */}
          <polyline points="55,60  55,30  115,30  115,0" />
          <polyline points="35,100 35,70  100,70  100,40" />
          <polyline points="70,140 70,110 140,110 140,80" />
          <polyline points="45,180 45,155 115,155 115,130" />
          <polyline points="60,220 60,195 130,195" />
          <polyline points="80,260 80,235 150,235" />
          {/* Horizontal terminator stubs */}
          <line x1="120" y1="100" x2="180" y2="100" />
          <line x1="90" y1="140" x2="155" y2="140" />
          <line x1="150" y1="180" x2="210" y2="180" />
          <line x1="115" y1="220" x2="175" y2="220" />
          <line x1="130" y1="260" x2="200" y2="260" />
          <line x1="160" y1="300" x2="220" y2="300" />
          <line x1="170" y1="380" x2="230" y2="380" />
        </g>
        <g fill="#004995">
          {[
            [55, 60], [120, 100], [35, 100], [90, 140], [70, 140], [150, 180], [45, 180],
            [115, 220], [60, 220], [130, 260], [80, 260], [160, 300], [50, 300], [120, 340],
            [90, 340], [170, 380], [65, 380], [145, 420], [40, 420], [110, 460], [75, 460],
            [155, 500], [55, 500], [125, 540],
            [115, 30], [35, 70], [100, 70], [100, 40], [140, 110], [140, 80], [115, 155], [115, 130],
            [130, 195], [150, 235], [180, 100], [155, 140], [210, 180], [175, 220], [200, 260],
            [220, 300], [230, 380],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.5" />
          ))}
        </g>
      </svg>

      {/* RIGHT circuit panel — mirrored, anchored to right edge */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 260 600"
        preserveAspectRatio="xMaxYMid meet"
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          height: '100%',
          width: 'auto',
          maxWidth: '22%',
          opacity: 0.22,
          pointerEvents: 'none',
          transform: 'scaleX(-1)',
        }}
      >
        <g stroke="#13b5c7" strokeWidth="1.8" fill="none">
          <polyline points="0,60  55,60  55,100 120,100" />
          <polyline points="0,100 35,100 35,140  90,140" />
          <polyline points="0,140 70,140 70,180 150,180" />
          <polyline points="0,180 45,180 45,220 115,220" />
          <polyline points="0,220 60,220 60,260 130,260" />
          <polyline points="0,260 80,260 80,300 160,300" />
          <polyline points="0,300 50,300 50,340 120,340" />
          <polyline points="0,340 90,340 90,380 170,380" />
          <polyline points="0,380 65,380 65,420 145,420" />
          <polyline points="0,420 40,420 40,460 110,460" />
          <polyline points="0,460 75,460 75,500 155,500" />
          <polyline points="0,500 55,500 55,540 125,540" />
          <polyline points="55,60  55,30  115,30  115,0" />
          <polyline points="35,100 35,70  100,70  100,40" />
          <polyline points="70,140 70,110 140,110 140,80" />
          <polyline points="45,180 45,155 115,155 115,130" />
          <polyline points="60,220 60,195 130,195" />
          <polyline points="80,260 80,235 150,235" />
          <line x1="120" y1="100" x2="180" y2="100" />
          <line x1="90" y1="140" x2="155" y2="140" />
          <line x1="150" y1="180" x2="210" y2="180" />
          <line x1="115" y1="220" x2="175" y2="220" />
          <line x1="130" y1="260" x2="200" y2="260" />
          <line x1="160" y1="300" x2="220" y2="300" />
          <line x1="170" y1="380" x2="230" y2="380" />
        </g>
        <g fill="#004995">
          {[
            [55, 60], [120, 100], [35, 100], [90, 140], [70, 140], [150, 180], [45, 180],
            [115, 220], [60, 220], [130, 260], [80, 260], [160, 300], [50, 300], [120, 340],
            [90, 340], [170, 380], [65, 380], [145, 420], [40, 420], [110, 460], [75, 460],
            [155, 500], [55, 500], [125, 540],
            [115, 30], [35, 70], [100, 70], [100, 40], [140, 110], [140, 80], [115, 155], [115, 130],
            [130, 195], [150, 235], [180, 100], [155, 140], [210, 180], [175, 220], [200, 260],
            [220, 300], [230, 380],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.5" />
          ))}
        </g>
      </svg>



      {/* Login Card */}
      <div
        className={`relative z-10 w-full max-w-md mx-4 transition-all duration-700 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
      >
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_rgba(0,76,153,0.3),0_4px_20px_rgba(0,76,153,0.1)] border-1 border-slate-200 p-8 sm:p-10">

          {/* Logo Section */}
          <div className="text-center mb-8">
            <div className="mb-4 flex justify-center">
              <img
                src="/martinspintobranco.png"
                alt="Laboratório Martins Pinto"
                className="h-16 w-auto object-contain hover:scale-[1.02] transition-transform duration-300"
              />
            </div>
            <p className="text-sm text-slate-500 font-semibold mt-1">
              Sistema de Gestão de Chamados de TI
            </p>
          </div>

          <form onSubmit={handleSubmitLogin(handleLogin)} className="space-y-5">
            {/* Username Field */}
            <div className="space-y-1.5">
              <label
                className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Usuário
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiUser className="w-5 h-5 text-slate-400 group-focus-within:text-[#004995] transition-colors" />
                </div>
                <input
                  type="text"
                  placeholder="Digite seu usuário"
                  className="w-full pl-12 pr-4 py-3 bg-slate-50/50 border border-slate-200/80 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#004995] focus:ring-4 focus:ring-[#0fb6cf]/10 transition-all duration-200"
                  {...registerLogin("login", { required: true })}
                />
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-[#004995] to-[#0fb6cf] opacity-0 group-focus-within:opacity-100 transition-opacity rounded-b-xl" />
              </div>
              {errorsLogin.login && (
                <p className="text-xs text-rose-500 font-medium flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Campo obrigatório
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label
                className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Senha
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiLock className="w-5 h-5 text-slate-400 group-focus-within:text-[#004995] transition-colors" />
                </div>
                <input
                  type={mostrarSenha ? "text" : "password"}
                  placeholder="Digite sua senha"
                  className="w-full pl-12 pr-14 py-3 bg-slate-50/50 border border-slate-200/80 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#004995] focus:ring-4 focus:ring-[#0fb6cf]/10 transition-all duration-200"
                  {...registerLogin("senha", { required: true })}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all duration-200"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? (
                    <IoEye className="w-5 h-5" />
                  ) : (
                    <IoEyeOff className="w-5 h-5" />
                  )}
                </button>
              </div>
              {errorsLogin.senha && (
                <p className="text-xs text-rose-500 font-medium flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Campo obrigatório
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full relative overflow-hidden group bg-gradient-to-r from-[#0fb6cf] to-[#004995] text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-[#0fb6cf]/25 hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              <span className={`relative z-10 flex items-center justify-center gap-2 ${submitting ? 'opacity-0' : 'opacity-100'} transition-opacity`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Entrar
              </span>
              {submitting && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#004995] to-[#0fb6cf] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-400">
              © 2026 SIGTI - Laboratório Martins Pinto
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}