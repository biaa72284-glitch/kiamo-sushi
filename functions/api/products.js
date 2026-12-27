import {json,requireAdmin} from "../_lib/auth.js";
export async function onRequestGet({request,env}) {
 const user=await requireAdmin(request,env);
 if(!user) return json({error:"Não autorizado."},401);
 const {results=[]}=await env.DB.prepare("SELECT id,categoria,nome,preco,descricao,imagem_url,ativo,ordem FROM produtos ORDER BY categoria,ordem,nome").all();
 return json({products:results});
}
export async function onRequestPost({request,env}) {
 const user=await requireAdmin(request,env); if(!user) return json({error:"Não autorizado."},401);
 let p; try{p=await request.json()}catch{return json({error:"Dados inválidos."},400)}
 if(!p.nome || !p.categoria || !Number.isFinite(Number(p.preco)) || Number(p.preco)<0) return json({error:"Preencha nome, categoria e preço válido."},400);
 const r=await env.DB.prepare("INSERT INTO produtos (categoria,nome,preco,descricao,imagem_url,ativo,ordem) VALUES (?,?,?,?,?,?,?)").bind(String(p.categoria),String(p.nome),Number(p.preco),String(p.descricao||""),String(p.imagem_url||""),p.ativo===false?0:1,Number(p.ordem)||0).run();
 return json({ok:true,id:r.meta.last_row_id});
}
export async function onRequestPut({request,env}) {
 const user=await requireAdmin(request,env); if(!user) return json({error:"Não autorizado."},401);
 let p; try{p=await request.json()}catch{return json({error:"Dados inválidos."},400)}
 if(!p.id || !p.nome || !p.categoria || !Number.isFinite(Number(p.preco)) || Number(p.preco)<0) return json({error:"Dados incompletos."},400);
 await env.DB.prepare("UPDATE produtos SET categoria=?,nome=?,preco=?,descricao=?,imagem_url=?,ativo=?,ordem=? WHERE id=?").bind(String(p.categoria),String(p.nome),Number(p.preco),String(p.descricao||""),String(p.imagem_url||""),p.ativo?1:0,Number(p.ordem)||0,Number(p.id)).run();
 return json({ok:true});
}
export async function onRequestDelete({request,env}) {
 const user=await requireAdmin(request,env); if(!user) return json({error:"Não autorizado."},401);
 let p; try{p=await request.json()}catch{return json({error:"Dados inválidos."},400)}
 if(!p.id) return json({error:"ID ausente."},400);
 await env.DB.prepare("DELETE FROM produtos WHERE id=?").bind(Number(p.id)).run();
 return json({ok:true});
}
