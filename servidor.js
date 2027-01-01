// Servidor mínimo para jogar no computador. Os módulos de JavaScript não
// carregam quando o index.html é aberto com dois cliques.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

const PASTA = import.meta.dirname;
const PORTA = process.env.PORT ?? 3000;
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

const servidor = createServer(async (pedido, resposta) => {
  try {
    const { pathname } = new URL(pedido.url, "http://localhost");
    const arquivo = normalize(join(PASTA, decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
    const tipo = TIPOS[extname(arquivo)];
    if (!arquivo.startsWith(PASTA + sep) || !tipo) throw new Error("arquivo não permitido");
    const conteudo = await readFile(arquivo);
    resposta.writeHead(200, { "Content-Type": tipo }).end(conteudo);
  } catch {
    resposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
  }
});

// Só aceita acessos deste computador.
servidor.listen(PORTA, "127.0.0.1", () => console.log(`Abra http://localhost:${PORTA}`));
