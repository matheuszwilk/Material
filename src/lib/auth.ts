import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
// 1. Importa do caminho customizado gerado localmente pelo Prisma 7
import { PrismaClient } from "../../prisma/generated/client"; 
import { nextCookies } from "better-auth/next-js"; 

// 2. Resolve as credenciais para a conexão nativa
const user = process.env.DB_USER || "postgres";
const pass = process.env.DB_PASS || "";
const host = process.env.DB_HOST || "localhost";
const port = Number(process.env.DB_PORT) || 5432;
const name = process.env.DB_NAME || "nome_do_seu_banco";

// 3. Inicializa o pool de conexão do PostgreSQL
const pool = new Pool({
  connectionString: `postgresql://${user}:${pass}@${host}:${port}/${name}?schema=auth`
});

const adapter = new PrismaPg(pool);

// 4. Instancia o cliente injetando o adaptador nativo do Prisma 7
const prisma = new PrismaClient({ adapter });

// 5. Define a URL base e as origens confiáveis da aplicação
const appURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3005";

export const auth = betterAuth({
    // 🌐 Necessário para o Better Auth aceitar requisições vindas deste host (evita "Invalid origin")
    baseURL: appURL,
    trustedOrigins: [appURL],
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    emailAndPassword: {
        enabled: true
    },

 // 🔒 Ativa a escuta do evento de recuperação de senha
    sendResetPassword: async ({ user, url }) => {
          // url conterá o link completo: http://localhost:3000/reset-password?token=XYZ
          console.log(`\n========================================`);
          console.log(`[SECURITY]: Solicitação de redefinição de senha para: ${user.email}`);
          console.log(`[LINK]: ${url}`);
          console.log(`========================================\n`);

          /* 
           * Dica Corporativa: Para enviar por e-mail real na produção da sua empresa, 
           * você pode descomentar e usar um driver como o 'resend' ou 'nodemailer':
           * 
           * await nodemailer.sendMail({ to: user.email, html: `<a href="${url}">Resetar</a>` });
           */
    },

    user: {
        additionalFields: {
            role: {
                type: "string",
                required: false,
                defaultValue: "user"
            }
        }
    },
      // 🔒 Garante que o Next.js intercepte e aplique os cookies de sessão perfeitamente no navegador
    plugins: [
        nextCookies()
    ]
});
