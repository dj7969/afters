// Run by .github/workflows/answers.yml. Reads a report from ISSUE_BODY, checks each answer, writes reply.md.
// With APPLY=true it also adds verified tracks to community.js. Only database text is written, never what was typed.
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname,'..');
const src = ['data.js','community.js','engine.js','lookup.js'].map(f => fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const {BYID, judge, analyse, learn, levelOf} = vm.runInThisContext(`(()=>{${src}\nreturn {BYID, judge, analyse, learn, levelOf}})()`);
const apply = process.env.APPLY === 'true', safe = s => s.replace(/[|;`\\<>\r\n]/g,' ').replace(/\s+/g,' ').trim().slice(0,120), show = s => '`'+safe(s)+'`';
(async () => {
  const lines = (process.env.ISSUE_BODY||'').split(/\r?\n/).map(l => l.match(/^- (\w{1,8}) \| (.{1,80})$/)).filter(m => m && Object.hasOwn(BYID,m[1])).slice(0,10);
  const out = [], add = []; let human = 0, good = 0;
  for (const [,id,text] of lines) {
    const q = BYID[id]; if (judge(q,text).ok) { out.push(`- ${show(text)}: already in the game.`); continue; }
    const r = await analyse(q,text,20000);
    if (r.ok) { const t = {...r.ok, name:safe(r.ok.name), by:r.ok.by&&safe(r.ok.by), tier:levelOf(r.ok.depth)}, row = learn(t); good++; if (row) add.push([t.kind,row]);
      out.push(`- ${show(text)}: real. ${show(t.name)}${t.by?` by ${show(t.by)}, ${t.year}`:''}. ${t.fact}, so depth ${t.depth} of 100. ${apply?'Added.':'Ready to add.'}`); }
    else { human++; out.push(`- ${show(text)} for "${q.text}": ${r.down?'the databases did not answer':r.why==='vague'?'needs the artist name to be sure':r.why==='none'?'not found':'found, but could not confirm it fits'}. Needs a person to look.`); }
    await new Promise(f => setTimeout(f,1200));
  }
  if (apply && add.length) fs.appendFileSync(path.join(root,'community.js'), add.map(a => `DATA.${a[0]} += ${JSON.stringify(';'+a[1])};\n`).join(''));
  if (!lines.length) out.push('No answers found in this report.');
  if (!apply && good) out.push('', 'The site owner can add the verified ones by putting the `approved` label on this report.');
  fs.writeFileSync(path.join(root,'reply.md'), out.join('\n')+'\n');
  const o = `human=${human>0}\nwaiting=${!apply&&good>0}\n`; if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,o); else console.log(o+out.join('\n'));
})();
