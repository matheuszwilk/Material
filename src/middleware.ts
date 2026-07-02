import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
// Importa o array de navegação unificado da sua Sidebar
//import navItems  from "./components/Sidebar";
// 🔄 Importa a lista pura do arquivo de constantes isolado
import { SIDEBAR_ROUTES } from "../src/constants/routes";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. Captura o cookie de sessão gerado pelo Better Auth
  const sessionToken = request.cookies.get("better-auth.session_token")?.value;

   // 2. Localiza se a rota atual corresponde a algum item configurado
  const matchedRoute = SIDEBAR_ROUTES.find((item) => 
    pathname === item.to || pathname.startsWith(item.to + "/")
  );

  // Se o caminho acessado não estiver listado na Sidebar, permite o acesso público livre
  if (!matchedRoute) {
    return NextResponse.next();
  }

  const requiredRoles = matchedRoute.roles;

  // 3. Se a rota é privada e o usuário não possui token de sessão ativo
  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    // Guarda a rota que o usuário tentou acessar para redirecioná-lo de volta pós-login
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    // 4. Valida a sessão consumindo a rota interna da API do Better Auth do próprio servidor
    const response = await fetch(`${request.nextUrl.origin}/api/auth/get-session`, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
        cookie: request.headers.get("cookie") || "",
      },
    });

    if (!response.ok) {
      throw new Error("Sessão inválida ou expirada");
    }

    const sessionData = await response.json();
    const userRole = sessionData?.user?.role || "user";

    // 5. Valida se o perfil (role) do usuário está autorizado para este item
    const hasAccess = requiredRoles.includes(userRole);

    if (!hasAccess) {
      // Redireciona o usuário para a página de aviso de falta de privilégios
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    // Permite o fluxo normal da requisição caso passe em todas as validações
    return NextResponse.next();
  } catch (error) {
    // Caso o token seja corrompido, expire ou a API falhe, força um novo login de segurança
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

// Configura o Next.js para interceptar apenas caminhos de páginas reais da aplicação,
// ignorando arquivos de mídia, assets estáticos e as próprias rotas de processamento de login da API.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/auth).*)",
  ],
};
