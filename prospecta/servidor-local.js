// Servidor para usar no computador. Na Vercel, quem faz esse papel é a própria plataforma.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
};
const ROTAS = ['entrar', 'local', 'empresas', 'leads'];
const porta = process.env.PORT ?? 3000;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const nome = url.pathname.replace('/api/', '');
  if (url.pathname.startsWith('/api/') && ROTAS.includes(nome)) {
    const partes = [];
    for await (const p of req) partes.push(p);
    const metodo = (await import(`./api/${nome}.js`))[req.method];
    const r = metodo
      ? await metodo(new Request(url, {
          method: req.method, headers: req.headers,
          body: partes.length ? Buffer.concat(partes) : undefined,
        }))
      : new Response(null, { status: 405 });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  try {
    const arquivo = url.pathname === '/' ? '/index.html' : url.pathname; // URL() já resolve os ".."
    const dados = await readFile(new URL(`./public${arquivo}`, import.meta.url));
    res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' });
    res.end(dados);
  } catch {
    res.writeHead(404).end();
  }
}).listen(porta, '127.0.0.1', () => console.log(`Prospecta em http://localhost:${porta}`));
