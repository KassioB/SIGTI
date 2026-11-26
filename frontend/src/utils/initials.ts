/** Iniciais das duas primeiras palavras, ignorando pontuação: "Administrador (demo)" → "AD" */
export const getInitials = (nome: string) =>
  (nome.match(/\p{L}+/gu) ?? [])
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
