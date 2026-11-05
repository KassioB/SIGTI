export const APP_NAME = "Atendo";
const APP_TAGLINE = "Central de chamados de TI";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

// Monograma geométrico usado no lugar de uma logo em imagem
export function BrandMark({ size = 36, className = "" }: BrandMarkProps) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-[30%] bg-gradient-to-br from-primary-light to-primary shadow-lg shadow-primary/30 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className="absolute right-[18%] top-[18%] rounded-full bg-accent-light"
        style={{ width: size * 0.2, height: size * 0.2 }}
      />
      <span
        className="font-display font-extrabold text-white leading-none"
        style={{ fontSize: size * 0.5 }}
      >
        a
      </span>
    </div>
  );
}

interface BrandProps {
  size?: number;
  tone?: "light" | "dark";
  showTagline?: boolean;
}

export function Brand({ size = 36, tone = "dark", showTagline = false }: BrandProps) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark size={size} />
      <div className="flex flex-col">
        <span
          className={`font-display font-extrabold tracking-tight leading-none ${
            tone === "light" ? "text-white" : "text-slate-900"
          }`}
          style={{ fontSize: size * 0.55 }}
        >
          {APP_NAME}
        </span>
        {showTagline && (
          <span className={`mt-1 text-xs font-medium ${tone === "light" ? "text-white/60" : "text-slate-500"}`}>
            {APP_TAGLINE}
          </span>
        )}
      </div>
    </div>
  );
}
