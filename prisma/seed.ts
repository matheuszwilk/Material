import { scryptSync, randomBytes } from "crypto";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
// Importa o cliente do caminho local gerado pelo Prisma 7
import { PrismaClient } from "./generated/client"; 

// 1. Carrega as credenciais das variáveis de ambiente para o pool do PostgreSQL
const user = process.env.DB_USER || "postgres";
const pass = process.env.DB_PASS || "";
const host = process.env.DB_HOST || "localhost";
const port = Number(process.env.DB_PORT) || 5432;
const name = process.env.DB_NAME || "nome_do_seu_banco";

// 2. Inicializa o pool de conexão focado estritamente no schema 'auth'
const pool = new Pool({
  connectionString: `postgresql://${user}:${pass}@${host}:${port}/${name}?schema=auth`
});

const adapter = new PrismaPg(pool);

// 3. Instancia o cliente injetando obrigatoriamente as opções exigidas pelo Prisma 7
const prisma = new PrismaClient({ adapter });

// Função auxiliar para gerar o hash no formato do Better Auth
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1
  });
  return `${salt}:${derivedKey.toString("hex")}`;
}

async function main() {
  const adminEmail = "admin@empresa.com";

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = hashPassword("Admin@1234");

    const admin = await prisma.user.create({
      data: {
        id: "admin-initial-id", 
        name: "Administrador Geral",
        email: adminEmail,
        emailVerified: true,
        role: "admin", 
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: {
          create: {
            id: "admin-account-id",
            accountId: "admin-initial-id",
            providerId: "credential", 
            password: passwordHash,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
      },
    });

    console.log(`\n✅ Administrador criado com sucesso: ${admin.email}`);
  } else {
    console.log("\nℹ️ O usuário administrador já existe.");
  }
}

main()
  .catch((e) => {
    console.error("❌ Erro ao executar o seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end(); // Fecha o pool de conexões do driver pg de forma limpa
  });
