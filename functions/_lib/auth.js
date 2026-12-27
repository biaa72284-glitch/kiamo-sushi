const enc = new TextEncoder();
const ITERATIONS = 100000;
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},key,256);
  return `${ITERATIONS}:${b64(salt)}:${b64(bits)}`;
}
export async function verifyPassword(password, stored) {
  const [iterations,saltText,hashText] = (stored || "").split(":");
  if (!iterations || !saltText || !hashText) return false;
  const key = await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:unb64(saltText),iterations:Number(iterations),hash:"SHA-256"},key,256);
  const a = unb64(hashText), b = new Uint8Array(bits);
  return a.length === b.length && a.every((v,i)=>v===b[i]);
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return b64(await crypto.subtle.sign("HMAC",key,enc.encode(value)));
}
export async function makeSession(user, secret) {
  const payload = b64(enc.encode(JSON.stringify({user,exp:Date.now()+7*24*60*60*1000})));
  return payload+"."+await sign(payload,secret);
}
export async function readSession(request, secret) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|; )kiamo_session=([^;]+)/);
  if (!match) return null;
  const [payload,sig] = match[1].split(".");
  if (!payload || !sig || await sign(payload,secret) !== sig) return null;
  try { const data=JSON.parse(new TextDecoder().decode(unb64(payload))); return data.exp>Date.now()?data.user:null; } catch { return null; }
}
export const cookieOptions = "Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800";
export function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
}
export async function requireAdmin(request,env) {
  if (!env.SESSION_SECRET) return null;
  return readSession(request,env.SESSION_SECRET);
}
