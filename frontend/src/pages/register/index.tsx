import { useState } from "react";
import { useForm } from "react-hook-form";
import { IoEyeOff, IoEye } from "react-icons/io5";
import axios from "axios";
import {
  MdPersonAdd,
  MdPerson,
  MdAccountCircle,
  MdBadge,
  MdLock,
  MdSave,
} from "react-icons/md";
import { useToast } from "../../hooks/useToast";
import api from "../../services/api";
import type { Setor } from "../../services/auth";

interface RegisterFormData {
  username: string;
  password: string;
  confirmarSenha: string;
  nome: string;
  setor: Setor;
}

type UserRow = {
  id: string;
  username: string;
  nome: string;
  setor: Setor;
};

const RegisterUser = () => {
  const { showMessage } = useToast();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [usuariosCriados, setUsuariosCriados] = useState<UserRow[]>([]);
  const [setorSelecionado, setSetorSelecionado] = useState<Setor | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormData>();

  const senha = watch("password");

  const onSubmit = async (data: RegisterFormData) => {
    if (data.password !== data.confirmarSenha) {
      showMessage("As senhas não conferem!", "error");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/auth/register", {
        username: data.username,
        password: data.password,
        nome: data.nome,
        setor: data.setor,
      });

      const novoUsuario: UserRow = response.data;
      setUsuariosCriados((prev) => [novoUsuario, ...prev]);

      showMessage(`Usuário "${novoUsuario.username}" criado com sucesso!`, "success");
      reset();
      setSetorSelecionado(null);
    } catch (error) {
      let msg = "Erro ao cadastrar usuário. Tente novamente.";
      if (axios.isAxiosError(error)) {
        msg = error.response?.data?.error || msg;
      }
      showMessage(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-700 text-sm focus:border-[#004995] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#004995]/10 transition shadow-sm";
  const labelClass = "text-sm font-semibold text-slate-700 flex items-center gap-2";

  return (
    <div className="flex flex-col bg-slate-50 min-h-full">
      {/* Page Header */}
      <div className="flex-shrink-0 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 px-4 md:px-8 pt-5 md:pt-7 pb-4 md:pb-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#004995] to-[#0fb6cf] shadow-lg shadow-[#0fb6cf]/20">
            <MdPersonAdd className="text-white" size={22} />
          </div>
          <div>
            <h1
              className="text-xl font-bold text-slate-800 leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Cadastrar Usuário
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Preencha os dados abaixo para criar um novo acesso ao sistema
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="p-4 md:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl mx-auto">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200/50 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#004995] to-[#0fb6cf] px-6 py-4">
              <h2
                className="text-white font-semibold text-lg flex items-center gap-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <MdAccountCircle className="text-xl" />
                Dados do Usuário
              </h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Nome Completo */}
                <div className="md:col-span-2">
                  <label className={`${labelClass} mb-2 block`}>
                    <MdPerson className="text-[#004995]" />
                    Nome Completo *
                  </label>
                  <input
                    className={`${inputClass} ${errors.nome ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""}`}
                    placeholder="Ex: João da Silva"
                    disabled={submitting}
                    {...register("nome", { required: true })}
                  />
                  {errors.nome && (
                    <span className="text-red-500 text-xs mt-1">Campo obrigatório!</span>
                  )}
                </div>

                {/* Nome de Usuário */}
                <div>
                  <label className={`${labelClass} mb-2 block`}>
                    <MdAccountCircle className="text-[#004995]" />
                    Nome de Usuário *
                  </label>
                  <input
                    className={`${inputClass} ${errors.username ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""}`}
                    placeholder="Ex: joao.silva"
                    disabled={submitting}
                    {...register("username", {
                      required: true,
                      minLength: { value: 3, message: "Mínimo de 3 caracteres" },
                      pattern: {
                        value: /^[a-zA-Z0-9._-]+$/,
                        message: "Apenas letras, números, pontos, hífens e underlines",
                      },
                    })}
                  />
                  {errors.username && (
                    <span className="text-red-500 text-xs mt-1">
                      {errors.username.message || "Campo obrigatório!"}
                    </span>
                  )}
                </div>

                {/* Setor */}
                <div>
                  <label className={`${labelClass} mb-2 block`}>
                    <MdBadge className="text-[#004995]" />
                    Setor *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {/* ADMIN option */}
                    <label
                      className={`cursor-pointer rounded-xl border-2 px-4 py-3 text-sm font-bold transition-all duration-200 text-center
                        ${setorSelecionado === "ADMIN"
                          ? "bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-200"
                          : "text-purple-600 hover:bg-purple-50 border-purple-200 bg-white"
                        }`}
                    >
                      <input
                        type="radio"
                        value="ADMIN"
                        className="sr-only"
                        checked={setorSelecionado === "ADMIN"}
                        onChange={() => {
                          setSetorSelecionado("ADMIN");
                          setValue("setor", "ADMIN");
                        }}
                      />
                      <div>
                        <div>ADMIN</div>
                        <div className="text-[11px] font-normal opacity-75">Administração</div>
                      </div>
                    </label>

                    {/* GESTAO option */}
                    <label
                      className={`cursor-pointer rounded-xl border-2 px-4 py-3 text-sm font-bold transition-all duration-200 text-center
                        ${setorSelecionado === "GESTAO"
                          ? "bg-[#004995] text-white border-[#004995] shadow-lg shadow-[#004995]/20"
                          : "text-[#004995] hover:bg-[#004995]/5 border-[#004995]/30 bg-white"
                        }`}
                    >
                      <input
                        type="radio"
                        value="GESTAO"
                        className="sr-only"
                        checked={setorSelecionado === "GESTAO"}
                        onChange={() => {
                          setSetorSelecionado("GESTAO");
                          setValue("setor", "GESTAO");
                        }}
                      />
                      <div>
                        <div>GESTAO</div>
                        <div className="text-[11px] font-normal opacity-75">Gestão</div>
                      </div>
                    </label>
                  </div>
                  {errors.setor && (
                    <span className="text-red-500 text-xs mt-1">Selecione um setor!</span>
                  )}
                </div>

                {/* Senha */}
                <div>
                  <label className={`${labelClass} mb-2 block`}>
                    <MdLock className="text-[#004995]" />
                    Senha *
                  </label>
                  <div className="relative">
                    <input
                      className={`${inputClass} pr-10 ${errors.password ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""}`}
                      type={mostrarSenha ? "text" : "password"}
                      placeholder="Mínimo 6 caracteres"
                      disabled={submitting}
                      {...register("password", {
                        required: true,
                        minLength: { value: 6, message: "Mínimo de 6 caracteres" },
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarSenha(!mostrarSenha)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                    >
                      {mostrarSenha ? <IoEye size={18} /> : <IoEyeOff size={18} />}
                    </button>
                  </div>
                  {errors.password && (
                    <span className="text-red-500 text-xs mt-1">
                      {errors.password.message || "Campo obrigatório!"}
                    </span>
                  )}
                </div>

                {/* Confirmar Senha */}
                <div>
                  <label className={`${labelClass} mb-2 block`}>
                    <MdLock className="text-[#004995]" />
                    Confirmar Senha *
                  </label>
                  <input
                    className={`${inputClass} ${errors.confirmarSenha ? "border-red-400 focus:border-red-400 focus:ring-red-100" : ""}`}
                    type={mostrarSenha ? "text" : "password"}
                    placeholder="Repita a senha"
                    disabled={submitting}
                    {...register("confirmarSenha", {
                      required: true,
                      validate: (value) =>
                        value === senha || "As senhas não conferem",
                    })}
                  />
                  {errors.confirmarSenha && (
                    <span className="text-red-500 text-xs mt-1">
                      {errors.confirmarSenha.message || "Campo obrigatório!"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={() => { reset(); setSetorSelecionado(null); }}
              className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-200 transition-colors border border-slate-200 shadow-sm"
            >
              Limpar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 bg-gradient-to-r from-[#004995] to-[#0fb6cf] text-white rounded-xl font-semibold text-sm hover:shadow-lg hover:shadow-[#0fb6cf]/20 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <MdSave className="text-lg" />
              {submitting ? "Cadastrando..." : "Cadastrar Usuário"}
            </button>
          </div>
        </form>

        {/* Lista de usuários criados */}
        {usuariosCriados.length > 0 && (
          <div className="max-w-3xl mx-auto mt-8">
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200/50 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[#004995] to-[#0fb6cf] px-6 py-4">
                <h2
                  className="text-white font-semibold text-lg flex items-center gap-2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <MdPersonAdd className="text-xl" />
                  Usuários criados nesta sessão
                </h2>
              </div>
              <div className="p-4 space-y-2">
                {usuariosCriados.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#004995]/10">
                        <MdPerson className="text-[#004995]" size={18} />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-slate-800">
                          {u.nome}
                        </span>
                        <span className="text-xs text-slate-400 block">
                          @{u.username}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                        u.setor === "ADMIN"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-[#004995]/10 text-[#004995]"
                      }`}
                    >
                      {u.setor}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RegisterUser;
