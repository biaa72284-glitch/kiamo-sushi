import { json } from "../../_lib/auth.js";

export async function onRequestGet({ env }) {
  try {
    const { results = [] } = await env.DB.prepare(
      "SELECT id, categoria, nome, preco, descricao, imagem_url, ordem FROM produtos WHERE ativo = 1 ORDER BY ordem ASC, id ASC"
    ).all();
    return json({ products: results });
  } catch (error) {
    return json({ error: "Não foi possível carregar o cardápio." }, { status: 500 });
  }
}
