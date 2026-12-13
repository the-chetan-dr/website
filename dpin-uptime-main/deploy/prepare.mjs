import {readFileSync as read, writeFileSync as write} from 'node:fs';
if (process.env.RENDER !== 'true' && process.env.TEST_COPY !== 'yes') throw Error("Run only in a disposable Render checkout");
function edit(path,fn) {
 const p='apps/'+path;
 write(p,fn(read(p,'utf8').replaceAll('\r\n','\n')));
}
function dep(path, deps) {
 const p=path+'/package.json', pkg=JSON.parse(read(p,'utf8'));
 Object.assign(pkg.dependencies,deps);
 write(p,JSON.stringify(pkg,null,2));
}
dep('apps/frontend',{next:'15.5.x',react:'19.x','react-dom':'19.x','@clerk/nextjs':'6.x'});
dep('apps/hub',{'tweetnacl-util':'0.15.1'});
dep('apps/api',{jose:'6.x'});
dep('packages/db',{prisma:'6.5.0','@prisma/client':'6.5.0'});
edit('frontend/app/page.tsx',s=>s
.replace('function FeatureCard({ icon, title, description })','function FeatureCard({ icon, title, description }: {icon: React.ReactNode; title: string; description: string})')
.replace('function PricingCard({ title, price, features, featured = false })','function PricingCard({ title, price, features, featured = false }: {title: string; price: string; features: string[]; featured?: boolean})'));
edit('frontend/app/layout.tsx',s=>s.replace('<html lang="en">','<html lang="en" suppressHydrationWarning>').replace('Create Next App','Uptime Monitor'));
write('apps/frontend/config.ts','export const API_BACKEND_URL = "";\n');
write('apps/frontend/next.config.ts',`export default {
  async rewrites() {
    return [{source:'/api/v1/:path*',destination:'http://127.0.0.1:8080/api/v1/:path*'}];
  }
};`);
write('apps/frontend/middleware.ts',`import { clerkMiddleware } from '@clerk/nextjs/server';
export default clerkMiddleware(async (auth, req) => {
  if (req.nextUrl.pathname.startsWith('/dashboard')) await auth.protect();
});
export const config = { matcher: ['/', '/dashboard/:path*', '/__clerk/:path*'] };
`);
write('apps/api/middleware.ts',`import {createRemoteJWKSet,jwtVerify} from 'jose';
const host=Buffer.from(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!.split('_')[2]!, 'base64').toString().replace(/\\$$/,'');
const issuer='https://'+host;
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'));
export async function authMiddleware(req,res,next) {
 try {
  const token=(req.headers.authorization||'').replace(/^Bearer /i,'');
  const {payload}=await jwtVerify(token,keys,{issuer,algorithms:['RS256'],requiredClaims:['sub','exp','iat']});
  if(!payload.sub || payload.sub!==process.env.OWNER_CLERK_ID || payload.azp!==process.env.RENDER_EXTERNAL_URL)
    return res.status(403).json({error:'Owner account and Render origin required'});
  req.userId=payload.sub;
 } catch {return res.status(401).json({error:'Sign in again'});}
 next();
}`);
const targets=`function approved(value:unknown) {
 if(typeof value!=='string') return null;
 try {
   const u=new URL(/^https?:\\/\\//i.test(value.trim())?value.trim():'https://'+value.trim());
   const allowed=(process.env.MONITOR_URLS||'https://example.com/,https://httpbin.org/status/500,https://www.youtube.com/').split(',').map(x=>new URL(x.trim()).href);
   return u.protocol==='https:' && !u.username && !u.password && !u.port && allowed.includes(u.href) ? u.href : null;
 } catch {return null;}
}\n`;
edit('api/index.ts',s=>targets+s.replace('app.listen(8080);','app.listen(8080,"127.0.0.1");')
.replace('const { url } = req.body;',`const url = approved(req.body?.url);
    if (!url) return res.status(400).json({error:"Use an approved HTTPS address from MONITOR_URLS"});`)
.replace(/app\.post\("\/api\/v1\/payout[^]*?\}\)/,''));
edit('hub/index.ts',s=>s.replace('port: 8081,','hostname: "127.0.0.1", port: 8081,').replace('disabled: false,','disabled: false, userId: process.env.OWNER_CLERK_ID,'));
edit('validator/index.ts',s=>{
 const begin=s.indexOf('async function validateHandler'), from=s.indexOf('try {',begin), to=s.indexOf('const endTime',from);
 if(begin<0||from<0||to<0) throw Error('Validator changed. Review before deploying.');
 return targets+(s.slice(0,from)+`try {
        const target=approved(url);
        if(!target) throw Error('Outside MONITOR_URLS');
        const response=await fetch(target,{redirect:'manual',signal:AbortSignal.timeout(12000)});
        void response.body?.cancel();
        `+s.slice(to)).replace('ws://localhost:8081','ws://127.0.0.1:8081').replace('ws.onmessage =', 'ws.onclose = () => process.exit(1);\\n    ws.onmessage ='.replace('\\n','\n'));
});
edit('frontend/app/dashboard/page.tsx',s=>s.replace(/refreshWebsites\(\);\s*\}\)\s*\}\}/,`refreshWebsites();
            }).catch((err) => alert(err.response?.data?.error || "Unable to add website"));
        }}`));
if(!read('apps/api/index.ts','utf8').includes('approved(req.body')||!read('apps/hub/index.ts','utf8').includes('hostname:')) throw Error('Source mismatch');
