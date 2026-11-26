export const APP_NAME = "Atendo";
const APP_TAGLINE = "Central de chamados de TI";

// Símbolo da marca: um "a" cujo bojo é um balão de conversa (o canto inferior esquerdo reto é a
// ponta do balão) e cujo miolo turquesa é o sinal de "online". Mesma geometria de brand/atendo-icon.svg.
const SYMBOL_PATH =
  "M32 16A16 16 0 0 1 48 32A16 16 0 0 1 32 48H19A3 3 0 0 1 16 45V32A16 16 0 0 1 32 16Z" +
  "M43.75 16A4.25 4.25 0 0 1 48 20.25V43.75A4.25 4.25 0 0 1 39.5 43.75V20.25A4.25 4.25 0 0 1 43.75 16Z";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/** Ícone do app: o símbolo branco sobre o quadrado arredondado na cor primária. */
export function BrandMark({ size = 36, className = "" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d={SYMBOL_PATH} fill="#fff" />
      <circle cx="32" cy="32" r="7.5" className="fill-accent" />
    </svg>
  );
}

interface BrandProps {
  size?: number;
  tone?: "light" | "dark";
  showTagline?: boolean;
}

export function Brand({ size = 36, tone = "dark", showTagline = false }: BrandProps) {
  return (
    <div className="flex items-center" style={{ gap: size * 0.3 }}>
      <BrandMark size={size} />
      <div className="flex flex-col">
        {/* O logotipo é sempre em minúsculas; o texto continua "Atendo" para leitores de tela */}
        <span
          className={`font-display font-extrabold lowercase leading-none tracking-[-0.04em] ${
            tone === "light" ? "text-white" : "text-ink"
          }`}
          style={{ fontSize: size * 0.6 }}
        >
          {APP_NAME}
        </span>
        {showTagline && (
          <span className={`mt-1.5 text-xs font-medium ${tone === "light" ? "text-white/60" : "text-slate-500"}`}>
            {APP_TAGLINE}
          </span>
        )}
      </div>
    </div>
  );
}
