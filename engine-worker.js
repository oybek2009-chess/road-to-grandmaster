/* Original compact chess rules and training opponent. */
const FILES='abcdefgh', START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const color=p=>p&&p===p.toUpperCase()?'w':p?'b':null, other=c=>c==='w'?'b':'w', sq=i=>FILES[i%8]+(8-Math.floor(i/8)), ix=s=>s==='-'?-1:(8-Number(s[1]))*8+FILES.indexOf(s[0]);
function fromFEN(f){const [board,turn,rights,ep,h,n]=f.split(' ');return {b:board.replaceAll('/','').replace(/[1-8]/g,x=>'.'.repeat(+x)).split('').map(x=>x==='.'?null:x),turn,rights: rights==='-'?'':rights,ep:ix(ep||'-'),half:+h||0,full:+n||1}}
function fen(s){let rows=[];for(let r=0;r<8;r++){let str='',n=0;for(let c=0;c<8;c++){let p=s.b[r*8+c];if(!p)n++;else{if(n){str+=n;n=0}str+=p}}if(n)str+=n;rows.push(str)}return [rows.join('/'),s.turn,s.rights||'-',s.ep<0?'-':sq(s.ep),s.half,s.full].join(' ')}
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], DI=[[1,1],[-1,1],[1,-1],[-1,-1]], OR=[[1,0],[-1,0],[0,1],[0,-1]], KI=[...DI,...OR];
function at(r,c){return r>=0&&r<8&&c>=0&&c<8?r*8+c:-1}
function attacked(s,i,by){if(i<0)return true;let r=i>>3,c=i%8,b=s.b;let p=by==='w'?'P':'p',dir=by==='w'?-1:1;
for(let d of [-1,1])if(b[at(r-dir,c+d)]===p)return true;
for(let [dr,dc] of KN)if(b[at(r+dr,c+dc)]===(by==='w'?'N':'n'))return true;
for(let [dr,dc] of KI){for(let z=1;;z++){let j=at(r+dr*z,c+dc*z);if(j<0)break;let q=b[j];if(!q)continue;if(color(q)===by){let t=q.toLowerCase();if(t==='q'||(dr&&dc?t==='b':t==='r')||z===1&&t==='k')return true}break}}
return false}
function check(s,c=s.turn){return attacked(s,s.b.indexOf(c==='w'?'K':'k'),other(c))}
function pseudo(s){const b=s.b,c=s.turn,o=other(c),moves=[];for(let i=0;i<64;i++){let p=b[i];if(color(p)!==c)continue;let t=p.toLowerCase(),r=i>>3,f=i%8;const push=(j,flags={})=>{if(j<0||color(b[j])===c||b[j]?.toLowerCase()==='k')return false;if(t==='p'&&(j<8||j>=56)){for(let pr of ['q','r','b','n'])moves.push({i,j,pr,...flags})}else moves.push({i,j,...flags});return !b[j]};
if(t==='p'){let d=c==='w'?-1:1,j=at(r+d,f);if(j>=0&&!b[j]){push(j);let j2=at(r+2*d,f);if(r===(c==='w'?6:1)&&!b[j2])push(j2,{double:true})}for(let df of [-1,1]){let k=at(r+d,f+df);if(k>=0&&(color(b[k])===o||k===s.ep&&b[at(r,f+df)]===(c==='w'?'p':'P')))push(k,k===s.ep&&!b[k]?{en:true}:{})}}
else{let ds=t==='n'?KN:t==='b'?DI:t==='r'?OR:KI;for(let [dr,dc] of ds){for(let z=1;z<8;z++){let j=at(r+z*dr,f+z*dc);if(!push(j)||t==='n'||t==='k')break}}
if(t==='k'&&i===(c==='w'?60:4)&&!check(s,c)){let k=c==='w'?'K':'k',q=c==='w'?'Q':'q',rook=c==='w'?'R':'r';if(s.rights.includes(k)&&b[i+3]===rook&&!b[i+1]&&!b[i+2]&&!attacked(s,i+1,o)&&!attacked(s,i+2,o))push(i+2,{castle:'k'});if(s.rights.includes(q)&&b[i-4]===rook&&!b[i-1]&&!b[i-2]&&!b[i-3]&&!attacked(s,i-1,o)&&!attacked(s,i-2,o))push(i-2,{castle:'q'})}}
}return moves}
function apply(s,m){let b=s.b.slice(),p=b[m.i],capt=b[m.j],rights=s.rights,ep=-1;b[m.i]=null;b[m.j]=m.pr?(s.turn==='w'?m.pr.toUpperCase():m.pr):p;if(m.en)b[m.j+(s.turn==='w'?8:-8)]=null;if(m.double)ep=(m.i+m.j)/2;if(m.castle){let ri=m.castle==='k'?m.i+3:m.i-4,rj=m.castle==='k'?m.i+1:m.i-1;b[rj]=b[ri];b[ri]=null}
if(p==='K')rights=rights.replace(/[KQ]/g,'');if(p==='k')rights=rights.replace(/[kq]/g,'');for(let [i,l] of [[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.i===i||m.j===i)rights=rights.replace(l,'');
return {b,turn:other(s.turn),rights,ep,half:p.toLowerCase()==='p'||capt||m.en?0:s.half+1,full:s.full+(s.turn==='b'?1:0)}}
function legal(s){return pseudo(s).filter(m=>!check(apply(s,m),s.turn))}
function uci(m){return sq(m.i)+sq(m.j)+(m.pr||'')}
function findMove(s,u){return legal(s).find(m=>uci(m)===u)}
function mat(s){return !legal(s).length&&check(s)}
function insufficient(s){let x=s.b.map((p,i)=>({p,i})).filter(x=>x.p&&x.p.toLowerCase()!=='k');return !x.length||x.length===1&&/[bn]/i.test(x[0].p)||x.every(x=>/b/i.test(x.p))&&new Set(x.map(x=>((x.i>>3)+x.i%8)%2)).size===1}
const vals={p:100,n:320,b:335,r:500,q:900,k:0};
function evaluate(s){let sum=0;for(let i=0;i<64;i++){let p=s.b[i];if(!p)continue;let t=p.toLowerCase(),c=color(p),r=i>>3,f=i%8,center=7-Math.abs(r-3.5)-Math.abs(f-3.5);let bonus=t==='n'?center*9:t==='b'?center*4:t==='p'?(c==='w'?6-r:r-1)*9+center*3:t==='q'?center*2:t==='r'?center:0;sum+=(c==='w'?1:-1)*(vals[t]+bonus)}return sum*(s.turn==='w'?1:-1)}
function order(s,ms){return ms.sort((a,b)=>score(b)-score(a));function score(m){return (s.b[m.j]?10*vals[s.b[m.j].toLowerCase()]-vals[s.b[m.i].toLowerCase()]:0)+(m.pr?800:0)+(m.castle?40:0)}}
function search(s,depth,a,b){let ms=legal(s);if(!ms.length)return check(s)?-100000-depth:0;if(insufficient(s)||s.half>=100)return 0;if(depth===0)return evaluate(s);for(let m of order(s,ms)){let v=-search(apply(s,m),depth-1,-b,-a);if(v>=b)return v;if(v>a)a=v}return a}
function botMove(s,depth=2){let ms=order(s,legal(s)),best=null,value=-Infinity;for(let m of ms){let v=-search(apply(s,m),depth-1,-Infinity,-value);if(v>value){best=m;value=v}}return best}
if(typeof module!=='undefined')module.exports={fromFEN,fen,legal,apply,check,mat,uci,findMove,botMove,insufficient,START,sq,ix};


let deadline=0,nodes=0;
function budgetSearch(s,d,a,b){if((++nodes&63)===0&&performance.now()>deadline)throw Error('budget');let ms=legal(s);if(!ms.length)return check(s)?-100000-d:0;if(insufficient(s)||s.half>=100)return 0;if(d===0)return evaluate(s);for(let m of order(s,ms)){let v=-budgetSearch(apply(s,m),d-1,-b,-a);if(v>=b)return v;if(v>a)a=v}return a}
self.onmessage=e=>{const s=fromFEN(e.data.fen),max=Math.min(3,Math.max(1,e.data.depth)),ms=order(s,legal(s));let best=ms[0]||null;deadline=performance.now()+1800;nodes=0;for(let depth=1;depth<=max;depth++){try{let value=-Infinity,candidate=best;for(let m of ms){if(performance.now()>deadline)throw Error('budget');let v=-budgetSearch(apply(s,m),depth-1,-Infinity,-value);if(v>value){value=v;candidate=m}}best=candidate}catch{break}}self.postMessage({move:best?uci(best):null})};
