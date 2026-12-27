import {hashPassword,json,cookieOptions,makeSession} from "../../_lib/auth.js";
export async function onRequestPost({request,env}) {
  try {
    if (!env.DB || !env.SESSION_SECRET || !env.ADMIN_SETUP_CODE) return json({error:"Configuração incompleta no Cloudflare. Confira DB, SESSION_SECRET e ADMIN_SETUP_CODE em Production."},500);
    let body; try { body=await request.json(); } catch { return json({error:"Dados inválidos."},400); }
    if (body.setupCode !== env.ADMIN_SETUP_CODE) return json({error:"Código de instalação incorreto."},403);
    if (body.username !== "Rafaelgermano") return json({error:"O usuário deve ser Rafaelgermano."},400);
    if (typeof body.password !== "string" || body.password.length < 12) return json({error:"A senha precisa ter pelo menos 12 caracteres."},400);
    const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM administradores").first();
    if (Number(count?.n||0)>0) return json({error:"A conta inicial já foi criada. Faça login."},409);
    const hash=await hashPassword(body.password);
    await env.DB.prepare("INSERT INTO administradores (usuario,senha_hash,ativo) VALUES (?, ?, 1)").bind("Rafaelgermano",hash).run();
    const session=await makeSession("Rafaelgermano",env.SESSION_SECRET);
    return json({ok:true,user:"Rafaelgermano"},200,{"Set-Cookie":`kiamo_session=${session}; ${cookieOptions}`});
  } catch (err) {
    console.error("KIAMO admin setup failed:",err);
    return json({error:"O servidor encontrou um erro ao criar a conta. Verifique a vinculação DB e a tabela administradores no ambiente Production. Código: SETUP_INTERNAL_ERROR."},500);
  }
}
