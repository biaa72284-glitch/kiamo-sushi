import {hashPassword,json,cookieOptions,makeSession} from "../../_lib/auth.js";
export async function onRequestPost({request,env}) {
  let stage="checking_environment";
  try {
    if (!env.DB || !env.SESSION_SECRET || !env.ADMIN_SETUP_CODE) return json({error:"Configuração incompleta no Cloudflare. Confira DB, SESSION_SECRET e ADMIN_SETUP_CODE em Production."},500);
    stage="reading_request";
    let body; try { body=await request.json(); } catch { return json({error:"Dados inválidos."},400); }
    if (body.setupCode !== env.ADMIN_SETUP_CODE) return json({error:"Código de instalação incorreto."},403);
    if (body.username !== "Rafaelgermano") return json({error:"O usuário deve ser Rafaelgermano."},400);
    if (typeof body.password !== "string" || body.password.length < 12) return json({error:"A senha precisa ter pelo menos 12 caracteres."},400);
    stage="checking_admin_table";
    const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM administradores").first();
    if (Number(count?.n||0)>0) return json({error:"A conta inicial já foi criada. Faça login."},409);
    stage="hashing_password";
    const hash=await hashPassword(body.password);
    stage="inserting_admin";
    await env.DB.prepare("INSERT INTO administradores (usuario,senha_hash,ativo) VALUES (?, ?, 1)").bind("Rafaelgermano",hash).run();
    stage="creating_session";
    const session=await makeSession("Rafaelgermano",env.SESSION_SECRET);
    return json({ok:true,user:"Rafaelgermano"},200,{"Set-Cookie":`kiamo_session=${session}; ${cookieOptions}`});
  } catch (err) {
    console.error("KIAMO admin setup failed at",stage,err);
    const detail = err && err.name ? String(err.name) : "UnknownError";
    const message = err && err.message ? String(err.message).slice(0,240) : "Sem detalhes adicionais";
    return json({error:"Falha técnica na etapa "+stage+". Tipo: "+detail+". Detalhe: "+message},500);
  }
}
