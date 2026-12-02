// 1.3.1: проверка компьютера, JAVA_HOME для sdkmanager, подсказки .pon, шаблон «Понятный»
const test=require('node:test'), assert=require('node:assert'), fs=require('fs'), path=require('path'), os=require('os'), http=require('http');
const T=require('../app/tools.js'), D=require('../app/diag.js'), H=require('../app/ponhint.js'), NB=require('../app/nativebuild.js');
const JDK=['/workspace/sdk/jdk-17.0.20.1+1',process.env.JAVA_HOME].find(d=>d&&fs.existsSync(path.join(d,'bin','java'))&&T.javaMajor(d)>=17);
function oldJava(){ const d=fs.mkdtempSync(path.join(os.tmpdir(),'oldjava-')); fs.mkdirSync(path.join(d,'bin')); fs.writeFileSync(path.join(d,'bin','java'),'#!/bin/sh\necho \'java version "1.8.0_202"\' >&2\n',{mode:0o755}); return d }
test('javaMajor: старая Java 8, нет Java, JDK 17',{skip:process.platform==='win32'},()=>{ assert.equal(T.javaMajor(oldJava()),8); assert.equal(T.javaMajor('/нет/такой'),null); if(JDK) assert.ok(T.javaMajor(JDK)>=17) });
test('старая JAVA_HOME не попадает в сборку и в sdkmanager — подставляется проверенная JDK 17+',{skip:!JDK||process.platform==='win32'},()=>{ const save={...process.env}; try{ process.env.JAVA_HOME=oldJava(); process.env.PATH=path.join(JDK,'bin')+path.delimiter+save.PATH; T.rescan();
 const j=T.goodJdk(); assert.ok(j&&T.javaMajor(j.home)>=17,'нашлась JDK 17'); assert.equal(T.buildEnv().JAVA_HOME,j.home); const e=T.javaEnv(); assert.equal(e.JAVA_HOME,j.home); assert.ok(e.PATH.startsWith(path.join(j.home,'bin')));
 const L=D.toolChecks(T); const jh=L.find(i=>i.id==='javahome'); assert.equal(jh.level,'warn'); assert.match(jh.text,/старую Java 8/) }finally{ for(const k of Object.keys(process.env)) if(!(k in save)) delete process.env[k]; Object.assign(process.env,save); T.rescan() } });
test('нет подходящей Java — понятная ошибка вместо падения sdkmanager',{skip:process.platform==='win32'},()=>{ const save={...process.env}; try{ process.env.JAVA_HOME=oldJava(); process.env.PATH='/usr/bin:/bin'; process.env.IVANCODE_TOOLS=fs.mkdtempSync(path.join(os.tmpdir(),'tr-')); T.rescan();
 if(T.goodJdk()) return; assert.throws(()=>T.javaEnv(),/Java 17/); const jdk=D.toolChecks(T).find(i=>i.id==='jdk'); assert.equal(jdk.level,'bad'); assert.equal(jdk.fix.id,'install:jdk') }finally{ for(const k of Object.keys(process.env)) if(!(k in save)) delete process.env[k]; Object.assign(process.env,save); T.rescan() } });
test('нет частей SDK — предлагается докачать',{skip:!fs.existsSync('/workspace/sdk/android/platform-tools')||process.platform==='win32'},()=>{ const save={...process.env}; const sdk=fs.mkdtempSync(path.join(os.tmpdir(),'sdk-')); fs.symlinkSync('/workspace/sdk/android/platform-tools',path.join(sdk,'platform-tools')); fs.mkdirSync(path.join(sdk,'cmdline-tools','latest','bin'),{recursive:true}); fs.writeFileSync(path.join(sdk,'cmdline-tools','latest','bin','sdkmanager'),'#!/bin/sh\n',{mode:0o755});
 try{ process.env.ANDROID_HOME=sdk; delete process.env.ANDROID_SDK_ROOT; T.rescan(); const it=D.toolChecks(T).find(i=>i.id==='sdkparts'); assert.ok(it,'есть пункт'); assert.equal(it.level,'bad'); assert.deepEqual(it.miss,['platforms;android-35','build-tools;35.0.0']); assert.equal(it.fix.id,'sdkparts') }finally{ Object.assign(process.env,save); T.rescan() } });
test('неверные пути в переменных и недавних проектах',()=>{ const save={...process.env}; try{ process.env.GRADLE_HOME='/нет/gradle'; const L=D.toolChecks(T); assert.ok(L.some(i=>i.id==='env:GRADLE_HOME'&&i.level==='warn')); const d=D.diskChecks(T,{recent:['/нет/проекта'],root:'/нет/корня'}); assert.ok(d.some(i=>i.id==='recent')); assert.equal(d.find(i=>i.id==='root').level,'bad'); assert.ok(d.some(i=>/^disk:/.test(i.id))) }finally{ Object.assign(process.env,save); delete process.env.GRADLE_HOME; if(save.GRADLE_HOME) process.env.GRADLE_HOME=save.GRADLE_HOME } });
test('ИИ: отвечает / нет модели / неверный ключ / не отвечает',async()=>{ const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/bad/')){ r.writeHead(401); return r.end('{}') } r.writeHead(200,{'Content-Type':'application/json'}); r.end(JSON.stringify({data:[{id:'m1'},{name:'x',aliases:['m2']}]})) }); await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const b='http://127.0.0.1:'+srv.address().port;
 try{ const L=[...(await D.aiChecks({current:'e',providers:[{id:'e',name:'E',base:'http://127.0.0.1:1/v1',model:'m1',key:''}]})),...await D.aiChecks({current:'a',providers:[{id:'a',name:'A',base:b+'/v1',model:'m2',keyless:true},{id:'b',name:'B',base:b+'/v1',model:'нет',keyless:true,key:'k'},{id:'c',name:'C',base:b+'/bad/v1',model:'m1',keyless:true},{id:'d',name:'D',base:'http://127.0.0.1:1/v1',model:'m1',keyless:true},{id:'e',name:'E',base:b,model:'m1',key:''}].map(p=>({...p,key:p.key||(p.keyless?'unused':'')}))})];
  const g=id=>L.find(i=>i.id==='ai:'+id); assert.equal(g('a').level,'ok'); assert.equal(g('b').level,'warn'); assert.match(g('b').text,/нет в списке/); assert.equal(g('c').level,'bad'); assert.match(g('c').text,/ключ/); assert.match(g('d').text,/не отвечает/); assert.match(g('e').text,/нет ключа/) }finally{ srv.close() } });
test('интернет: понятная причина',()=>{ assert.match(D.netWhy({err:'getaddrinfo ENOTFOUND x'}),/DNS/); assert.match(D.netWhy({err:'TIMEOUT'}),/8 секунд/); assert.match(D.netWhy({err:'self signed certificate'}),/антивирус/) });
test('исправление «очистить временные файлы» и повторная проверка',async()=>{ const save=process.env.IVANCODE_TOOLS; process.env.IVANCODE_TOOLS=fs.mkdtempSync(path.join(os.tmpdir(),'tr-')); try{ fs.mkdirSync(path.join(T.TROOT(),'_dl')); fs.writeFileSync(path.join(T.TROOT(),'_dl','x.zip'),Buffer.alloc(1000)); let log=''; await D.fix(T,'clean',t=>log+=t); assert.ok(!fs.existsSync(path.join(T.TROOT(),'_dl'))); assert.match(log,/Освобождено/); const r=await D.runAll(T,{offline:true}); assert.ok(r.items.length>5) }finally{ if(save) process.env.IVANCODE_TOOLS=save; else delete process.env.IVANCODE_TOOLS } });
test('подсказки .pon: модули, методы, библиотека с автоподключением, свои имена, не мешают в строке',()=>{ let r=H.complete('','подключи "'); assert.deepEqual(r.items.map(i=>i.label).sort(),Object.keys(require('../app/ponstd.js')).map(k=>'стд/'+k).sort());
 r=H.complete('пусть с = [1]\n','с.'); assert.ok(r.items.some(i=>i.label==='добавь'&&/список/.test(i.detail)));
 r=H.complete('','рам'); const f=r.items.find(i=>i.label==='рамка'); assert.equal(f.addImport,'подключи "стд/консоль"\n'); assert.equal(r.word,'рам');
 r=H.complete('подключи "стд/консоль"\n','рам'); assert.equal(r.items.find(i=>i.label==='рамка').addImport,null);
 r=H.complete('пусть баланс = 0\nфункция пополни(с)\nконец\n','  бал'); assert.ok(r.items.some(i=>i.label==='баланс'&&i.kind==='variable')); assert.ok(r.items.some(i=>i.label==='пополни'));
 assert.equal(H.complete('','напиши "привет').items.length,0); assert.ok(H.complete('','напиши "{ба').items.length>0); assert.equal(H.complete('','# комм').items.length,0);
 assert.ok(H.complete('','').items.some(i=>i.label==='если'&&i.snippet)); assert.ok(H.complete('класс Т\n  функция ф()\n    это.имя = 1\n','    это.').items.some(i=>i.label==='имя'));
 assert.equal(H.lib().filter(f=>!f.doc).length,0,'у каждой функции библиотеки есть пояснение') });
test('шаблон «Понятный» в мастере: создаётся, определяется и запускается настоящим компилятором',async()=>{ const d=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'wz-')),'Моя копилка'); fs.mkdirSync(d); assert.equal(T.tpl('ponyatny',d,'Моя копилка'),'ponyatny'); assert.equal(T.detect(d),'ponyatny');
 const r=await NB.ponTry(fs.readFileSync(path.join(d,'программа.pon'),'utf8'),{input:'Оля\n'}); assert.ok(r.compiled,r.error); assert.match(r.out,/Моя копилка/); assert.match(r.out,/Привет, Оля!/);
 const r2=await NB.ponTry(fs.readFileSync(path.join(d,'программа.pon'),'utf8'),{input:'\n'}); assert.match(r2.out,/Привет, друг!/); assert.match(r2.out,/3 × 3 = 9/);
 const r3=await NB.ponTry(fs.readFileSync(path.join(d,'программа.pon'),'utf8'),{input:''}); assert.match(r3.out,/Ввод закончился/) });
test('строка «подключи» вставляется после других подключений или после комментариев',()=>{ assert.equal(H.importLine('# a\n# b\nподключи "стд/x"\nнапиши 1'),4); assert.equal(H.importLine('# a\nнапиши 1'),2); assert.equal(H.importLine('напиши 1'),1) });
test('Gradle находится и при старой JAVA_HOME (проверяется с проверенной Java)',{skip:!JDK||!fs.existsSync('/workspace/sdk/gradle-8.10.2/bin/gradle')||process.platform==='win32'},()=>{ const save={...process.env}; try{ process.env.JAVA_HOME=oldJava(); process.env.PATH=path.join(JDK,'bin')+path.delimiter+'/workspace/sdk/gradle-8.10.2/bin'+path.delimiter+save.PATH; T.rescan(); const g=T.found('gradle'); assert.ok(g.found,JSON.stringify(g.tried)); assert.match(g.version,/Gradle 8\.10/) }finally{ for(const k of Object.keys(process.env)) if(!(k in save)) delete process.env[k]; Object.assign(process.env,save); T.rescan() } });
test('JAVA_HOME не задана вовсе — Gradle всё равно проверяется с проверенной Java (ошибка 9009 из 1.3.0)',{skip:!JDK||!fs.existsSync('/workspace/sdk/gradle-8.10.2/bin/gradle')||process.platform==='win32'},()=>{ const save={...process.env}; try{ delete process.env.JAVA_HOME; process.env.PATH=path.join(JDK,'bin')+path.delimiter+'/workspace/sdk/gradle-8.10.2/bin'+path.delimiter+save.PATH; T.rescan(); assert.ok(T.found('gradle').found); assert.equal(T.buildEnv().JAVA_HOME,T.goodJdk().home) }finally{ for(const k of Object.keys(process.env)) if(!(k in save)) delete process.env[k]; Object.assign(process.env,save); T.rescan() } });
const WNODE='/workspace/node-bins/node-v20.19.2-win-x64/node.exe';
test('под wine: путь «C:\\Users\\Иван Дубль\\…\\ИванКод», .bat и папка из латиницы',{skip:!fs.existsSync(WNODE)||require('child_process').spawnSync('which',['wine']).status!==0},()=>{ const d=fs.mkdtempSync(path.join(os.tmpdir(),'wn-')); const r=require('child_process').spawnSync('bash',['-c',`wine "${WNODE}" test/wine/cyr-path.js > "${d}/o.txt" 2>/dev/null`],{cwd:path.join(__dirname,'..'),timeout:180000}); const o=fs.readFileSync(path.join(d,'o.txt'),'utf8'); assert.match(o,/RESULT PASS/,o) });

test('шаблоны «Ловец звёзд» и «Светофор» создаются и проверяются компилятором 2.9',async()=>{
  const T=require('../app/tools.js'), NB=require('../app/nativebuild.js');
  for(const [kind,file,re] of [['ponyatny-lovec','lovec2d.pon',/Ловец звёзд/],['ponyatny-svetofor','svetofor.pon',/Светофор/]]){
    const d=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'wz-')),kind);
    fs.mkdirSync(d); assert.equal(T.tpl(kind,d,'Пример'),kind);
    assert.equal(T.detect(d),'ponyatny');
    const src=fs.readFileSync(path.join(d,file),'utf8'); assert.match(src,re);
    const c=await NB.ponCheck(path.join(d,file)); assert.ok(c.ok,c.out);
  }
});
test('нативный запуск «Светофора» рисует кадр (Xvfb + SDL2)',{skip: process.platform!=='linux'||process.arch!=='x64'||!require('fs').existsSync('/usr/bin/xvfb-run')||!require('../app/nativebuild.js').ponBin()},async()=>{
  const T=require('../app/tools.js'), NB=require('../app/nativebuild.js');
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'svet-'));
  T.tpl('ponyatny-svetofor',d,'Светофор');
  const snap=path.join(d,'кадр.bmp');
  const r=await NB.ponRun(['запустить','svetofor.pon'],{cwd:d,env:{...process.env,PONYATNY_SNIMOK:snap,SDL_VIDEODRIVER:'dummy'},timeout:20000});
  // ponRun не использует xvfb; запускаем через xvfb-run, если нет дисплея
  if(!fs.existsSync(snap)){
    const cp=require('child_process');
    const p=cp.spawnSync('xvfb-run',['-a',NB.ponBin(),'запустить','svetofor.pon'],{cwd:d,encoding:'utf8',timeout:20000,env:{...process.env,PONYATNY_SNIMOK:snap}});
    assert.ok(fs.existsSync(snap)&&fs.statSync(snap).size>100,'нет снимка: '+(p.stdout||'')+(p.stderr||''));
  } else assert.ok(fs.statSync(snap).size>100);
});
