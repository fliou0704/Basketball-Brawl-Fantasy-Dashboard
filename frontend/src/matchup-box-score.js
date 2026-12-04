// Presentation only. Keep every positional score/opportunity aligned with its team ID.
export function orientMatchup(match, detail) {
  const away=detail?.awayTeamId ?? match.awayTeamId;
  const home=detail?.homeTeamId ?? match.homeTeamId;
  const ids=away!=null&&home!=null?[away,home]:match.teams.map(t=>t.teamId);
  const order=ids.map(id=>match.teams.findIndex(t=>t.teamId===id));
  const reorder=values=>values==null?values:order.map(i=>values[i]);
  return {match:{...match,teams:reorder(match.teams),actualScores:reorder(match.actualScores),scoreDisplay:reorder(match.scoreDisplay)},
    detail:detail?{...detail,liveOverlay:detail.liveOverlay?{...detail.liveOverlay,baselineScores:reorder(detail.liveOverlay.baselineScores)}:detail.liveOverlay,completedStarts:reorder(detail.completedStarts),remaining:reorder(detail.remaining),potential:reorder(detail.potential),
      days:detail.days.map(d=>({...d,points:reorder(d.points),cumulative:reorder(d.cumulative)}))}:null,
    rolesVerified:away!=null&&home!=null};
}
export function comparisonDays(detail) {
  const recorded=new Map(detail.days.map(d=>[d.period,d]));
  return (detail.calendarDays || detail.days).map(d=>({...d,...recorded.get(d.period),future:Boolean(d.future)}));
}
export function dailyAdvantage(day) {
  if(day.future || !day.points || day.points.length!==2 || day.points.some(p=>p==null))return null;
  const difference=day.points[0]-day.points[1];
  return {winner:difference===0?null:difference>0?0:1,margin:Math.abs(difference)};
}
export function lineupPairs(players, teams, slots, reserves=false) {
  const rows=players.filter(p=>Boolean(p.eligible)!==reserves);
  const position=p=>p.slot==='UTIL'?'UT':p.slot || 'Unknown slot';
  const starters=slots.length?slots:['PG','SG','SF','PF','C','G','F','UT','UT','UT'];
  const order=reserves?['BE','IR']:starters;
  const extra=[...new Set(rows.map(position))].filter(slot=>!order.includes(slot)).sort();
  const labels=reserves?['BE',...extra,'IR']:[...new Set([...starters,...extra])];
  return labels.flatMap(label=>{
    const sides=teams.map(t=>rows.filter(p=>p.teamId===t.teamId&&position(p)===label).sort((a,b)=>a.playerId-b.playerId));
    const configured=reserves?0:starters.filter(slot=>slot===label).length;
    return Array.from({length:Math.max(configured,...sides.map(s=>s.length))},(_,i)=>({label,players:sides.map(s=>s[i] || null)}));
  });
}

// Summary is a pair of independently ranked lists, never a fantasy-slot lineup.
export function summaryPairs(players, teams, reserves=false) {
  const sides=teams.map(t=>players.filter(p=>p.teamId===t.teamId && Boolean(p.eligible)!==reserves)
    .sort((a,b)=>(reserves?(b.gamePoints ?? 0)-(a.gamePoints ?? 0):b.points-a.points) || a.playerId-b.playerId));
  return Array.from({length:Math.max(0,...sides.map(s=>s.length))},(_,i)=>({label:String(i),players:sides.map(s=>s[i] || null)}));
}

export function projectedFinal(match,detail,index) {
  const actual=match.status==='future'?0:(detail?.liveOverlay?detail.liveOverlay.baselineScores?.[index]:match.actualScores?.[index]);
  const remaining=detail?.remaining?.[index]?.projection?.remaining;
  return match.status==='final'||actual==null||remaining==null?null:actual+remaining;
}
export function projectionDay(detail,date,index) {
  return detail?.remaining?.[index]?.projection?.days?.find(d=>d.date===date) ?? null;
}
export function projectedAdvantage(detail,date) {
  const days=[projectionDay(detail,date,0),projectionDay(detail,date,1)];
  if(days.some(d=>d?.points==null))return null;
  const difference=days[0].points-days[1].points;
  return {winner:difference===0?null:difference>0?0:1,margin:Math.abs(difference)};
}
export function projectedPlayers(detail,date,teams,selected=true) {
  const sides=teams.map((team,i)=>{
    const members=new Map((detail.remaining[i]?.players || []).map(p=>[p.playerId,p]));
    return (projectionDay(detail,date,i)?.players || []).filter(p=>(p.selected===true)===selected)
      .map(p=>({...members.get(p.playerId),...p,teamId:team.teamId,projected:true}))
      .sort((a,b)=>(b.points ?? -Infinity)-(a.points ?? -Infinity)||a.playerId-b.playerId);
  });
  return Array.from({length:Math.max(0,...sides.map(s=>s.length))},(_,i)=>({label:String(i),players:sides.map(s=>s[i] || null)}));
}
