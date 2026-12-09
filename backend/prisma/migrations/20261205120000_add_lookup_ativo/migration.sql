-- Cadastros inativos somem das listas de escolha, mas continuam ligados aos chamados antigos
ALTER TABLE "Category" ADD COLUMN     "ativo" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Equipment" ADD COLUMN     "ativo" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Requester" ADD COLUMN     "ativo" BOOLEAN NOT NULL DEFAULT true;
