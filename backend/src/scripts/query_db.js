import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tickets = await prisma.ticket.findMany({
    select: {
      id: true,
      titulo: true,
      status: true,
      isArchived: true,
      createdAt: true,
      updatedAt: true,
    }
  });
  console.log("=== DB TICKETS ===");
  console.log(JSON.stringify(tickets, null, 2));
  await prisma.$disconnect();
}

main().catch(console.error);
