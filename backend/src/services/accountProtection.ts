import { DEMO_ACCOUNTS, isDemoEnabled } from './demoData.js';

type Account = { username: string; createdBy?: string | null };

const DEMO_USERNAMES = new Set<string>(Object.values(DEMO_ACCOUNTS).map((account) => account.username));

/** Conta original: criada por script, pelo seed ou pela demonstração, não pela tela de cadastro */
const isOriginal = (account: Account) => account.createdBy == null;

/**
 * Com a demonstração ligada, qualquer visitante entra como administrador. Para ninguém derrubar as
 * contas da casa (a do dono, as de demonstração e os técnicos fictícios), as contas originais só podem
 * ser alteradas por uma conta original que não seja de demonstração. Contas criadas pela tela de
 * cadastro ficam livres, inclusive para os visitantes. Um administrador criado por um visitante
 * também não é original, então não serve de atalho para mexer nas contas protegidas.
 */
export function canManageUser(actor: Account | undefined, target: Account): boolean {
  if (!isDemoEnabled() || !isOriginal(target)) return true;
  return !!actor && isOriginal(actor) && !DEMO_USERNAMES.has(actor.username);
}

export const PROTECTED_ACCOUNT_MESSAGE =
  'Conta protegida na demonstração: só as contas criadas pela tela de cadastro podem ser alteradas.';
