const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {createServer} = require('node:http');
const {readFile, writeFile, mkdtemp} = require('node:fs/promises');
const {join, extname} = require('node:path');
const {tmpdir} = require('node:os');
const {setTimeout: pause} = require('node:timers/promises');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
let demo = false;
let complete = true;
let saved;
const base = {
  nomeResponsavel:'Ana QA', nomeStartup:'Altura QA', cnpj:'11222333000181', fase:'Tração',
  segmentoId:1, segmentosSecundarios:[2], descricao:'Plataforma que ajuda escolas a organizar suas atividades.',
  dataFundacao:'2023-02-01', siteUrl:'https://example.com/startflow', linkedinUrl:'https://www.linkedin.com/company/startflow',
  videoPitchUrl:'https://youtu.be/bIGWa3c3qRw', localizacao:'São Paulo, SP', cidade:'São Paulo', estado:'SP',
  latitude:null, longitude:null, imagemPerfil:null,
  rodada:{valorAlvo:350000,valorCaptado:1234.56,percentualEquityOferecido:10,status:'aberta',dataFim:null},
  tracao:{mesReferencia:new Date().toISOString().slice(0,7),receitaMensal:1234.56,mrr:null,clientesAtivos:2,pilotosAtivos:null,crescimentoMensal:null,evidenciaTracao:'Dois clientes contrataram nossos serviços no último mês.'},
};
const server = createServer(async (req,res)=>{
  try {
    const path = new URL(req.url,'http://localhost').pathname;
    if(path.startsWith('/api/')){
      if(path==='/api/me/startup-profile' && req.method==='PUT'){
        const chunks=[]; for await(const chunk of req)chunks.push(chunk);
        saved=JSON.parse(Buffer.concat(chunks));
      }
      const responses={
        '/api/me':{id:'qa',nome:base.nomeResponsavel,tipo:'startup',perfilCompleto:complete,demo},
        '/api/me/startup-profile':saved ?? base,
        '/api/segments':[{id:1,nome:'Tecnologia'},{id:2,nome:'Finanças'},{id:3,nome:'Educação'},{id:4,nome:'Energia e sustentabilidade'}],
        '/api/notifications':[], '/api/notifications/unread-count':{naoLidas:0},
      };
      res.setHeader('Content-Type','application/json');
      return res.end(JSON.stringify(responses[path] ?? {}));
    }
    const file=extname(path)?path:'/index.html';
    res.setHeader('Content-Type',mime[extname(file)] ?? 'application/octet-stream');
    res.end(await readFile(join('dist',file)));
  }catch{res.writeHead(404).end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const dir=await mkdtemp(join(tmpdir(),'altura-edit-'));
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank',
  ],{stdio:'ignore',windowsHide:true});
  let ws;
  try {
    let port;
    for(let i=0;i<75&&!port;i++){
      try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{await pause(100);}
    }
    assert.ok(port);
    const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
    let id=0;const pending=new Map();
    ws.addEventListener('message',event=>{
      const msg=JSON.parse(event.data),pair=pending.get(msg.id);
      if(!pair)return;pending.delete(msg.id);msg.error?pair.reject(Error(JSON.stringify(msg.error))):pair.resolve(msg.result);
    });
    const cdp=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
    const run=async expression=>{
      const out=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
      if(out.exceptionDetails)throw Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text);
      return out.result.value;
    };
    const until=async expression=>{for(let i=0;i<80;i++){if(await run(expression))return;await pause(75);}throw Error(expression);};
    const resize=(width)=>cdp('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:width<500});
    const press=selector=>run('document.querySelector('+JSON.stringify(selector)+').click()');
    const section=index=>press('.startup-profile-sections button:nth-child('+index+')');
    const nav=path=>cdp('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+path});
    const capture=async label=>{
      await run('window.scrollTo({top:0,behavior:"instant"})');
      const {data}=await cdp('Page.captureScreenshot');
      const file=join(tmpdir(),'altura-edit-'+label+'.png');await writeFile(file,Buffer.from(data,'base64'));console.log(file);
    };
    const session=JSON.stringify({user:{id:'qa',email:'qa@example.test'},accessToken:'qa',expiresAt:Date.now()+600000});
    await cdp('Page.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("altura.auth.session",'+JSON.stringify(session)+');window.WebSocket=class{close(){}}'});
    await resize(1440);
    await nav('/editar-perfil');
    await until('Boolean(document.querySelector(".startup-profile-form"))');
    assert.equal(await run('document.querySelector(".startup-profile-container").clientWidth'),940);
    assert.equal(await run('document.querySelector("h1").textContent'),'Editar perfil da startup');
    await section(3);
    assert.equal(await run('document.querySelector(".startup-complements-heading").textContent'),'Presença digital');
    assert.equal(await run('document.querySelector("#startup-field-localizacao").value'),'São Paulo, SP');
    assert.equal(await run('document.querySelectorAll(".startup-complements .optional-field-label").length'),5);
    await run('document.fonts.ready.then(()=>true)');
    await run('document.querySelector(".startup-profile-heading-art img").decode().then(()=>true)');
    await capture('complements-desktop');
    await press('.startup-complements-segments button:nth-child(2)');
    assert.equal(await run('document.querySelector(".startup-complements-segments button:nth-child(2)").ariaPressed'),'true');
    assert.equal(await run('document.querySelector(".startup-profile-status").textContent'),'Alterações não salvas');
    await press('.startup-profile-preview-disclosure summary');
    assert.ok(await run('document.querySelector(".startup-profile-preview-disclosure").open'));
    await press('.startup-profile-preview-disclosure summary');
    await resize(320);
    assert.ok(await run('document.documentElement.scrollWidth <= innerWidth'));
    assert.equal(await run('getComputedStyle(document.querySelector(".startup-complements-links")).gridTemplateColumns.split(" ").length'),1);
    await capture('complements-mobile');
    await section(4);
    assert.equal(await run('document.querySelector("#startup-field-valorCaptado").value'),'1.234,56');
    assert.equal(await run('document.querySelectorAll(".startup-profile-round img, .startup-profile-traction h3 img").length'),2);
    await press('.startup-profile-footer button[type=submit]');
    await until('location.pathname === "/app"');
    assert.deepEqual(saved.segmentosSecundarios,[2,3]);
    assert.equal(saved.rodada.valorCaptado,1234.56);
    assert.equal(saved.localizacao,base.localizacao);
    demo=true;
    await nav('/editar-perfil');
    await until('Boolean(document.querySelector(".startup-profile-form"))');
    await section(3);
    assert.ok(await run('document.querySelector(".startup-complements-segments button").matches(":disabled")'));
    assert.equal(await run('document.querySelectorAll(".startup-profile-footer").length'),0);
    complete=false;
    demo=false;
    await resize(1440);
    await nav('/onboarding');
    await until('Boolean(document.querySelector(".startup-profile-steps"))');
    assert.equal(await run('document.querySelector(".startup-profile-container").clientWidth'),940);
    console.log('Profile editing, complements, responsive layout, preview, demo, save and onboarding width passed');
  }finally{ws?.close();chrome.kill();server.closeAllConnections();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
