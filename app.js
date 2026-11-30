
"use strict";
const API="https://x58r-xped-p4y6.n7e.xano.io/api:EzRM01j8";
const KEY="kuyo_affiliate_session";
const $=id=>document.getElementById(id);
const screens=["login","register","verify","forgot","reset","profile","dashboard"];
let token=sessionStorage.getItem(KEY)||"",account=null,profile=null,busy=false;
function show(id){screens.forEach(s=>$(s).hidden=s!==id);clearNotice();window.scrollTo(0,0)}
function clearNotice(){$("notice").hidden=true;$("notice").textContent=""}
function notice(message,error=false){const el=$("notice");el.textContent=message;el.classList.toggle("error",error);el.hidden=false}
function session(value){token=value||"";if(token)sessionStorage.setItem(KEY,token);else sessionStorage.removeItem(KEY)}
function logout(){session("");account=null;profile=null;document.querySelectorAll("form").forEach(f=>f.reset());show("login")}
async function api(path,body,auth=false){const headers={Accept:"application/json"};if(body!==undefined)headers["Content-Type"]="application/json";if(auth){if(!token)throw new Error("Please sign in again.");headers.Authorization="Bearer "+token}const res=await fetch(API+"/"+path,{method:body===undefined?"GET":"POST",headers,...(body===undefined?{}:{body:JSON.stringify(body)})});let data;try{data=await res.json()}catch{throw new Error("The server returned an unexpected response.")}if(!res.ok||data.success===false){const e=new Error((typeof data.message==="string"&&data.message.trim())||data.code||("Request failed (HTTP "+res.status+")."));e.status=res.status;throw e}return data}
async function run(button,task){if(busy)return;busy=true;clearNotice();if(button)button.disabled=true;try{await task()}catch(e){if(e.status===401&&token){logout();notice("Your session has ended. Please sign in again.",true)}else notice(e.message==="Failed to fetch"?"Unable to connect. Please check your connection and try again.":e.message,true)}finally{busy=false;if(button)button.disabled=false}}
function form(id,task){$(id).addEventListener("submit",e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));run(e.submitter,()=>task(values))})}
function email(value){return value.trim().toLowerCase()}
/* Dashboard metrics */
const dashboardFields={"total-referrals":"total_referrals","total-conversions":"total_conversions","pending-earnings":"pending_earnings","available-earnings":"available_earnings","total-paid":"total_paid"};
const countFormat=new Intl.NumberFormat("en-PH",{maximumFractionDigits:0});
const pesoFormat=new Intl.NumberFormat("en-PH",{style:"currency",currency:"PHP",minimumFractionDigits:2,maximumFractionDigits:2});
function clearDashboard(){for(const id of Object.keys(dashboardFields)){if($(id))$(id).textContent="—"}}
async function loadDashboard(){clearDashboard();const data=await api("affiliate_dashboard",undefined,true);for(const [id,key] of Object.entries(dashboardFields)){const value=data[key];if($(id))$(id).textContent=value==null||!Number.isFinite(Number(value))?"—":(key==="total_referrals"||key==="total_conversions"?countFormat:pesoFormat).format(Number(value))}}
async function loadAccount(){account=await api("affiliate_me",undefined,true);if(!account.email_verified){$("verify-email").textContent=account.email||"";show("verify");return}const data=await api("affiliate_get_profile",undefined,true);profile=data.profile;if(!profile||!profile.id){show("profile");return}$("welcome").textContent="Welcome, "+(account.full_name||"").trim().split(/\s+/)[0]+".";$("account-status").textContent=account.status==="active"&&profile.approved_at?"Your affiliate account is active.":"Your affiliate profile is awaiting approval.";$("referral-code").textContent=profile.referral_code||"Not assigned";$("copy-code").disabled=!profile.referral_code;clearDashboard();show("dashboard");await loadDashboard()}
async function login(values){const data=await api("affiliate_login",{email:email(values.email),password:values.password});if(!data.authToken)throw new Error("No session was returned.");session(data.authToken);$("login-form").reset();await loadAccount()}
document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>{if(!busy)show(b.dataset.screen)}));
document.querySelectorAll("[data-logout]").forEach(b=>b.addEventListener("click",()=>{if(!busy)logout()}));
form("login-form",login);
form("register-form",async v=>{const values={full_name:v.full_name.trim(),email:email(v.email),password:v.password};await api("affiliate_register",values);$("register-form").reset();$("login-form").elements.email.value=values.email;show("login");notice("Your account has been created. Please sign in.")});
$("send-code").addEventListener("click",()=>run($("send-code"),async()=>{const data=await api("affiliate_send_verification",{},true);if(data.verification_code!=null){notice("Verification code: "+String(data.verification_code))}else{notice(data.email_sent===false?"A code was created, but email delivery is not connected yet.":"Please check your email for your verification code.")}}));
form("verify-form",async v=>{await api("affiliate_verify_email",{verification_code:v.verification_code.trim()},true);$("verify-form").reset();await loadAccount()});
form("forgot-form",async v=>{const address=email(v.email);await api("affiliate_request_password_reset",{email:address});$("reset-form").elements.email.value=address;show("reset");notice("If your email is registered, you can use your password reset code. Email delivery is not connected yet.")});
form("reset-form",async v=>{await api("affiliate_reset_password",{email:email(v.email),reset_code:v.reset_code.trim(),new_password:v.new_password});$("reset-form").reset();$("login-form").elements.email.value=email(v.email);show("login");notice("Your password has been reset. Please sign in.")});
form("profile-form",async v=>{await api("affiliate_create_profile",{affiliate_type:v.affiliate_type},true);await loadAccount()});
$("copy-code").addEventListener("click",()=>run($("copy-code"),async()=>{if(!profile?.referral_code)return;await navigator.clipboard.writeText(profile.referral_code);notice("Referral code copied.")}));
$("refresh-dashboard")?.addEventListener("click",()=>run($("refresh-dashboard"),loadDashboard));
if(token)run(null,loadAccount);else show("login");
