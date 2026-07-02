import "dotenv/config";
import { defineConfig } from "@prisma/config"; // Método de fábrica oficial do Prisma 7

// 1. Montamos a URL dinamicamente via Node.js antes de passar ao validador do Prisma
const user = process.env.DB_USER || "postgres";
const pass = process.env.DB_PASS || "";
const host = process.env.DB_HOST || "localhost";
const port = process.env.DB_PORT || "5432";
const name = process.env.DB_NAME || "nome_do_seu_banco";

// String de conexão final resolvida e higienizada para o terminal do Windows
const connectionUrl = `postgresql://${user}:${pass}@${host}:${port}/${name}?schema=auth`;

// 2. Exportamos usando o inicializador nativo para validar os tipos do Prisma 7
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts", 
  },
  datasource: {
    url: connectionUrl, // Injeta a string montada em conformidade com o Prisma 7
  },
});
