import {verifyPassword,json,cookieOptions,makeSession} from "../../_lib/auth.js";
export async function onRequestPost({request,env}) {
  if (!env.DB || !env.SESSION_SECRET) return json({error:"Configuração incompleta no Cloudflare."},500);
  let body; try { body=await request.json(); } catch { return json({error:"Dados inválidos."},400); }
  const user=String(body.username||"");
  const row=await env.DB.prepare("SELECT usuario,senha_hash,ativo FROM administradores WHERE usuario=?").bind(user).first();
  if (!row || row.ativo!==1 || !(await verifyPassword(String(body.password||""),row.senha_hash))) return json({error:"Usuário ou senha incorretos."},401);
  const session=await makeSession(row.usuario,env.SESSION_SECRET);
  return json({ok:true,user:row.usuario},200,{"Set-Cookie":`kiamo_session=${session}; ${cookieOptions}`});
}
