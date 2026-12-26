// Only handle a failed launch. Never persist authenticated responses, hide a
// sign-in redirect, intercept other paths or replace a running game on update.
const home=new URL(self.registration.scope)
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.mode!=='navigate')return
 const url=new URL(request.url)
 if(url.origin!==home.origin||![home.pathname,home.pathname+'index.html'].includes(url.pathname))return
 event.respondWith(fetch(request,{cache:'no-store'})
  .then(response=>response.status>=500&&!response.redirected?retry():response)
  .catch(retry))
})
function retry(){
 return new Response(`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#091b25"><title>웨이룬 어드벤처</title>
<style>
body{margin:0;padding:20px;box-sizing:border-box;min-height:100dvh;display:grid;place-items:center;background:#071c22;color:#fff1cf;text-align:center;font:16px/1.6 system-ui;word-break:keep-all}
h1{font:700 1.5rem serif}a{display:inline-block;padding:10px 30px;border-radius:8px;color:#321c10;background:#fed58c;text-decoration:none;font-weight:bold}
</style><main><h1>웨이룬 어드벤처</h1><p>게임에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.</p>
<a href="">다시 시도</a></main></html>`,{
  status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
 })
}
