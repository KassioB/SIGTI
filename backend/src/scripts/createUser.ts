import bcrypt from 'bcrypt';
import prisma from '../lib/prisma.js';

/**
 * Cria (ou atualiza a senha de) um usuário
 * Execute com: npx tsx src/scripts/createUser.ts <username> <senha> "<nome>" [SETOR]
 */

async function main() {
  const [username, password, nome, setor = 'ADMIN'] = process.argv.slice(2);

  if (!username || !password || !nome) {
    console.error('Uso: npx tsx src/scripts/createUser.ts <username> <senha> "<nome>" [SETOR]');
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { username },
    update: { password: hashedPassword, setor: setor as any, ativo: true },
    create: { username, password: hashedPassword, nome, setor: setor as any },
  });

  console.log(`✅ Usuário "${user.username}" pronto (setor: ${user.setor}).`);
}

main()
  .catch((error) => {
    console.error('❌ Erro ao criar usuário:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
