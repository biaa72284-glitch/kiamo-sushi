import {json,requireAdmin} from "../../_lib/auth.js";
export async function onRequestGet({request,env}) {
 const user=await requireAdmin(request,env);
 return user?json({authenticated:true,user}):json({authenticated:false},401);
}
