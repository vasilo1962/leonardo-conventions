import fs from 'node:fs';
const locales=JSON.parse(fs.readFileSync('content/i18n/minorwood.json','utf8'));
function load(path){if(path.startsWith("warn"))return locales[path.slice(4)].attention;if(path.startsWith('t'))return locales[path.slice(1)].strings;return fs.readFileSync(path.startsWith("site/")?path:"site/"+path,"utf8")}
function generate(l,load){
const [key,res,ex,cont,Q,no,yes,start,why,ask,show,stop,grand,high,control]=load('t'+l), s=load(l+'/smolen/index.html'),p=load(l+'/smolen-practice/index.html'),parse=s=>JSON.parse(s.split('id="exercise-data">')[1].split('</script>')[0]),ui=parse(p).ui, u=ui.locale,esc=t=>t.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'), desc=`Minorwood · 4♣ / 4♦ · ${key} · ${res} 1430 / 0314 · ${Q} · ${ex} (13) · ${u.exercises} (26)`,files={},add=(n,h)=>files[`site/${l}/${n}/index.html`]=h, sym={S:'♠',H:'♥',D:'♦',C:'♣',NT:'NT'},bid=b=>b[0]+sym[b.slice(1)], data={},vv=['1430','0314'],variant=(v,h)=>`<div data-rkcb-variant="${v}" hidden>${h}</div>`,trump=t=>`4${sym[t]} Minorwood`,group=n=>n%3===0?'0 / 3':n===2?'2':'1 / 4',explain=(q,v)=>{
let {hand:h,trump:t,keys:k,queen,stage,answer:a}=q,m=sym[t],last=bid(q.auction.at(-2).call),cards=Object.keys(h).filter(c=>h[c].includes('A')).map(c=>'A'+sym[c]);if(h[t].includes('K'))cards.push("K"+m)
let own=`${key} · ${cards.length}`+(cards.length?` (${cards.join(', ')})`:'')+'. ',reply=bid(a),qc='Q'+m
if(stage==='initial')return own+`${v} · ${reply} → ${group(k)} · ${qc} ${k===2?(queen?'✓':'✗'):'?'}.`
if(stage==='queen-ask')return own+`3NT → 18–19 HCP. ${last} → 1 (4 + 1 = 5). ${qc}? → ${reply}. `+ask
if(stage==='queen-reply')return `${last} → ${Q}? ${reply} → ${qc} `+(a==='5'+t?'✗.':a==='4NT'||a.startsWith('6')?'✓. '+show:`✓ + K${sym[a.slice(1)]}. `+show)
if(stage==='signoff')return own+`${last} → 2 · ${qc} ✗. 1 + 2 = 3/5. ${stop}`
if(stage==='grand')return own+`3NT → 18–19 HCP. 22 + 18 = 40. ${last} → A${t==='C'?'♦':'♣'}. ${grand} 5${m} + 3♠ + 3♥ + 2${t==='C'?'♦':'♣'} = 13.`
return own+`${q.hcp} HCP · ${qc} ✓ · ${last} → ${u.pass}. ${high}`
}
for(let v of vv){
let d=parse(load(`el/minorwood-${v}-practice/index.html`)),route=`minorwood-${v}-practice`,lesson=d.lessonHref
Object.assign(d,{route:l+'/'+route+'/',language:l,ui:{...ui,overcall:res,response:cont,overcallQuestion:u.question,responseQuestion:u.question,description:desc,agreements:start,locale:{...u,overcall:res,response:cont}}})
for(let q of d.questions){q.situation=trump(q.trump)+' · '+v;q.explanation=explain(q,v);for(let n of q.auctionNotes||[]){let b=bid(n.call);if(q.stage!=='high-count'){n.title='Inverted Minors';n.text=b+' · 10+ HCP · '+sym[q.trump]+' (fit).'}else if(b[0]==='2'){n.title='2/1 GF';n.text=b+' · 5+ '+sym[q.trump]+' · GF.'}else{n.title=b;n.text=control+' · '+trump(q.trump);n.href='../minorwood/#attention'}}}
data[v]=d.questions
let prefix=p.split('id="exercise-data">')[0].replaceAll('smolen-practice',route).replaceAll('../smolen/',lesson).replaceAll('Smolen',d.title).replace(/<meta name="description"[^>]+>/,`<meta name="description" content="${esc(desc)}">`).replace(/<p class="exercise-intro">.*?<\/p>/,`<p class="exercise-intro">${u.intro} ${start}</p>`).replace(/(data-mode="overcall"[^>]*>).*?<\/button>/,`$1${res}</button>`).replace(/(data-mode="response"[^>]*>).*?<\/button>/,`$1${cont}</button>`).replace(/(id="continue-responses"[^>]*>).*?<\/button>/,`$1${cont}</button>`).replace(/(id="exercise-progress"[^>]*>).*?<\/span>/,`$1${u.exercise} 1/10</span>`)
add(route,prefix+'id="exercise-data">'+JSON.stringify(d).replaceAll('<','\\u003c')+'</script>'+p.split('id="exercise-data">')[1].split('</script>')[1])
}
let h=s.split('<h2 id="when">')[0].replaceAll('smolen','minorwood').replaceAll('Smolen','Minorwood').replace(/<meta name="description"[^>]+>/,`<meta name="description" content="${esc(desc)}">`).replace('</head>',load('site/el/minorwood/index.html').match(/<link rel="stylesheet" href="\/conventions\/assets\/rkcb.css">[\s\S]*?<\/head>/)[0].replace('assets/rkcb.js','assets/minorwood-i18n.js'))
let names={examples:ex,responses:cont,overcalls:res}
for(let id in names)h=h.replace(new RegExp(`(href="#${id}">).*?</a>`),`$1${names[id]}</a>`)
let title=id=>`<h2 id="${id}">${names[id]||s.split(`<h2 id="${id}">`)[1].split('</h2>')[0]}</h2>`,say=b=>b.replace(/([1-7])(♣|♦|♥|♠|NT)/g,(_,n,m)=>n+' '+ui.suitNames[Object.keys(sym).find(k=>sym[k]===m)]),cell=b=>`<td><span aria-hidden="true" dir="ltr">${b}</span><span class="sr-only">${say(b)}</span></td>`,table=(head,rows)=>`<div class="table-wrap"><table dir="ltr"><thead><tr>${head.map(b=>`<th scope="col">${b}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(cell).join('')+'</tr>').join('')}</tbody></table></div>`
h+=title('when')+`<p>${start}</p><p dir="ltr"><strong>4♣</strong> · ${ui.suitNames.C} &nbsp; <strong>4♦</strong> · ${ui.suitNames.D}</p>`+title('purpose')+`<p>${why}</p>`+title('overcalls')
for(let [m,steps] of [['♣',['4♦','4♥','4♠','4NT']],['♦',['4♥','4♠','4NT','5♣']]])h+=`<h3>Minorwood 4${m}</h3>`+table([res,'1430','0314'],steps.map((b,i)=>[b,...[0,1].map(j=>i<2?group(i===j?1:0):`2 · Q${m} ${i===2?'✗':'✓'}`)]))
h+=`<fieldset class="rkcb-choice"><legend>Minorwood · 1430 / 0314</legend><div class="rkcb-options">${vv.map((v,i)=>`<label class="rkcb-option"><input type="radio" name="rkcb-variant" value="${v}" aria-controls="rkcb-details"><strong>${v}</strong><span dir="ltr">${i?'0 / 3 → 1 / 4':'1 / 4 → 0 / 3'}</span></label>`).join('')}</div></fieldset><p id="rkcb-selection-status" class="sr-only" role="status"></p><div id="rkcb-details" hidden>`+title('examples')
let blocks=load('site/el/minorwood/index.html').split('<h3>').filter(a=>/^\d/.test(a))
for(let [i,a] of blocks.entries()){
if(i===4)h+=title('responses')+`<h3>${Q}</h3><p>${ask}</p>`+table(['Minorwood',res,Q+' ?'],[['4♣','4♦','4♥'],['4♣','4♥','4♠'],['4♦','4♥','4♠'],['4♦','4♠','5♣']])+`<p>${Q} ✗ → 5♣ / 5♦</p><p>${Q} ✓ · ${show}</p>`
let t="CDCDCDCDCCDCD".replace(' ','')[i],m=sym[t], hand={},html=''
for(let [,suit,cards] of a.matchAll(/<div class="hand-row"><span aria-hidden="true" dir="ltr"><span class="[^"]*">(.+?)<\/span> ([^<]+)<\/span>/g)){let k=Object.keys(sym).find(k=>sym[k]===suit);hand[k]=cards;html+=`<div class="hand-row"><span aria-hidden="true" dir="ltr"><span class="${'♥♦'.includes(suit)?'red':''}">${suit}</span> ${cards}</span><span class="sr-only">${ui.suitNames[k]} · ${[...cards].map(c=>ui.rankNames[c]||c).join(', ')}</span></div>`}
if(Object.values(hand).join('').length!==13)throw Error(i)
h+=`<h3>${i+1}. Minorwood · 4${m}</h3>`
let tt=[...a.split('<div class="example-row">')[0].matchAll(/<table>([\s\S]*?)<\/table>/g)]
for(let [j,v] of vv.entries()){
let calls=[...tt[j%tt.length][1].matchAll(/<td[^>]*><span aria-hidden="true">(.*?)<\/span>/g)].map(x=>x[1].replace(/<[^>]+>/g,'').replace('Πάσο',u.pass).replace('ΝΤ','NT')),rows=[]
while(calls.length)rows.push(calls.splice(0,4))
let b=rows.flat().filter(c=>/^\d/.test(c)),q={...data[v][[0,5,4,9,10,13,16,19,20,22,23,24,25][i]],hand,trump:t},toCall=x=>x[0]+Object.keys(sym).find(k=>sym[k]===x.slice(1))
q.answer=toCall(b.at(-1));q.auction=[{call:toCall(b.at(-2))},{}];q.keys=[1,2,2,3][i];q.queen=hand[t].includes('Q')
h+=variant(v,table(['W','N','E','S'].map(c=>ui.positions[c]+(c==='S'?' ('+u.you+')':'')),rows)+`<p>${i<11?'* Inverted Minors · 2'+m+' · 10+ HCP · '+m+' (fit)':'* 2/1 GF · '+b[3]+' · '+control}</p><div class="example-row"><div class="hand">${html}</div><div class="example-explanation"><p>${i<4||i===5||i===6?'3NT · 18–19 HCP. ':''}${explain(q,v)}</p></div></div>`)
}}
h+=title('attention')+`<p>${load("warn"+l)}</p><p><a href="../inverted-minors/">Inverted Minors</a> · <a href="../minor-suit-transfers/">Minor Suit Transfers</a> · <a href="https://www.bridgewebs.com/lakechapala/BL%20Minorwood.pdf">Lake Chapala</a> · <a href="https://www.advinbridge.com/this-week-in-bridge/405">AdvinBridge</a></p></div></article>`+vv.map(v=>variant(v,`<aside class="play-online"><p>${res} (10) · ${cont} (16)</p><a class="play-button" href="../minorwood-${v}-practice/">${u.exercises} · Minorwood ${v}</a></aside>`)).join('')+s.slice(s.lastIndexOf('<aside class="play-online"'))
add('minorwood',h.replaceAll('Smolen','Minorwood').replace(/<meta property="og:description"[^>]+>/,`<meta property="og:description" content="${esc(desc)}">`))
let cat=load(l+'/conventions/index.html'),entry=cat.match(/<div class="convention-entry" data-convention="smolen".*?<\/div><\/div>/)[0].replaceAll('smolen','minorwood').replaceAll('Smolen','Minorwood').replace(/data-topics=".*?"/,'data-topics="minor-fit slam"').replace(/<button.*?<\/div><\/div>/,['minor-fit','slam'].map(k=>cat.match(new RegExp(`<button type="button" class="catalog-tag" data-topic="${k}".*?</button>`))[0]).join(' ')+'</div></div>')
add('conventions',cat.includes('data-convention="minorwood"')?cat:cat.replace('<div class="convention-entry" data-convention="multi-landy"',entry+'<div class="convention-entry" data-convention="multi-landy"'))
return files
}
for(const lang of Object.keys(locales))for(const [path,html] of Object.entries(generate(lang,load))){fs.mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});fs.writeFileSync(path,html)}
