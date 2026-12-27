import {json,requireAdmin} from "../../_lib/auth.js";

export async function onRequestPost({request,env}) {
 const user=await requireAdmin(request,env);
 if(!user) return json({error:"Não autorizado."},401);
 let body;
 try { body=await request.json(); } catch { return json({error:"Dados inválidos."},400); }
 const products=body?.products;
 if(!Array.isArray(products) || products.length===0 || products.length>250) return json({error:"Lista de produtos inválida."},400);
 const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM produtos").first();
 if(Number(count?.total||0)>0) return json({error:"O banco já contém produtos. A importação inicial foi bloqueada para evitar duplicações."},409);
 const statements=[];
 for(const p of products) {
  if(!p?.nome || !p?.categoria || !Number.isFinite(Number(p.preco)) || Number(p.preco)<0) return json({error:"Existe um produto com nome, categoria ou preço inválido."},400);
  statements.push(env.DB.prepare("INSERT INTO produtos (categoria,nome,preco,descricao,imagem_url,ativo,ordem) VALUES (?,?,?,?,?,?,?)").bind(String(p.categoria),String(p.nome),Number(p.preco),String(p.descricao||""),String(p.imagem_url||""),p.ativo===false?0:1,Number(p.ordem)||0));
 }
 try {
  await env.DB.batch(statements);
  return json({ok:true,imported:products.length});
 } catch(err) {
  console.error("KIAMO initial product import failed",err);
  return json({error:"Não foi possível concluir a importação. Verifique o banco D1 e tente novamente."},500);
 }
}
