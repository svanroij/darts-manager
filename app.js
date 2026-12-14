(() => {
  const KEY = 'darts-manager-v1';
  const root = document.querySelector('#app');
  const toast = document.querySelector('#toast');
  let state = load();
  let toastTimer;
  let showMatches = false;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
  }
  function persist() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function esc(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function flash(message) {
    toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }
  function id() { return Math.random().toString(36).slice(2, 10); }
  function newMatch(phase, a, b, bestOf, label) { return {id:id(),phase,a,b,bestOf,label,scoreA:'',scoreB:'',writer:'',done:false}; }
  function roundRobin(players, bestOf) {
    const circle = players.map((_, i) => i);
    if (circle.length % 2) circle.push(null);
    const rounds = [];
    for (let r=0; r<circle.length-1; r++) {
      const games=[];
      for (let i=0; i<circle.length/2; i++) {
        const x=circle[i], y=circle[circle.length-1-i];
        if (x != null && y != null) games.push({a:players[x],b:players[y]});
      }
      rounds.push(games);
      circle.splice(1,0,circle.pop());
    }
    const matches=[];
    rounds.forEach((games, r) => games.forEach((g, n) => matches.push(newMatch('pool',g.a,g.b,bestOf,`Ronde ${r+1} · Wedstrijd ${n+1}`))));
    assignPoolWriters(matches, players);
    return matches;
  }
  function assignPoolWriters(matches, players) {
    matches.forEach((m, i) => {
      if (m.writer) return;
      const next = matches.slice(i+1).find(x => !x.done);
      const eligible = players.filter(p => p !== m.a && p !== m.b);
      eligible.sort((p,q) => {
        const pNext = next && (next.a===p || next.b===p) ? 1 : 0;
        const qNext = next && (next.a===q || next.b===q) ? 1 : 0;
        return pNext-qNext || players.indexOf(p)-players.indexOf(q);
      });
      m.writer=eligible[0] || '';
    });
  }
  function standings() {
    if (!state) return [];
    const rows=state.players.map((name,index)=>({name,index,played:0,legsFor:0,legsAgainst:0,legDiff:0}));
    state.matches.filter(m=>m.phase==='pool'&&m.done).forEach(m=>{
      const a=rows[state.players.indexOf(m.a)], b=rows[state.players.indexOf(m.b)];
      if(!a||!b)return;
      const x=Number(m.scoreA),y=Number(m.scoreB); a.played++;b.played++;a.legsFor+=x;a.legsAgainst+=y;b.legsFor+=y;b.legsAgainst+=x;
    });
    rows.forEach(r=>r.legDiff=r.legsFor-r.legsAgainst);
    rows.sort((a,b)=>b.legDiff-a.legDiff || a.index-b.index);
    for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&rows[j].legDiff===rows[i].legDiff)j++;const tied=rows.slice(i,j);if(tied.length===2)tied.sort((a,b)=>directResult(a,b)||b.legsFor-a.legsFor||a.index-b.index);else if(tied.length>2)tied.sort((a,b)=>b.legsFor-a.legsFor||directResult(a,b)||a.index-b.index);rows.splice(i,tied.length,...tied);i=j;}
    return rows;
  }
  function directResult(a,b) {
    const match=state.matches.find(m=>m.phase==='pool'&&m.done&&((m.a===a.name&&m.b===b.name)||(m.a===b.name&&m.b===a.name)));
    if(!match)return 0;
    const aScore=match.a===a.name?Number(match.scoreA):Number(match.scoreB);
    const bScore=match.a===a.name?Number(match.scoreB):Number(match.scoreA);
    return bScore-aScore;
  }
  function poolComplete() { return state.matches.filter(m=>m.phase==='pool').every(m=>m.done); }
  function phaseComplete(phase) { const list=state.matches.filter(m=>m.phase===phase); return list.length>0&&list.every(m=>m.done); }
  function winner(m) { return Number(m.scoreA)>Number(m.scoreB)?m.a:m.b; }
  function loser(m) { return winner(m)===m.a?m.b:m.a; }
  function finalists() { return standings(); }
  function setup() {
    root.innerHTML=`<div class="hero"><div><div class="eyebrow">Jouw dartsavond, geregeld</div><h1>Een toernooi.<br>Iedereen aan de oche.</h1><p>Maak een poule, houd de stand bij en speel door tot de finale.</p></div><div class="hero-mark">01</div></div>
      <form class="panel" id="setup-form"><div class="setup-grid"><div><div class="field"><label for="tournament-name">Naam van het toernooi</label><input class="input" id="tournament-name" maxlength="42" placeholder="Bijv. Vrijdagavond darts" value="Dartsavond"></div>
      <div class="field"><label>Spelers <span class="hint">3 tot 6 spelers</span></label><div class="field" style="margin-bottom:10px"><select id="player-count" aria-label="Aantal spelers">${[3,4,5,6].map(n=>`<option value="${n}" ${n===4?'selected':''}>${n} spelers</option>`).join('')}</select></div><div class="player-list" id="player-list"></div></div></div>
      <div><div class="field"><label for="pool-bo">Best of voor de poule</label><select id="pool-bo">${[5,7,9].map(n=>`<option value="${n}">Best of ${n}</option>`).join('')}</select></div>
      <div class="toggle-row"><div class="toggle-copy"><strong>Schrijvers nodig</strong><small>Wijs automatisch een schrijver toe per wedstrijd.</small></div><input class="switch" id="writers" type="checkbox" checked></div>
      <p class="notice">De app bewaart dit toernooi op dit apparaat. Je kunt uitslagen later aanpassen.</p></div></div>
      <div class="actions"><button class="btn btn-primary" type="submit">Start toernooi <span aria-hidden="true">↗</span></button></div></form><div class="footer-note">Darts Manager 1.0 · Gegevens blijven op dit apparaat</div>`;
    const count=document.querySelector('#player-count');
    const renderNames=()=>{const n=Number(count.value);const host=document.querySelector('#player-list');host.innerHTML=Array.from({length:n},(_,i)=>`<div class="player-row"><span class="player-num">${String(i+1).padStart(2,'0')}</span><input class="input player-name" maxlength="24" placeholder="Speler ${i+1}" aria-label="Naam speler ${i+1}"></div>`).join('');};
    count.addEventListener('change',renderNames);renderNames();
    document.querySelector('#setup-form').addEventListener('submit',e=>{e.preventDefault();const names=[...document.querySelectorAll('.player-name')].map((x,i)=>x.value.trim()||`Speler ${i+1}`);if(new Set(names.map(x=>x.toLowerCase())).size!==names.length){flash('Gebruik voor iedere speler een unieke naam.');return;}const players=names;const matches=roundRobin(players,Number(document.querySelector('#pool-bo').value));if(!document.querySelector('#writers').checked)matches.forEach(m=>m.writer='');state={name:document.querySelector('#tournament-name').value.trim()||'Dartsavond',players,matches,finalsEnabled:false,writersEnabled:document.querySelector('#writers').checked,finalBo:5,createdAt:Date.now()};persist();render();});
  }
  function tournamentFinished() {
    return !!state && (state.finalsDeclined || (state.finalsEnabled && phaseComplete('final')));
  }
  function render() { if(!state){setup();return;} if(tournamentFinished()&&!showMatches){resultsPage();return;} tournament(); }
  function resultsPage() {
    const table=standings();
    const finals=state.matches.filter(m=>m.phase!=='pool');
    const final=finals.find(m=>m.phase==='final'&&m.done);
    const champion=final?winner(final):table[0]?.name;
    const runnerUp=final?loser(final):table[1]?.name;
    const semiLosers=state.matches.filter(m=>m.phase==='semi'&&m.done).map(loser);
    const podium=final
      ? `<div class="podium"><div class="podium-place champion"><span class="podium-medal">🏆</span><span class="eyebrow">Toernooiwinnaar</span><strong>${esc(champion)}</strong><span class="podium-score">${champion===final.a?final.scoreA:final.scoreB} – ${champion===final.a?final.scoreB:final.scoreA} tegen ${esc(runnerUp)}</span></div><div class="podium-place"><span class="podium-medal">🥈</span><span class="eyebrow">Tweede plaats</span><strong>${esc(runnerUp)}</strong><span class="podium-score">Finale · Best of ${final.bestOf}</span></div>${state.players.length===3?`<div class="podium-place"><span class="podium-medal">🥉</span><span class="eyebrow">Derde plaats</span><strong>${esc(table[2]?.name||'')}</strong><span class="podium-score">Poule afgerond</span></div>`:semiLosers.length?`<div class="podium-place"><span class="podium-medal">🥉</span><span class="eyebrow">Halvefinalisten</span><strong>${semiLosers.map(esc).join(' & ')}</strong><span class="podium-score">Gedeelde derde plaats</span></div>`:''}</div>`
      : `<div class="podium"><div class="podium-place champion"><span class="podium-medal">🏆</span><span class="eyebrow">Poulewinnaar</span><strong>${esc(champion||'')}</strong><span class="podium-score">Finales overgeslagen</span></div><div class="podium-place"><span class="podium-medal">🥈</span><span class="eyebrow">Tweede plaats</span><strong>${esc(runnerUp||'')}</strong><span class="podium-score">Eindstand van de poule</span></div></div>`;
    root.innerHTML=`<div class="hero"><div><div class="eyebrow">Toernooi afgerond</div><h1>${esc(state.name)}</h1><p>De uitslagen zijn binnen. Dit is het eindresultaat.</p></div><div class="top-actions"><button class="btn btn-secondary" id="show-matches">Bekijk wedstrijden</button><button class="btn btn-secondary" id="new-tournament">Nieuw toernooi</button></div></div>
      <section class="panel results-hero">${podium}</section>
      ${finals.length?`<div class="section-head"><h2>Finaleronde</h2></div><div class="match-list">${finals.map(m=>`<div class="result-match"><span>${esc(m.label)} · ${esc(m.a)} – ${esc(m.b)}</span><strong>${m.done?`${m.scoreA} – ${m.scoreB}`:'Nog niet gespeeld'}</strong></div>`).join('')}</div>`:''}
      <div class="section-head"><h2>Eindstand poule</h2><span class="muted">Gesorteerd op de afgesproken rangschikking</span></div><section class="panel"><div class="table-wrap"><table><thead><tr><th>#</th><th>Speler</th><th>Gespeeld</th><th>Legs +/−</th><th>Saldo</th></tr></thead><tbody>${table.map((r,i)=>`<tr><td class="rank">${i+1}</td><td>${esc(r.name)}</td><td>${r.played}</td><td>${r.legsFor} / ${r.legsAgainst}</td><td class="${r.legDiff>0?'diff-positive':r.legDiff<0?'diff-negative':''}">${r.legDiff>0?'+':''}${r.legDiff}</td></tr>`).join('')}</tbody></table></div></section><div class="footer-note">${esc(state.name)} · Darts Manager</div>`;
    document.querySelector('#show-matches').onclick=()=>{showMatches=true;render();};
    document.querySelector('#new-tournament').onclick=()=>confirmModal('Nieuw toernooi','Het huidige toernooi wordt vervangen. Je kunt dit niet ongedaan maken.','Nieuw toernooi',()=>{state=null;showMatches=false;localStorage.removeItem(KEY);render();});
  }
  function tournament() {
    const table=standings(); const first=state.matches.find(m=>!m.done);
    const next=first?`<div class="next-card"><div><span class="eyebrow">Volgende wedstrijd</span><div style="margin-top:7px"><strong>${esc(first.a)} <span class="muted">vs</span> ${esc(first.b)}</strong></div><div class="versus">${esc(first.label)} · Best of ${first.bestOf}</div></div><span class="phase-chip">${first.phase==='pool'?'Pouleronde':first.phase==='semi'?'Halve finale':'Finale'}</span></div>`:`<div class="empty">Alle wedstrijden zijn gespeeld. Een mooie avond darts!</div>`;
    const poolFinished=poolComplete();
    root.innerHTML=`<div class="hero"><div><div class="eyebrow">${state.finalsEnabled?'Toernooi in finale fase':poolFinished?'Poule afgerond':'Toernooi in uitvoering'}</div><h1>${esc(state.name)}</h1><p>${state.players.length} spelers <span aria-hidden="true">·</span> Poule best of ${state.matches.find(m=>m.phase==='pool')?.bestOf||5} <span aria-hidden="true">·</span> ${state.writersEnabled?'Schrijvers aan':'Geen schrijvers'}</p></div><div class="top-actions"><button class="btn btn-secondary" id="new-tournament">Nieuw</button><button class="btn btn-secondary" id="edit-names">Spelers</button></div></div>
      ${tournamentFinished()?'<button class="btn btn-primary result-return" id="show-results">Bekijk einduitslag</button>':''}
      <div class="content-grid"><section class="panel"><div class="section-head" style="margin:0 0 16px"><h2>Stand</h2><span class="badge">${poolFinished?'Poule klaar':'Live'}</span></div><div class="table-wrap"><table><thead><tr><th>#</th><th>Speler</th><th>Gespeeld</th><th>Legs +/−</th><th>Saldo</th></tr></thead><tbody>${table.map((r,i)=>`<tr><td class="rank">${i+1}</td><td>${esc(r.name)}</td><td>${r.played}</td><td>${r.legsFor} / ${r.legsAgainst}</td><td class="${r.legDiff>0?'diff-positive':r.legDiff<0?'diff-negative':''}">${r.legDiff>0?'+':''}${r.legDiff}</td></tr>`).join('')}</tbody></table></div><p class="notice">Rangschikking: legsaldo, onderling resultaat en daarna meeste gewonnen legs. Geen punten.</p></section>
      <section class="panel"><div class="section-head" style="margin:0 0 16px"><h2>Speeloverzicht</h2><span class="badge">${state.matches.filter(m=>m.done).length}/${state.matches.length} klaar</span></div>${next}</section></div>
      <div class="section-head"><h2>Poulematches</h2><span class="muted">${state.matches.filter(m=>m.phase==='pool').length} wedstrijden</span></div><div class="match-list">${state.matches.filter(m=>m.phase==='pool').map(matchCard).join('')}</div>
      ${poolFinished?finalsPanel():''}<div class="footer-note">Automatisch opgeslagen op dit apparaat</div>`;
    bindMatches();
    document.querySelector('#new-tournament').onclick=()=>confirmModal('Nieuw toernooi','Het huidige toernooi wordt vervangen. Je kunt dit niet ongedaan maken.','Nieuw toernooi',()=>{state=null;localStorage.removeItem(KEY);render();});
    document.querySelector('#edit-names').onclick=editPlayers;
    const show=document.querySelector('#show-results');if(show)show.onclick=()=>{showMatches=false;render();};
    const accept=document.querySelector('#accept-finals');if(accept)accept.onclick=chooseFinalFormats;
    const skip=document.querySelector('#skip-finals');if(skip)skip.onclick=()=>confirmModal('Toernooi afronden?','De poule wordt het eindresultaat van dit toernooi.','Toernooi afronden',()=>{state.finalsEnabled=false;state.finalsDeclined=true;showMatches=false;persist();render();});
  }
  function matchCard(m) {
    const writable=state.writersEnabled;
    return `<article class="match-card" data-match="${m.id}"><div class="match-top"><span class="match-title">${esc(m.label)} <span class="phase-chip">Best of ${m.bestOf}</span></span><span class="match-state">${m.done?'Gespeeld':'Nog te spelen'}</span></div><div class="match-body"><span class="match-player">${esc(m.a)}</span><div class="score-control"><input class="score" type="number" min="0" max="${Math.floor(m.bestOf/2)+1}" inputmode="numeric" value="${esc(m.scoreA)}" aria-label="Legs ${esc(m.a)}" data-side="a"><span class="score-sep">–</span><input class="score" type="number" min="0" max="${Math.floor(m.bestOf/2)+1}" inputmode="numeric" value="${esc(m.scoreB)}" aria-label="Legs ${esc(m.b)}" data-side="b"></div><span class="match-player">${esc(m.b)}</span></div>${writable?`<div class="writer">Schrijver <input class="writer-input" aria-label="Schrijver" value="${esc(m.writer)}" placeholder="Toewijzen"></div>`:''}</article>`;
  }
  function finalsPanel() {
    if(state.finalsDeclined)return `<div class="section-head"><h2>Finales</h2></div><div class="panel"><div class="empty">Finales overgeslagen. Het toernooi is afgerond.</div></div>`;
    if(!state.finalsEnabled)return `<div class="section-head"><h2>Finales</h2></div><div class="panel"><div class="eyebrow">Poule afgerond</div><h2 style="font:600 19px 'Space Grotesk';margin:9px 0">Nog een ronde om de prijzen?</h2><p class="muted">Wil je halve finales en een finale spelen?</p><div class="actions"><button class="btn btn-secondary" id="skip-finals">Nee, afronden</button><button class="btn btn-primary" id="accept-finals">Ja, finales spelen</button></div></div>`;
    const finals=state.matches.filter(m=>m.phase!=='pool');
    return `<div class="section-head"><h2>Finales</h2><span class="muted">Finale best of ${state.finalBo}</span></div><div class="match-list">${finals.map(matchCard).join('')}</div>`;
  }
  function bindMatches() {
    document.querySelectorAll('.match-card').forEach(card=>{
      const match=state.matches.find(x=>x.id===card.dataset.match);
      card.querySelectorAll('.score').forEach(input=>input.addEventListener('change',()=>saveScore(match,card)));
      const writer=card.querySelector('.writer-input');if(writer)writer.addEventListener('change',()=>{match.writer=writer.value.trim();persist();flash('Schrijver bijgewerkt.');});
    });
  }
  function saveScore(match,card) {
    const a=card.querySelector('[data-side="a"]'),b=card.querySelector('[data-side="b"]');let x=a.value===''?null:Number(a.value),y=b.value===''?null:Number(b.value);const target=Math.floor(match.bestOf/2)+1;
    if(x===null&&y===null){match.scoreA='';match.scoreB='';match.done=false;invalidateFollowing(match);persist();render();return;}
    if(x===null||y===null){flash('Vul beide uitslagen in.');return;}
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||Math.max(x,y)!==target||x===y){flash(`Ongeldige uitslag: Best of ${match.bestOf} eindigt zodra iemand ${target} legs heeft.`);return;}
    match.scoreA=x;match.scoreB=y;match.done=true;invalidateFollowing(match);
    if(match.phase==='semi'&&match.label==='Halve finale 1'&&state.players.length===5&&state.writersEnabled){const second=state.matches.find(m=>m.phase==='semi'&&m.label==='Halve finale 2');if(second)second.writer=loser(match);}
    persist();
    if(match.phase==='semi'&&phaseComplete('semi'))addFinal();else {if(match.phase==='final'&&phaseComplete('final'))showMatches=false;render();}flash('Uitslag opgeslagen.');
  }
  function invalidateFollowing(match) {
    if(match.phase==='pool'){state.matches=state.matches.filter(m=>m.phase==='pool');state.finalsEnabled=false;state.finalsDeclined=false;}
    if(match.phase==='semi')state.matches=state.matches.filter(m=>m.phase!=='final');
  }
  function chooseFinalFormats(){
    const n=state.players.length;const el=document.createElement('div');el.className='modal-backdrop';el.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>Speelregels finales</h2><p>De beste ${n===3?'2':'4'} spelers uit de poule gaan door. Kies de lengte per finaleronde.</p>${n===3?'':`<div class="field"><label for="semi-format">Halve finales</label><select id="semi-format">${[5,7,9].map(v=>`<option value="${v}">Best of ${v}</option>`).join('')}</select></div>`}<div class="field"><label for="final-format">${n===3?'Finale':'Grote finale'}</label><select id="final-format">${[5,7,9].map(v=>`<option value="${v}">Best of ${v}</option>`).join('')}</select></div><div class="modal-actions"><button class="btn btn-secondary" data-close>Annuleren</button><button class="btn btn-primary" data-start>Start finales</button></div></div>`;document.body.appendChild(el);el.querySelector('[data-close]').onclick=()=>el.remove();el.querySelector('[data-start]').onclick=()=>{state.semiBo=n===3?null:Number(el.querySelector('#semi-format').value);state.finalBo=Number(el.querySelector('#final-format').value);el.remove();startFinals();};
  }
  function startFinals() {
    const ranked=finalists();const n=state.players.length;const target=n===3?2:4;
    if(n===3){const final=newMatch('final',ranked[0].name,ranked[1].name,state.finalBo,'Finale');final.writer=ranked[2].name;state.matches.push(final);}
    else {
      const first=newMatch('semi',ranked[0].name,ranked[3].name,state.semiBo,'Halve finale 1');
      const second=newMatch('semi',ranked[1].name,ranked[2].name,state.semiBo,'Halve finale 2');
      if(n===4){first.writer=ranked[2].name;second.writer=ranked[3].name;}
      if(n===5){first.writer=ranked[4].name;}
      if(n===6){first.writer=ranked[5].name;second.writer=ranked[4].name;}
      state.matches.push(first,second);
    }
    if(!state.writersEnabled)state.matches.filter(m=>m.phase!=='pool').forEach(m=>m.writer='');
    state.finalsEnabled=true;persist();render();
  }
  function addFinal() {
    if(state.matches.some(m=>m.phase==='final'))return;
    const semis=state.matches.filter(m=>m.phase==='semi');const final=newMatch('final',winner(semis[0]),winner(semis[1]),state.finalBo,'Finale');if(state.writersEnabled)final.writer=loser(semis[1]);state.matches.push(final);persist();render();
  }
  function confirmModal(title,body,action,callback) {
    document.querySelector('.modal-backdrop')?.remove();const el=document.createElement('div');el.className='modal-backdrop';el.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><p>${esc(body)}</p><div class="modal-actions"><button class="btn btn-secondary" data-close>Annuleren</button><button class="btn btn-primary" data-go>${esc(action)}</button></div></div>`;document.body.appendChild(el);el.querySelector('[data-close]').onclick=()=>el.remove();el.onclick=e=>{if(e.target===el)el.remove();};el.querySelector('[data-go]').onclick=()=>{el.remove();callback();};
  }
  function editPlayers() {
    const names=state.players.slice();const el=document.createElement('div');el.className='modal-backdrop';el.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>Spelers aanpassen</h2><p>De nieuwe namen worden ook bijgewerkt bij gespeelde wedstrijden.</p><div class="field">${names.map((n,i)=>`<input class="input edit-name" style="margin-bottom:8px" value="${esc(n)}" aria-label="Speler ${i+1}">`).join('')}</div><div class="modal-actions"><button class="btn btn-secondary" data-close>Annuleren</button><button class="btn btn-primary" data-save>Opslaan</button></div></div>`;document.body.appendChild(el);el.querySelector('[data-close]').onclick=()=>el.remove();el.querySelector('[data-save]').onclick=()=>{const next=[...el.querySelectorAll('.edit-name')].map(x=>x.value.trim());if(next.some(x=>!x)||new Set(next.map(x=>x.toLowerCase())).size!==next.length){flash('Namen moeten ingevuld en uniek zijn.');return;}const map=new Map(state.players.map((n,i)=>[n,next[i]]));state.players=next;state.matches.forEach(m=>{m.a=map.get(m.a)||m.a;m.b=map.get(m.b)||m.b;m.writer=map.get(m.writer)||m.writer;});persist();el.remove();render();flash('Spelers bijgewerkt.');};
  }
  render();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
