import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Trophy, ShieldCheck, LockKeyhole, Plus, CalendarDays, Users, ArrowLeft, Pencil, Trash2, Check, X, RefreshCw, ListOrdered, Swords, LogOut, AlertTriangle, Link2, Copy, TrendingUp, UserRound, History } from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
const byName = (a,b) => a.player_name.localeCompare(b.player_name, 'es');

function matchDone(m) { return m.result_status === 'no_points_draw' || (m.home_score !== null && m.away_score !== null); }
function gameOutcome(m, mineScore, opponentScore) {
  if (m.result_status==='no_points_draw') return 'administrative';
  if (!matchDone(m)) return 'pending';
  if (mineScore>opponentScore) return 'win';
  if (mineScore<opponentScore) return 'loss';
  return 'draw';
}
const outcomeLabel = {pending:'Pendiente',win:'Victoria',loss:'Derrota',draw:'Empate',administrative:'No disputado · 0 puntos'};

function computeStandings(participants, matches) {
  const stats = new Map(participants.map(p => [p.id, { ...p, pj:0, pg:0, pe:0, pp:0, gf:0, gc:0, pts:0 }]));
  matches.filter(m => m.result_status !== 'no_points_draw' && m.home_score !== null && m.away_score !== null).forEach(m => {
    const h = stats.get(m.home_id), a = stats.get(m.away_id);
    if (!h || !a) return;
    h.pj++; a.pj++; h.gf+=m.home_score; h.gc+=m.away_score; a.gf+=m.away_score; a.gc+=m.home_score;
    if(m.home_score > m.away_score){h.pg++;h.pts+=3;a.pp++;}
    else if(m.home_score < m.away_score){a.pg++;a.pts+=3;h.pp++;}
    else {h.pe++;a.pe++;h.pts++;a.pts++;}
  });
  return [...stats.values()].map(s => ({...s, pts: s.pts, dg:s.gf-s.gc})).sort((a,b)=>b.pts-a.pts||b.dg-a.dg||b.gf-a.gf||a.player_name.localeCompare(b.player_name,'es'));
}

function PositionChart({participants, matches}) {
  const dates = [...new Set(matches.map(m=>m.round_number))].sort((a,b)=>a-b);
  const [selected, setSelected] = useState([]);
  const ids = participants.map(p=>p.id);
  useEffect(()=>setSelected(ids),[ids.join(',')]);
  const roundsDone = dates.filter(n=>matches.some(m=>m.round_number===n && matchDone(m)));
  const series = roundsDone.map(n=>{
    const table = computeStandings(participants,matches.filter(m=>m.round_number<=n));
    return Object.fromEntries(table.map((p,i)=>[p.id,i+1]));
  });
  const w=820,h=320,left=42,right=20,top=20,bottom=40,cols=Math.max(1,roundsDone.length-1),maxRank=Math.max(2,participants.length);
  const x = i=>left+(i/cols)*(w-left-right);
  const y = pos=>top+((pos-1)/(maxRank-1))*(h-top-bottom);
  const colors=['#e11d2e','#3b82f6','#f59e0b','#10b981','#a855f7','#06b6d4','#f97316','#d946ef','#84cc16','#ffffff'];
  if(!roundsDone.length)return <div className="empty small">El gráfico aparecerá cuando se registre el primer resultado.</div>;
  return <div className="chart-container"><div className="chart-options">{participants.map((p,i)=><label key={p.id} className="chart-toggle"><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(current=>e.target.checked?[...current,p.id]:current.filter(id=>id!==p.id))}/><span className="chart-dot" style={{background:colors[i%colors.length]}}/>{p.player_name}</label>)}</div><div className="chart-scroll"><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Evolución de posiciones por fecha" className="position-svg">{Array.from({length:maxRank},(_,i)=><g key={i}><line x1={left} x2={w-right} y1={y(i+1)} y2={y(i+1)} stroke="#424249" strokeDasharray="3 5"/><text x={left-12} y={y(i+1)+4} fill="#bdbdc4" fontSize="12" textAnchor="end">{i+1}º</text></g>)}{roundsDone.map((n,i)=><text key={n} x={x(i)} y={h-10} fill="#bdbdc4" fontSize="12" textAnchor="middle">F{n}</text>)}{participants.map((p,index)=>selected.includes(p.id)&&<g key={p.id}><polyline points={series.map((r,i)=>`${x(i)},${y(r[p.id])}`).join(' ')} fill="none" stroke={colors[index%colors.length]} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>{series.map((r,i)=><circle key={i} cx={x(i)} cy={y(r[p.id])} r="4" fill={colors[index%colors.length]}><title>{p.player_name} · Fecha {roundsDone[i]} · Posición {r[p.id]}</title></circle>)}</g>)}</svg></div><p className="footnote">1.º está arriba. Las posiciones se recalculan con los resultados registrados hasta cada fecha; las fechas parcialmente jugadas muestran una clasificación provisoria.</p></div>;
}

function App() {
  const [tournaments, setTournaments] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [matches, setMatches] = useState([]);
  const [password, setPassword] = useState(sessionStorage.getItem('pes6-password') || '');
  const [authenticated, setAuthenticated] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTournamentOpen, setEditTournamentOpen] = useState(false);
  const [newTournament, setNewTournament] = useState({name:'', season:'', max_participants:12,format:'single',playoff_spots:0});
  const [newPlayer, setNewPlayer] = useState({player_name:'',team_name:'',player_id:''});
  const [savedPlayers, setSavedPlayers] = useState([]);
  const [historyRows, setHistoryRows] = useState(null);
  const [profileId, setProfileId] = useState('');
  const [rivalId, setRivalId] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [editingMatch, setEditingMatch] = useState(null);
  const [round, setRound] = useState(1);
  const [tab, setTab] = useState('tabla');
  const [tournamentPlayerId, setTournamentPlayerId] = useState(null);
  const [roundFilter, setRoundFilter] = useState('total');
  const [showFullTable, setShowFullTable] = useState(false);
  const [finalEditOpen, setFinalEditOpen] = useState(false);
  const [finalDraft, setFinalDraft] = useState({first_id:'',second_id:'',first_score:'',second_score:''});

  async function readPlayers() {
    if(!supabase)return;
    const {data,error:e}=await supabase.from('players').select('id,name').order('name').limit(1000);
    if(e)setError(`No se pudieron cargar los jugadores: ${e.message}`);
    else setSavedPlayers(data||[]);
  }
  async function fetchAll(table) {
    let rows=[];
    for(let offset=0;offset<100000;offset+=1000){
      const {data,error:e}=await supabase.from(table).select('*').range(offset,offset+999);
      if(e)throw e;
      rows=rows.concat(data||[]);
      if(!data||data.length<1000)break;
    }
    return rows;
  }
  async function readHistory() {
    if(!supabase)return;
    setHistoryLoading(true);
    try {
      const [allParticipants,allMatches]=await Promise.all([fetchAll('participants'),fetchAll('matches')]);
      setHistoryRows({participants:allParticipants,matches:allMatches});
    } catch(e){setError(`Error cargando historial: ${e.message}`);}
    finally{setHistoryLoading(false);}
  }
  async function readAll(quiet=false) {
    if(!supabase) return;
    if(!quiet) setLoading(true);
    try {
      const {data, error:e} = await supabase.from('tournaments').select('*').order('created_at',{ascending:false});
      if(e) throw e;
      setTournaments(data||[]);
    } catch(e){setError(`No se pudieron cargar los torneos: ${e.message}`);}
    finally {if(!quiet) setLoading(false);}
  }
  async function readTournament(id,quiet=false) {
    if(!supabase || !id) return;
    if(!quiet) setLoading(true);
    try {
      const [a,b,c] = await Promise.all([
        supabase.from('tournaments').select('*').eq('id',id).single(),
        supabase.from('participants').select('*').eq('tournament_id',id).order('created_at'),
        supabase.from('matches').select('*').eq('tournament_id',id).order('round_number').order('created_at')
      ]);
      if(a.error||b.error||c.error) throw a.error||b.error||c.error;
      setChosen(a.data);setParticipants(b.data||[]);setMatches(c.data||[]);
      if(!quiet)setRound([...new Set((c.data||[]).map(m=>m.round_number))].sort((x,y)=>x-y).find(n=>(c.data||[]).some(m=>m.round_number===n&&!matchDone(m))) ?? Math.max(1,...(c.data||[]).map(m=>m.round_number)));
    } catch(e){setError(`No se pudo cargar el torneo: ${e.message}`);}
    finally {if(!quiet) setLoading(false);}
  }
  useEffect(()=>{
    readAll();readPlayers();
    const handleHistory = () => {
      const id = window.location.pathname.match(/^\/torneo\/([0-9a-f-]{36})\/?$/i)?.[1];
      if(id){readTournament(id);}else{setChosen(null);setParticipants([]);setMatches([]);setRound(1);setTournamentPlayerId(null);setTab('tabla');}
    };
    handleHistory();
    window.addEventListener('popstate',handleHistory);
    return ()=>window.removeEventListener('popstate',handleHistory);
  },[]);
  useEffect(()=>{
    if(!supabase || !password) return;
    supabase.functions.invoke('manage',{body:{password,action:'verify',data:{}}}).then(({error:e,data})=>{
      if(!e && data?.ok) setAuthenticated(true);
      else {setAuthenticated(false);setPassword('');sessionStorage.removeItem('pes6-password');}
    });
  },[]);
  useEffect(()=>{
    if(!supabase)return;
    const timer=setInterval(()=>{if(chosen) readTournament(chosen.id,true); else readAll(true);},20000);
    return ()=>clearInterval(timer);
  },[chosen?.id]);
  const participantsById = useMemo(()=>Object.fromEntries(participants.map(p=>[p.id,p])),[participants]);
  const rounds = useMemo(()=>[...new Set(matches.map(m=>m.round_number))].sort((a,b)=>a-b),[matches]);
  const mid = chosen?.format==='double' ? (rounds.length/2) : rounds.length;
  const filteredMatches = roundFilter==='total' ? matches : matches.filter(m=>roundFilter==='first' ? m.round_number<=mid : m.round_number>mid);
  const standings = useMemo(()=>computeStandings(participants,filteredMatches),[participants,filteredMatches,roundFilter]);
  const played = matches.filter(matchDone).length;
  const tournamentPlayer = participantsById[tournamentPlayerId];
  const tournamentPlayerGames = useMemo(() => matches.filter(m => m.home_id === tournamentPlayerId || m.away_id === tournamentPlayerId).sort((a,b) => Number(!matchDone(b))-Number(!matchDone(a)) || a.round_number-b.round_number), [matches,tournamentPlayerId]);
  const playoffSpots = Number(chosen?.playoff_spots || 0);
  const allTournamentsById = useMemo(()=>Object.fromEntries(tournaments.map(t=>[t.id,t])),[tournaments]);
  const profileGames = useMemo(() => {
    if (!historyRows || !profileId) return [];
    const participantById = Object.fromEntries(historyRows.participants.map(p=>[p.id,p]));
    return historyRows.matches.filter(m => {
      const home=participantById[m.home_id], away=participantById[m.away_id];
      return home?.player_id===profileId || away?.player_id===profileId;
    }).map(m=>{
      const home=participantById[m.home_id], away=participantById[m.away_id];
      const isHome=home?.player_id===profileId;
      const mine=isHome?home:away;
      const opponent=isHome?away:home;
      const mineScore=isHome?m.home_score:m.away_score;
      const opponentScore=isHome?m.away_score:m.home_score;
      const kind=gameOutcome(m,mineScore,opponentScore);
      return {...m,mine,opponent,mineScore,opponentScore,kind,tournament:allTournamentsById[m.tournament_id]};
    }).sort((a,b)=>Number(b.kind==='pending')-Number(a.kind==='pending') || (b.tournament?.created_at||'').localeCompare(a.tournament?.created_at||'') || a.round_number-b.round_number);
  },[historyRows,profileId,tournaments]);
  const tournamentPlayerStats = standings.find(p => p.id === tournamentPlayerId);
  const pendingRound = rounds.find(n=>matches.some(m=>m.round_number===n&&!matchDone(m))) ?? rounds.at(-1) ?? 1;
  const openTab = name=>{setTab(name);if(name==='fixture')setRound(pendingRound);if((name==='historial'||name==='enfrentamientos')&&!historyRows)readHistory();};
  const profileHistory = useMemo(()=>{if(!historyRows||!profileId)return [];return historyRows.participants.filter(p=>p.player_id===profileId).map(p=>{const ts=historyRows.participants.filter(other=>other.tournament_id===p.tournament_id);const ms=historyRows.matches.filter(m=>m.tournament_id===p.tournament_id);const table=computeStandings(ts,ms);const rank=table.findIndex(s=>s.id===p.id)+1;const stats=table.find(s=>s.id===p.id);return {...p,tournament:allTournamentsById[p.tournament_id],rank:rank||null,stats};}).sort((a,b)=>(b.tournament?.created_at||'').localeCompare(a.tournament?.created_at||''));},[historyRows,profileId,tournaments]);

  const profileTotals = useMemo(()=>profileHistory.reduce((tot,p)=>{
    for(const key of ['pj','pg','pe','pp','gf','gc','pts'])tot[key]+=(p.stats?.[key]||0);
    return tot;
  },{pj:0,pg:0,pe:0,pp:0,gf:0,gc:0,pts:0}),[profileHistory]);
  const headToHead = useMemo(()=>{
    if(!historyRows||!profileId||!rivalId||profileId===rivalId)return null;
    const byParticipant=Object.fromEntries(historyRows.participants.map(p=>[p.id,p]));
    const games=historyRows.matches.filter(m=>{
      if(m.result_status==='no_points_draw'||m.home_score===null||m.away_score===null)return false;
      const home=byParticipant[m.home_id]?.player_id,away=byParticipant[m.away_id]?.player_id;
      return (home===profileId&&away===rivalId)||(home===rivalId&&away===profileId);
    }).map(m=>{
      const h=byParticipant[m.home_id],a=byParticipant[m.away_id],firstHome=h.player_id===profileId;
      const goalsFor=firstHome?m.home_score:m.away_score, goalsAgainst=firstHome?m.away_score:m.home_score;
      return {...m,firstHome,goalsFor,goalsAgainst,home:h,away:a,tournament:allTournamentsById[m.tournament_id]};
    }).sort((a,b)=>(b.tournament?.created_at||'').localeCompare(a.tournament?.created_at||'')||b.round_number-a.round_number);
    return {games, wins:games.filter(g=>g.goalsFor>g.goalsAgainst).length,draws:games.filter(g=>g.goalsFor===g.goalsAgainst).length,losses:games.filter(g=>g.goalsFor<g.goalsAgainst).length,goalsFor:games.reduce((n,g)=>n+g.goalsFor,0),goalsAgainst:games.reduce((n,g)=>n+g.goalsAgainst,0)};
  },[historyRows,profileId,rivalId,tournaments]);
  const openTournament = (id) => {
    window.history.pushState(null,'',`/torneo/${id}`);
    setRound(1);setRoundFilter('total');setTournamentPlayerId(null);setTab('tabla');readTournament(id);
  };
  const goHome = ()=>{setTournamentPlayerId(null);setChosen(null);setParticipants([]);setMatches([]);setRound(1);setTab('tabla');setRoundFilter('total');readAll();window.history.pushState(null,'','/');};
  async function copyTournamentUrl(){
    const link = `${window.location.origin}/torneo/${chosen.id}`;
    try {await navigator.clipboard.writeText(link);setNotice('Enlace del torneo copiado');}
    catch {window.prompt('Copiá el enlace del torneo:',link);}
  }
  async function execute(action,data={},refresh=true, customPassword=null) {
    if(!supabase) return false;
    setPending(true);setError('');setNotice('');
    try {
      const {data:result,error:e}=await supabase.functions.invoke('manage',{body:{action,data,password:customPassword ?? password}});
      if(e || result?.error){
        let message=result?.error||e?.message||'No se pudo completar la operación';
        if(e?.context){try{const detail=await e.context.json();message=detail.error||message;}catch{}}
        throw new Error(message);
      }
      if(refresh){await readAll(true);await readPlayers();setHistoryRows(null);if(chosen)await readTournament(chosen.id,true);}
      return result||{ok:true};
    } catch(e){setError(e.message);return false;}
    finally{setPending(false);}
  }
  async function login(e){
    e.preventDefault();const result=await execute('verify',{},false,passwordInput);
    if(result){setPassword(passwordInput);sessionStorage.setItem('pes6-password',passwordInput);setAuthenticated(true);setLoginOpen(false);setPasswordInput('');setNotice('Edición habilitada');}
  }
  const logout=()=>{setAuthenticated(false);setPassword('');sessionStorage.removeItem('pes6-password');setNotice('Saliste del modo edición');};
  async function submitTournament(e){
    e.preventDefault();const result=await execute('createTournament',newTournament);
    if(result){setCreateOpen(false);setNewTournament({name:'',season:'',max_participants:12,format:'single',playoff_spots:0});openTournament(result.item.id);setTab('jugadores');setRound(1);setNotice('Torneo creado');}
  }
  async function submitPlayer(e){
    e.preventDefault();const result=await execute(editingPlayer?'updateParticipant':'addParticipant',{
      tournament_id:chosen.id,...newPlayer,...(editingPlayer?{participant_id:editingPlayer.id}:{})
    });
    if(result){setNewPlayer({player_name:'',team_name:'',player_id:''});setEditingPlayer(null);setNotice(editingPlayer?'Participante actualizado':'Participante agregado');}
  }
  function startEditPlayer(p){setEditingPlayer(p);setNewPlayer({player_name:p.player_name,team_name:p.team_name,player_id:p.player_id});}
  function cancelEditPlayer(){setEditingPlayer(null);setNewPlayer({player_name:'',team_name:'',player_id:''});}
  async function submitMatch(e){
    e.preventDefault();const h=editingMatch.h,a=editingMatch.a;
    if(h===''||a===''){setError('Completá ambos marcadores o usá “Dejar pendiente”');return;}
    const result=await execute('setResult',{tournament_id:chosen.id,match_id:editingMatch.id,home_score:Number(h),away_score:Number(a),result_status:'played'});
    if(result){setEditingMatch(null);setNotice('Resultado guardado');}
  }
  async function clearMatch(){const r=await execute('setResult',{tournament_id:chosen.id,match_id:editingMatch.id,home_score:null,away_score:null,result_status:'pending'});if(r){setEditingMatch(null);setNotice('Partido pendiente');}}
  async function noPointsDraw(){
    const r=await execute('setResult',{tournament_id:chosen.id,match_id:editingMatch.id,result_status:'no_points_draw'});
    if(r){setEditingMatch(null);setNotice('Partido cerrado sin puntos para ninguno');}
  }
  async function createFixture(){
    if(!window.confirm(`¿Generar fixture ${chosen.format==='double'?'ida y vuelta':'a una rueda'} para ${participants.length} participantes?`))return;
    const r=await execute('generateFixture',{tournament_id:chosen.id});
    if(r){setTab('fixture');setRound(1);setNotice(`Fixture generado: ${r.matches} partidos`);}
  }
  async function removeTournament(){if(window.prompt('Eliminará todos los resultados del torneo. Para confirmar escribí ELIMINAR:')!=='ELIMINAR')return;const r=await execute('deleteTournament',{tournament_id:chosen.id},false);if(r){goHome();setNotice('Torneo eliminado');}}
  async function removeParticipant(p){if(!window.confirm(`¿Eliminar a ${p.player_name}?`))return;const r=await execute('deleteParticipant',{tournament_id:chosen.id,participant_id:p.id});if(r)setNotice('Participante eliminado');}
  function openFinalEditor(){
    setFinalDraft({
      first_id:chosen.finalist_a_id||'',second_id:chosen.finalist_b_id||'',
      first_score:chosen.finalist_a_score??'',second_score:chosen.finalist_b_score??''
    });
    setFinalEditOpen(true);
  }
  async function saveFinal(e){
    e.preventDefault();
    const a=finalDraft.first_score,b=finalDraft.second_score;
    if(!finalDraft.first_id||!finalDraft.second_id||finalDraft.first_id===finalDraft.second_id){setError('Seleccioná dos finalistas diferentes');return;}
    if((a==='')!== (b==='')){setError('Completá ambos goles o dejá los dos vacíos');return;}
    if(a!==''&&Number(a)===Number(b)){setError('La final debe tener un ganador. Ingresá el resultado definitivo');return;}
    const result=await execute('setFinal',{tournament_id:chosen.id,first_id:finalDraft.first_id,second_id:finalDraft.second_id,first_score:a===''?null:Number(a),second_score:b===''?null:Number(b)});
    if(result){setFinalEditOpen(false);setNotice('Final guardada');}
  }
  async function clearFinal(){
    const result=await execute('setFinal',{tournament_id:chosen.id,first_id:null,second_id:null,first_score:null,second_score:null});
    if(result){setFinalEditOpen(false);setNotice('Final eliminada');}
  }
  async function updateTournament(e){e.preventDefault();const r=await execute('updateTournament',{tournament_id:chosen.id,name:chosen.name,season:chosen.season,status:chosen.status,playoff_spots:Number(chosen.playoff_spots||0)});if(r){setEditTournamentOpen(false);setNotice('Torneo actualizado');}}

  if(!supabase) return <main className="setup"><Trophy size={42}/><h1>PES 6 TR</h1><p>Configurá <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en Netlify o en tu archivo <code>.env</code> local.</p><p>Encontrás los pasos en <b>README.md</b> del ZIP.</p></main>;
  return <>
    <header className="site-header"><div className="wrap header-inner"><button className="brand" onClick={goHome} aria-label="Ir al inicio"><span className="brand-icon"><Trophy size={21}/></span><span>PES <strong>6</strong><small>TR</small></span></button><div className="header-right"><span className="online-dot"/> <span className="public-label">Resultados online</span>{authenticated?<button className="btn btn-subtle btn-sm" onClick={logout}><LogOut size={15}/> Salir de edición</button>:<button className="btn btn-outline btn-sm" onClick={()=>setLoginOpen(true)}><LockKeyhole size={15}/> Editar</button>}</div></div></header>
    <main className="wrap main">
      {error && <div className="alert alert-error" role="alert"><AlertTriangle size={17}/><span>{error}</span><button onClick={()=>setError('')}><X size={17}/></button></div>}
      {notice && <div className="alert alert-success" role="status"><Check size={17}/><span>{notice}</span><button onClick={()=>setNotice('')}><X size={17}/></button></div>}
      {!chosen ? <>
        <section className="hero"><div className="hero-tag"><span className="green-mark"/> LA LIGA NUNCA TERMINA</div><h1>Todos los torneos.<br/><em>Una sola cancha.</em></h1><p>Fixtures, posiciones y resultados de PES 6. Toda la historia, torneo por torneo.</p><div className="hero-actions">{authenticated?<button className="btn btn-primary" onClick={()=>setCreateOpen(true)}><Plus size={18}/> Nuevo torneo</button>:<button className="btn btn-primary" onClick={()=>setLoginOpen(true)}><LockKeyhole size={17}/> Ingresar para editar</button>}</div><div className="hero-decoration">06</div></section>
        <div className="section-heading"><div><div className="eyebrow">COMPETENCIAS</div><h2>Torneos <span className="muted">({tournaments.length})</span></h2></div><button className="btn btn-subtle btn-sm" onClick={()=>readAll()}><RefreshCw size={15}/> Actualizar</button></div>
        {loading?<div className="empty">Cargando torneos…</div>:tournaments.length===0?<div className="empty"><Trophy size={38}/><h3>Todavía no hay torneos</h3><p>Ingresá con la clave compartida para crear el primero.</p></div>:<div className="tournament-groups">{[{status:'active',title:'En juego',subtitle:'Torneos activos',items:tournaments.filter(t=>t.status!=='finished')},{status:'finished',title:'Finalizados',subtitle:'Historial de torneos',items:tournaments.filter(t=>t.status==='finished')}].filter(group=>group.items.length>0).map(group=><section className={'tournament-group tournament-group-'+group.status} key={group.status} aria-label={group.title}><div className="tournament-group-heading"><div><div className="eyebrow">{group.subtitle}</div><h3>{group.title} <span className="muted">({group.items.length})</span></h3></div></div><div className="tournament-grid">{group.items.map(t=><button className="tournament-card" key={t.id} onClick={()=>openTournament(t.id)}><div className="card-upper"><span className={'status '+(t.status==='finished'?'finished':'')}>{t.status==='finished'?'FINALIZADO':'EN JUEGO'}</span><span className="card-arrow">↗</span></div><div className="card-trophy"><Trophy size={27}/></div><h3>{t.name}</h3><p>{t.season||'Sin temporada'}</p><div className="card-footer"><span><Users size={15}/> {t.max_participants} jugadores</span><span><Swords size={15}/> {t.format==='double'?'Ida y vuelta':'Solo ida'}</span></div></button>)}</div></section>)}</div>}
      </> : <>
        <button className="back" onClick={goHome}><ArrowLeft size={16}/> Todos los torneos</button>
        <div className="tournament-head"><div><div className="eyebrow">{chosen.season||'TORNEO PES 6'} · {chosen.status==='finished'?'FINALIZADO':'EN JUEGO'}</div><h1>{chosen.name}</h1><div className="meta"><span><Users size={15}/> {participants.length}/{chosen.max_participants} participantes</span><span><CalendarDays size={15}/> {rounds.length} fechas</span><span><Check size={15}/> {played}/{matches.length} jugados</span></div></div>{!authenticated&&<button className="btn btn-outline btn-sm" onClick={copyTournamentUrl}><Link2 size={15}/> Compartir enlace</button>}{authenticated&&<div className="head-actions"><button className="btn btn-outline btn-sm" onClick={copyTournamentUrl}><Link2 size={15}/> Compartir enlace</button><button className="btn btn-subtle btn-sm" onClick={()=>setEditTournamentOpen(true)}><Pencil size={15}/> Editar torneo</button><button className="btn btn-danger btn-sm" onClick={removeTournament}><Trash2 size={15}/></button></div>}</div>
        <div className="tabs"><button className={tab==='tabla'?'selected':''} onClick={()=>setTab('tabla')}><ListOrdered size={16}/> Posiciones</button><button className={tab==='fixture'?'selected':''} onClick={()=>openTab('fixture')}><CalendarDays size={16}/> Fixture</button><button className={tab==='jugadores'?'selected':''} onClick={()=>openTab('jugadores')}><Users size={16}/> Participantes</button><button className={tab==='evolucion'?'selected':''} onClick={()=>openTab('evolucion')}><TrendingUp size={16}/> Evolución</button><button className={tab==='historial'?'selected':''} onClick={()=>openTab('historial')}><History size={16}/> Perfiles</button><button className={tab==='enfrentamientos'?'selected':''} onClick={()=>openTab('enfrentamientos')}><Swords size={16}/> Cara a cara</button></div>
        {tab==='tabla'&&<section className="panel"><div className="panel-top"><h2>Tabla de posiciones</h2><div className="standings-controls">{chosen.format==='double'&&matches.length>0&&<div className="select-row"><label htmlFor="round-filter">Mostrar:</label><select id="round-filter" value={roundFilter} onChange={e=>setRoundFilter(e.target.value)}><option value="total">Tabla general</option><option value="first">Primera rueda</option><option value="second">Segunda rueda</option></select></div>}<button className="btn btn-outline btn-sm" aria-expanded={showFullTable} onClick={()=>setShowFullTable(v=>!v)}>{showFullTable?'Ver resumen':'Ver tabla completa'} {showFullTable?'−':'+'}</button></div></div>{participants.length===0?<div className="empty small">Todavía no hay participantes.</div>:<div className="table-scroll"><table className={'standings '+(showFullTable?'standings-full':'standings-compact')}><thead><tr><th>#</th><th className="align-left">Participante / Equipo</th><th className="points">PTS</th><th>PJ</th>{showFullTable&&<><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th></>}<th>DG</th></tr></thead><tbody>{standings.map((p,i)=><tr key={p.id} className={playoffSpots>0&&roundFilter==='total'&&i<playoffSpots?'playoff-qualified':''}><td><span className={'rank '+(i===0?'first':'')}>{i+1}</span></td><td className="align-left player-cell"><button className="profile-link" onClick={()=>{setTournamentPlayerId(p.id);setTab('partidos');}} title={`Ver partidos de ${p.player_name} en este torneo`}>{p.player_name}</button><span>{p.team_name}</span></td><td className="points"><strong>{p.pts}</strong></td><td>{p.pj}</td>{showFullTable&&<><td>{p.pg}</td><td>{p.pe}</td><td>{p.pp}</td><td>{p.gf}</td><td>{p.gc}</td></>}<td>{p.dg>0?`+${p.dg}`:p.dg}</td></tr>)}</tbody></table></div>}{playoffSpots>0&&roundFilter==='total'&&<p className="playoff-legend"><span className="playoff-legend-mark"/> Primeros {playoffSpots} puestos: zona de clasificación a playoffs (solo referencia visual).</p>}<p className="footnote">Los partidos cerrados sin disputa no suman estadísticas. Orden: puntos, diferencia de goles y goles a favor. Victoria 3 pts · Empate 1 pt.</p></section>}
        {tab==='tabla'&&<section className="panel final-panel"><div className="panel-top"><div><h2>Final</h2><p className="muted small-text">Registro independiente de los playoffs. No afecta los puntos ni el fixture.</p></div>{authenticated&&<button className="btn btn-outline btn-sm" onClick={openFinalEditor}><Pencil size={15}/> {chosen.finalist_a_id?'Editar final':'Cargar final'}</button>}</div>{chosen.finalist_a_id&&chosen.finalist_b_id?<div className="final-scoreboard"><div><strong>{participantsById[chosen.finalist_a_id]?.player_name||'Finalista 1'}</strong><small>{participantsById[chosen.finalist_a_id]?.team_name||''}</small></div><div className="final-numbers">{chosen.finalist_a_score===null||chosen.finalist_b_score===null?'VS':`${chosen.finalist_a_score} – ${chosen.finalist_b_score}`}</div><div><strong>{participantsById[chosen.finalist_b_id]?.player_name||'Finalista 2'}</strong><small>{participantsById[chosen.finalist_b_id]?.team_name||''}</small></div>{chosen.finalist_a_score!==null&&chosen.finalist_b_score!==null&&<p className="final-winner"><Trophy size={17}/> Campeón: {participantsById[Number(chosen.finalist_a_score)>Number(chosen.finalist_b_score)?chosen.finalist_a_id:chosen.finalist_b_id]?.player_name||'—'}</p>}</div>:<div className="empty small">Todavía no se cargaron los finalistas.</div>}</section>}
        {tab==='partidos'&&<section className="panel player-matches-panel"><div className="panel-top"><div className="player-matches-heading"><button className="btn btn-subtle btn-sm" onClick={()=>setTab('tabla')}><ArrowLeft size={16}/> Volver a posiciones</button><div><h2>{tournamentPlayer?.player_name||'Partidos del participante'}</h2><p className="muted">{tournamentPlayer?.team_name||''} · {chosen.name}</p></div></div>{tournamentPlayer?.player_id&&<button className="btn btn-outline btn-sm" onClick={()=>{setProfileId(tournamentPlayer.player_id);openTab('historial');}}><UserRound size={16}/> Historial completo</button>}</div>{!tournamentPlayer?<div className="empty small">Seleccioná un jugador desde la tabla de posiciones.</div>:<><div className="player-matches-stats"><div><strong>{tournamentPlayerStats?.pts??0}</strong><span>PTS</span></div><div><strong>{tournamentPlayerStats?.pj??0}</strong><span>PJ</span></div><div><strong>{tournamentPlayerStats?.pg??0}</strong><span>PG</span></div><div><strong>{tournamentPlayerStats?.pe??0}</strong><span>PE</span></div><div><strong>{tournamentPlayerStats?.pp??0}</strong><span>PP</span></div></div><div className="player-matches-list">{rounds.length===0?<div className="empty small">Todavía no se generó el fixture.</div>:<>{tournamentPlayerGames.map(m=>{const n=m.round_number;const opponent=participantsById[m.home_id===tournamentPlayerId?m.away_id:m.home_id];const myScore=m.home_id===tournamentPlayerId?m.home_score:m.away_score;const opponentScore=m.home_id===tournamentPlayerId?m.away_score:m.home_score;const kind=gameOutcome(m,myScore,opponentScore);return <div className={`player-game player-game-${kind}`} key={m.id}><span className="player-game-round">Fecha {n}</span><div className="player-game-detail"><strong>{tournamentPlayer.team_name} <span className="player-game-score">{kind==='administrative'?'0 PTS':kind==='pending'?'vs':`${myScore} – ${opponentScore}`}</span> {opponent?.team_name||'—'}</strong><small>Contra {opponent?.player_name||'—'} · {outcomeLabel[kind]}</small></div>{authenticated&&<button className="btn btn-outline btn-sm" onClick={()=>setEditingMatch({id:m.id,home_id:m.home_id,away_id:m.away_id,h:m.home_score??'',a:m.away_score??''})} aria-label={`Editar resultado de la fecha ${n} contra ${opponent?.player_name||'rival'}`}><Pencil size={15}/> Editar</button>}</div>})}{rounds.filter(n=>!tournamentPlayerGames.some(m=>m.round_number===n)).map(n=><div className="player-game player-game-bye" key={`bye-${n}`}><span className="player-game-round">Fecha {n}</span><span className="player-game-detail"><CalendarDays size={16}/> Fecha libre</span></div>)}</>}</div></>}</section>}
        {tab==='evolucion'&&<section className="panel"><div className="panel-top"><h2>Evolución de posiciones</h2></div><PositionChart participants={participants} matches={matches}/></section>}
        {tab==='historial'&&<section className="panel"><div className="panel-top"><h2>Historial de jugadores</h2></div><label className="profile-picker">Jugador<select value={profileId} onChange={e=>setProfileId(e.target.value)}><option value="">Elegí un jugador</option>{savedPlayers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{historyLoading?<p className="muted">Cargando historial…</p>:profileId&&historyRows?<><div className="history-summary"><strong>{profileTotals.pj}</strong><span>Partidos</span><strong>{profileTotals.pg}</strong><span>Victorias</span><strong>{profileTotals.pe}</strong><span>Empates</span><strong>{profileTotals.pp}</strong><span>Derrotas</span><strong>{profileTotals.gf}</strong><span>Goles a favor</span><strong>{profileTotals.gc}</strong><span>Goles en contra</span><strong>{profileHistory.length}</strong><span>Torneos disputados</span><strong>{profileHistory.filter(p=>p.rank===1&&p.tournament?.status==='finished'&&historyRows.matches.some(m=>m.tournament_id===p.tournament_id)).length}</strong><span>Torneos finalizados en 1.º puesto</span></div><div className="table-scroll"><table className="standings"><thead><tr><th className="align-left">Torneo</th><th>Equipo</th><th>Pos.</th><th>PTS</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th></tr></thead><tbody>{profileHistory.map(p=><tr key={p.id}><td className="align-left"><button className="text-link" onClick={()=>openTournament(p.tournament_id)}>{p.tournament?.name||'Torneo'}</button></td><td>{p.team_name}</td><td>{p.rank||'—'}</td><td>{p.stats?.pts??0}</td><td>{p.stats?.pj??0}</td><td>{p.stats?.pg??0}</td><td>{p.stats?.pe??0}</td><td>{p.stats?.pp??0}</td><td>{p.stats?.gf??0}</td><td>{p.stats?.gc??0}</td></tr>)}</tbody></table></div><div className="profile-game-history"><h3>Partidos de todos los torneos</h3><p className="muted">Pendientes primero; después, resultados por fecha.</p><div className="player-matches-list">{profileGames.map(m=><div key={m.id} className={`player-game player-game-${m.kind}`}><span className="player-game-round">{m.tournament?.name||'Torneo'} · F{m.round_number}</span><div className="player-game-detail"><strong>{m.mine?.team_name||'—'} <span className="player-game-score">{m.kind==='administrative'?'0 PTS':m.kind==='pending'?'vs':`${m.mineScore} – ${m.opponentScore}`}</span> {m.opponent?.team_name||'—'}</strong><small>Contra {m.opponent?.player_name||'—'} · {outcomeLabel[m.kind]}</small></div></div>)}</div></div></>:<p className="muted">Seleccioná un jugador para consultar todas sus participaciones", equipos y estadísticas.</p>}</section>}
        {tab==='enfrentamientos'&&<section className="panel"><div className="panel-top"><h2>Historial entre jugadores</h2></div><div className="versus-pickers"><label>Jugador<select value={profileId} onChange={e=>setProfileId(e.target.value)}><option value="">Elegí un jugador</option>{savedPlayers.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><span>VS</span><label>Rival<select value={rivalId} onChange={e=>setRivalId(e.target.value)}><option value="">Elegí un rival</option>{savedPlayers.filter(p=>p.id!==profileId).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label></div>{historyLoading?<p className="muted padded">Cargando partidos…</p>:headToHead?<><div className="h2h-stats"><div><strong>{headToHead.wins}</strong><small>Victorias</small></div><div><strong>{headToHead.draws}</strong><small>Empates</small></div><div><strong>{headToHead.losses}</strong><small>Derrotas</small></div><div><strong>{headToHead.goalsFor} - {headToHead.goalsAgainst}</strong><small>Goles</small></div></div>{headToHead.games.length===0?<p className="padded muted">Estos jugadores todavía no se enfrentaron en partidos disputados.</p>:<div className="table-scroll"><table className="standings"><thead><tr><th className="align-left">Torneo</th><th>Fecha</th><th className="align-left">Equipos</th><th>Marcador</th></tr></thead><tbody>{headToHead.games.map(m=><tr key={m.id}><td className="align-left"><button className="text-link" onClick={()=>openTournament(m.tournament_id)}>{m.tournament?.name||'Torneo'}</button></td><td>{m.round_number}</td><td className="align-left">{m.home.team_name} - {m.away.team_name}</td><td><strong>{m.home_score} - {m.away_score}</strong></td></tr>)}</tbody></table></div>}</>:<p className="padded muted">Seleccioná dos jugadores distintos para comparar sus resultados históricos. No se cuentan partidos pendientes ni cierres administrativos sin puntos.</p>}</section>}
        {tab==='jugadores'&&<div className="split"><section className="panel"><div className="panel-top"><h2>Participantes</h2><span className="chip">{participants.length} / {chosen.max_participants}</span></div>{participants.length===0?<div className="empty small">Agregá los participantes para empezar.</div>:<div className="player-list">{[...participants].sort(byName).map((p,i)=><div className="player-row" key={p.id}><span className="player-avatar">{p.player_name.charAt(0).toUpperCase()}</span><div><button className="profile-link" onClick={()=>{setProfileId(p.player_id);openTab('historial');}}>{p.player_name}</button><small>{p.team_name}</small></div>{authenticated&&<div className="row-actions"><button title="Editar" onClick={()=>startEditPlayer(p)}><Pencil size={16}/></button>{matches.length===0&&<button title="Eliminar" onClick={()=>removeParticipant(p)}><Trash2 size={16}/></button>}</div>}</div>)}</div>}</section>
        <aside>{authenticated?<section className="panel side-panel"><h2>{editingPlayer?'Editar participante':'Agregar participante'}</h2>{matches.length===0||editingPlayer?<form onSubmit={submitPlayer} className="stack">{editingPlayer?<label>Jugador<input value={editingPlayer.player_name} disabled/><small>El perfil se mantiene entre torneos.</small></label>:<><label>Jugador guardado<select value={newPlayer.player_id} onChange={e=>{const id=e.target.value;setNewPlayer({...newPlayer,player_id:id,player_name:id?'':newPlayer.player_name});}}><option value="">+ Nuevo jugador</option>{savedPlayers.filter(p=>!participants.some(t=>t.player_id===p.id)).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>{!newPlayer.player_id&&<label>Nombre del nuevo jugador<input required maxLength="80" placeholder="Ej. Francisco" value={newPlayer.player_name} onChange={e=>setNewPlayer({...newPlayer,player_name:e.target.value})}/></label>}</>}<label>Equipo o selección<input required maxLength="80" placeholder="Ej. Juventus / Argentina" value={newPlayer.team_name} onChange={e=>setNewPlayer({...newPlayer,team_name:e.target.value})}/></label><button disabled={pending||(!editingPlayer&&participants.length>=chosen.max_participants)} className="btn btn-primary" type="submit">{editingPlayer?'Guardar cambios':'Agregar jugador'}</button>{editingPlayer&&<button className="btn btn-subtle" onClick={cancelEditPlayer} type="button">Cancelar</button>}</form>:<p className="muted small-text">Fixture generado. Podés editar nombres y equipos desde la lista, pero no agregar jugadores.</p>}{matches.length===0&&participants.length===chosen.max_participants&&<div className="fixture-cta"><p>¡Plantel completo! Ya podés generar el calendario.</p><button className="btn btn-primary" onClick={createFixture} disabled={pending}><CalendarDays size={17}/> Generar fixture</button></div>}</section>:<section className="panel side-panel"><ShieldCheck size={27} className="green-icon"/><h2>Modo consulta</h2><p>Las posiciones y los resultados son públicos. Para modificar participantes, ingresá con la clave compartida.</p><button className="btn btn-outline" onClick={()=>setLoginOpen(true)}><LockKeyhole size={16}/> Habilitar edición</button></section>}</aside></div>}
        {tab==='fixture'&&<section className="panel"><div className="panel-top"><h2>Calendario de partidos</h2><span className="chip">{played} de {matches.length} jugados</span></div>{matches.length===0?<div className="empty"><CalendarDays size={38}/><h3>Aún no hay fixture</h3><p>Agregá {chosen.max_participants} participantes y generá el calendario automáticamente.</p>{authenticated&&participants.length===chosen.max_participants&&<button className="btn btn-primary" onClick={createFixture} disabled={pending}><Plus size={16}/> Generar fixture</button>}{authenticated&&participants.length<chosen.max_participants&&<button className="btn btn-outline" onClick={()=>openTab('jugadores')}>Ir a participantes</button>}</div>:<><div className="round-toolbar"><button className="round-step" aria-label="Fecha anterior" disabled={round<=1} onClick={()=>setRound(r=>r-1)}>‹</button><select aria-label="Seleccionar fecha" value={rounds.includes(round)?round:1} onChange={e=>setRound(Number(e.target.value))}>{rounds.map(n=><option value={n} key={n}>Fecha {n}{chosen.format==='double'?(n<=mid?' · Ida':' · Vuelta'):''}</option>)}</select><button className="round-step" aria-label="Fecha siguiente" disabled={round>=rounds.length} onClick={()=>setRound(r=>r+1)}>›</button></div><div className="matches">{matches.filter(m=>m.round_number===(rounds.includes(round)?round:1)).map(m=><div className="match" key={m.id}><div className="match-player home"><b>{participantsById[m.home_id]?.player_name||'—'}</b><small>{participantsById[m.home_id]?.team_name||''}</small></div><div className={'score '+(!matchDone(m)?'unplayed':'')}>{m.result_status==='no_points_draw'?<span className="administrative-result">0 PTS</span>:!matchDone(m)?<span>VS</span>:<span>{m.home_score} <i>:</i> {m.away_score}</span>}</div><div className="match-player away"><b>{participantsById[m.away_id]?.player_name||'—'}</b><small>{participantsById[m.away_id]?.team_name||''}</small></div>{authenticated&&<button className="match-edit" onClick={()=>setEditingMatch({id:m.id,home_id:m.home_id,away_id:m.away_id,h:m.home_score??'',a:m.away_score??''})} title="Editar resultado"><Pencil size={16}/></button>}</div>)}{participants.length%2===1&&(() => {
          const busy = new Set(matches.filter(m=>m.round_number===(rounds.includes(round)?round:1)).flatMap(m=>[m.home_id,m.away_id]));
          const free = participants.find(p=>!busy.has(p.id));
          return free ? <div className="bye-row" key={`bye-${round}`}><CalendarDays size={17}/><div><b>Fecha libre</b><span>{free.player_name} · {free.team_name}</span></div></div> : null;
        })()}</div></>}</section>}
      </>}
    </main>
    <footer><div className="wrap">PES 6 TR <span>·</span> Hecho para los que siguen jugando.</div></footer>
    {loginOpen&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setLoginOpen(false)}}><div className="modal" role="dialog" aria-modal="true" aria-label="Acceso de edición"><button className="modal-close" onClick={()=>setLoginOpen(false)}><X size={20}/></button><div className="modal-symbol"><LockKeyhole size={23}/></div><h2>Habilitar edición</h2><p>Ingresá la clave compartida para gestionar los torneos y resultados.</p><form onSubmit={login} className="stack"><label>Contraseña<input autoFocus type="password" value={passwordInput} onChange={e=>setPasswordInput(e.target.value)} placeholder="Clave de edición" required/></label><button className="btn btn-primary" disabled={pending}>Ingresar</button></form></div></div>}
    {createOpen&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setCreateOpen(false)}}><div className="modal" role="dialog" aria-modal="true" aria-label="Nuevo torneo"><button className="modal-close" onClick={()=>setCreateOpen(false)}><X size={20}/></button><div className="modal-symbol"><Trophy size={23}/></div><h2>Nuevo torneo</h2><p>Definí los datos y el formato de la competencia.</p><form onSubmit={submitTournament} className="stack"><label>Nombre del torneo<input autoFocus required maxLength="100" placeholder="Ej. Liga PES 6" value={newTournament.name} onChange={e=>setNewTournament({...newTournament,name:e.target.value})}/></label><label>Temporada o edición<input maxLength="80" placeholder="Ej. Octubre 2026" value={newTournament.season} onChange={e=>setNewTournament({...newTournament,season:e.target.value})}/></label><label>Cantidad de participantes<input type="number" min="2" max="64" required value={newTournament.max_participants} onChange={e=>setNewTournament({...newTournament,max_participants:Number(e.target.value)})}/></label><label>Formato<select value={newTournament.format} onChange={e=>setNewTournament({...newTournament,format:e.target.value})}><option value="single">Todos contra todos · Solo ida</option><option value="double">Todos contra todos · Ida y vuelta</option></select></label><label>Clasificados a playoffs<input type="number" min="0" max={newTournament.max_participants} value={newTournament.playoff_spots} onChange={e=>setNewTournament({...newTournament,playoff_spots:Number(e.target.value)})}/><small>0 = sin playoffs. Los primeros puestos se resaltarán en la tabla.</small></label><button className="btn btn-primary" disabled={pending}>Crear torneo</button></form></div></div>}
    {editTournamentOpen&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setEditTournamentOpen(false)}}><div className="modal" role="dialog" aria-modal="true" aria-label="Editar torneo"><button className="modal-close" onClick={()=>setEditTournamentOpen(false)}><X size={20}/></button><h2>Editar torneo</h2><form className="stack" onSubmit={updateTournament}><label>Nombre<input required value={chosen.name} onChange={e=>setChosen({...chosen,name:e.target.value})}/></label><label>Edición<input value={chosen.season} onChange={e=>setChosen({...chosen,season:e.target.value})}/></label><label>Estado<select value={chosen.status} onChange={e=>setChosen({...chosen,status:e.target.value})}><option value="active">En juego</option><option value="finished">Finalizado</option></select></label><label>Clasificados a playoffs<input type="number" min="0" max={chosen.max_participants} value={chosen.playoff_spots??0} onChange={e=>setChosen({...chosen,playoff_spots:Number(e.target.value)})}/><small>0 = sin playoffs. Podés cambiarlo cuando quieras.</small></label><button className="btn btn-primary" disabled={pending}>Guardar torneo</button></form></div></div>}
    {finalEditOpen&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setFinalEditOpen(false)}}><div className="modal" role="dialog" aria-modal="true" aria-label="Finalistas y resultado"><button className="modal-close" onClick={()=>setFinalEditOpen(false)}><X size={20}/></button><h2>Final</h2><p>Elegí los dos finalistas. El resultado se carga aparte del fixture y no modifica la tabla.</p><form className="stack" onSubmit={saveFinal}><label>Finalista 1<select required value={finalDraft.first_id} onChange={e=>setFinalDraft({...finalDraft,first_id:e.target.value})}><option value="">Seleccionar jugador</option>{participants.filter(p=>p.id!==finalDraft.second_id).map(p=><option key={p.id} value={p.id}>{p.player_name} · {p.team_name}</option>)}</select></label><label>Finalista 2<select required value={finalDraft.second_id} onChange={e=>setFinalDraft({...finalDraft,second_id:e.target.value})}><option value="">Seleccionar jugador</option>{participants.filter(p=>p.id!==finalDraft.first_id).map(p=><option key={p.id} value={p.id}>{p.player_name} · {p.team_name}</option>)}</select></label><div className="final-goal-fields"><label>Goles finalista 1<input type="number" min="0" max="99" value={finalDraft.first_score} onChange={e=>setFinalDraft({...finalDraft,first_score:e.target.value})} placeholder="Pendiente"/></label><label>Goles finalista 2<input type="number" min="0" max="99" value={finalDraft.second_score} onChange={e=>setFinalDraft({...finalDraft,second_score:e.target.value})} placeholder="Pendiente"/></label></div><small className="muted">Podés guardar solo los finalistas y cargar los goles después. Para guardar un resultado se requiere un ganador.</small><button className="btn btn-primary" disabled={pending}>Guardar final</button>{chosen.finalist_a_id&&<button type="button" className="btn btn-subtle" disabled={pending} onClick={clearFinal}>Eliminar final</button>}</form></div></div>}
    {editingMatch&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingMatch(null)}}><div className="modal" role="dialog" aria-modal="true" aria-label="Editar resultado"><button className="modal-close" onClick={()=>setEditingMatch(null)}><X size={20}/></button><h2>Resultado del partido</h2><p>Ingresá los goles o cerrá el partido sin puntos para ambos.</p><form className="stack" onSubmit={submitMatch}><div className="result-editor"><label>{participantsById[editingMatch.home_id]?.team_name || 'Local'}<small className="result-participant">{participantsById[editingMatch.home_id]?.player_name}</small><input type="number" min="0" max="99" required value={editingMatch.h} onChange={e=>setEditingMatch({...editingMatch,h:e.target.value})}/></label><span>—</span><label>{participantsById[editingMatch.away_id]?.team_name || 'Visitante'}<small className="result-participant">{participantsById[editingMatch.away_id]?.player_name}</small><input type="number" min="0" max="99" required value={editingMatch.a} onChange={e=>setEditingMatch({...editingMatch,a:e.target.value})}/></label></div><button className="btn btn-primary" disabled={pending}>Guardar resultado</button><button className="btn btn-outline" type="button" disabled={pending} onClick={noPointsDraw}>No disputado · 0 puntos para ambos</button><button className="btn btn-subtle" type="button" disabled={pending} onClick={clearMatch}>Dejar partido pendiente</button></form></div></div>}
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
