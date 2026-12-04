import React, { useEffect, useState } from 'react';
import { Card, Section, TableCard } from './components/Layout';
import { TeamLink, TeamLogo } from './components/Standings';
import { PlayerSides } from './components/H2HBreakdown';
import PlayerIdentity from './components/PlayerIdentity';
import ScoreDifference from './components/ScoreDifference';
import {ProjectionSummary} from './components/MatchupEstimates';
import { formatPublicationTime } from './home-data';
import { loadMatchupWeek, matchupKey, scoreboardLink } from './scoreboard-data';
import { formatCalendarDate, formatCalendarRange } from './fantasy-calendar';
import {LiveFreshness} from './LiveScoring';
import {overlayMatch,overlayDetail} from './live-data';
import { orientMatchup, comparisonDays, dailyAdvantage, lineupPairs, summaryPairs, projectionDay, projectedAdvantage } from './matchup-box-score';

const base=import.meta.env.BASE_URL;
const fmt=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:1});

export function Scorecard({match,week,season,updatedAt,rolesVerified,detail,live}) {
  const status={current:'Live',final:'Final',future:'Upcoming',bye:'Bye','opponent-unavailable':'Opponent unavailable',unavailable:'Score unavailable'}[match.status];
  return <Section title={`${season} Week ${week.week}`} meta={status} className="matchup-scorecard-section"><Card className="matchup-scorecard">
    <p className="box-score-dates">{week.start&&week.end?`${week.dateRangeKind==='observed'?'Observed dates: ':''}${formatCalendarRange(week.start,week.end)}`:'Verified matchup dates unavailable'}</p>
    <div className="facing-scoreboard">{match.teams.map((team,i)=><React.Fragment key={team.teamId}>{i===1&&<span className="score-separator" aria-hidden="true">:</span>}<div className={`facing-team ${i===0?'away':'home'}`} style={{'--side-color':team.color}} data-team-id={team.teamId}>
      <TeamLink className="facing-identity" team={team}><TeamLogo team={team} size={64}/><div><span className="box-role">{rolesVerified?(i===0?'Away':'Home'):match.bye?'Bye':'Team'}</span><h2>{team.teamName}</h2></div></TeamLink><strong className="facing-points" aria-label={`${team.teamName} fantasy points`}>{fmt(match.actualScores?.[i])}<small>FPTS</small></strong>
    </div></React.Fragment>)}</div>
    <LiveFreshness live={live}/><ProjectionSummary detail={detail} match={match}/>{detail?.scoreDifferences?.map(d=><ScoreDifference key={d.teamId} {...d} label={match.teams.find(t=>t.teamId===d.teamId)?.teamName}/> )}
    {match.status==='current'&&updatedAt&&<p className="source-note">{match.liveVerifiedAt?'Canonical snapshot:':'Snapshot:'} <time dateTime={updatedAt}>{formatPublicationTime(updatedAt)} ET</time></p>}
  </Card></Section>;
}
export function DailyComparison({detail,match}) {
  const days=comparisonDays(detail);
  return <Section title="Daily scoring comparison"><TableCard className="daily-box-card"><div className="daily-box-scroll" role="region" aria-label="Daily fantasy points" tabIndex="0">
    <table className="daily-box-table"><caption className="sr-only">Daily fantasy points by team, with official matchup totals</caption><thead><tr><th scope="col">Team</th>{days.map(d=><th key={d.period} scope="col" className={d.future?'future-day':''}><time dateTime={d.date}>{formatCalendarDate(d.date)}</time><small>{d.future?'Upcoming':d.partial?'Live':d.points?'Recorded':'Unavailable'}</small></th>)}<th scope="col" className="box-total">Total</th></tr></thead>
      <tbody>{match.teams.map((team,i)=><tr key={team.teamId}><th scope="row"><TeamLink className="daily-team-name" team={team}><TeamLogo team={team} size={24}/>{team.teamName}</TeamLink></th>{days.map(d=>{const advantage=dailyAdvantage(d);const winner=advantage?.winner===i;const projected=projectionDay(detail,d.date,i);const projectedLead=projectedAdvantage(detail,d.date);return <td key={d.period} className={`${winner?'daily-winner':''} ${d.future?'future-day':''}`} style={{'--daily-color':team.color}}>{d.future?'—':fmt(d.points?.[i])}{winner&&<small className="daily-margin">+{fmt(advantage.margin)}</small>}{projected&&<small className={`daily-projection ${projectedLead?.winner===i?'projected-leader':''}`}>Est.{d.partial?' remaining':''} {fmt(projected.points)}{projected.additionalTBD?' · TBD':''}{projectedLead?.winner===i?` (+${fmt(projectedLead.margin)})`:''}</small>}</td>;})}<td className="box-total">{fmt(match.actualScores?.[i])}</td></tr>)}</tbody>
    </table></div>{!days.length&&<p className="source-note">Verified daily dates are unavailable.</p>}<p className="source-note">{detail.reconciled?'Daily totals reconcile to the scoreboard snapshot.':match.status==='future'?'Scores will appear after play begins.':'Recorded daily scores are incomplete or differ from the official total. Official totals are shown without adjusting daily contributions.'} Dashes indicate unavailable or upcoming scores; a recorded zero is shown as 0. Est. values describe optimal confirmed future games, separately from actual results.</p>
  </TableCard></Section>;
}
function LineupPlayer({player,home}) {
  if(!player)return <div className="box-player box-empty">—</div>;
  return <div className={`box-player ${home?'home':'away'}`} data-player-id={player.playerId}>
    <div className="box-player-copy">
      <PlayerIdentity playerId={player.playerId} name={player.name} showHeadshot size={32}/>
      {player.nbaTeam&&<small>{player.nbaTeam}</small>}
    </div>
    <strong className={`box-player-points${player.eligible?'':' reserve-points'}`}>{fmt(player.eligible?player.points:player.gamePoints)}<small>FPTS</small></strong>
  </div>;
}
export function ScoringBreakdown({detail,teams}) {
  const [selected,setSelected]=useState('summary');
  const dates=comparisonDays(detail),day=dates.find(d=>d.date===selected),summary=selected==='summary';
  const players=summary?detail.summaryLineup || []:day?.lineup || [];
  const starters=summary?summaryPairs(players,teams):lineupPairs(players,teams,detail.lineupSlots || []);
  const reserves=summary?summaryPairs(players,teams,true):lineupPairs(players,teams,detail.lineupSlots || [],true);
  return <Section title="Head-to-head scoring breakdown"><Card className="box-breakdown">
    <label className="box-lineup-select">Lineup view<select aria-label="Lineup view" value={selected} onChange={e=>setSelected(e.target.value)}><option value="summary">Summary</option>{dates.map(d=><option key={d.date} value={d.date}>{formatCalendarDate(d.date,'long')}{d.future?' · Upcoming':''}</option>)}</select></label>
    <PlayerSides className="box-lineup-headings">{teams.map((team,i)=><div className={`player-side ${i===1?'home':''}`} style={{'--side-color':team.color}} key={team.teamId}><header><TeamLink className="lineup-team-link" team={team}><TeamLogo team={team} size={36}/><span>{team.teamName}</span></TeamLink><div><strong>{players.some(p=>p.teamId===team.teamId)?`${fmt(players.filter(p=>p.teamId===team.teamId).reduce((n,p)=>n+p.points,0))} recorded FPTS`:'Recorded points unavailable'}</strong></div></header></div>)}</PlayerSides>
    {!summary && !day?.future && day?.lineupCoverage!=='complete-current-roster' && <p className="source-note">Complete daily lineup unavailable. Verified slots are shown where recorded.</p>}
    {day?.future ? <p className="source-note">Lineup not available yet.</p> :
      [['Scoring starters',starters],['Bench / IR · excluded from fantasy totals',reserves]].map(([label,pairs])=><div className="box-lineup-group" key={label}>
        <h3>{label}</h3>
        {pairs.length ? pairs.map(({label:slot,players:pair},index)=><PlayerSides className={`box-lineup-row${summary?'':' has-slot'}`} key={`${slot}-${index}`}>
          <LineupPlayer player={pair[0]}/>
          {!summary&&<span className="box-lineup-slot">{slot}</span>}
          <LineupPlayer player={pair[1]} home/>
        </PlayerSides>) : <p className="source-note">No recorded players available.</p>}
      </div>)}
  </Card></Section>;
}
export default function MatchupDetail({season,week,match,updatedAt,refreshCount=0,live}) {
  const [snapshot,setSnapshot]=useState(null),[error,setError]=useState(false);
  const matchVersion=JSON.stringify(match);
  const detailPath=week.detailPath,detailVersion=week.detailVersion;
  const checkpoint=detailVersion?null:updatedAt;
  const requestVersion=JSON.stringify([detailPath,detailVersion,matchVersion,checkpoint]);
  // A successful manifest check retries a failed detail, but leaves loaded versions alone.
  useEffect(()=>{
    if(snapshot?.version===requestVersion && !error)return;
    let alive=true;
    setError(false);
    if(match&&detailPath)loadMatchupWeek(base,detailPath,checkpoint,fetch,detailVersion).then(data=>{
      if(!alive)return;
      const found=data.matchups.find(m=>m.key===matchupKey(match));
      if(found)setSnapshot({detail:found,match,updatedAt,version:requestVersion});
      setError(!found);
    }).catch(()=>{if(alive)setError(true);});
    else setError(true);
    return()=>{alive=false;};
  },[requestVersion,refreshCount]);
  const detail=snapshot?.detail;
  const context=live?.context||null;
  const original=snapshot?.match || match;
  const shown=live?overlayMatch(original,live.row,context,live.config,live.now):original;
  const shownDetail=live?overlayDetail(detail,original,live.row,context,live.config,live.now):detail;
  const oriented=match?orientMatchup(shown,shownDetail):null;
  return <div className="matchup-box-score"><h1 className="sr-only">{season} Week {week.week} matchup</h1><a className="matchup-back" href={scoreboardLink(season,week.week)}>← {season} Week {week.week} Matchups</a>
    {!match?<Card><p role="status">This matchup is unavailable. Return to the scoreboard to choose a matchup.</p></Card>:<>
      <Scorecard live={live} match={oriented.match} rolesVerified={oriented.rolesVerified} detail={oriented.detail} season={season} week={week} updatedAt={snapshot?.updatedAt ?? updatedAt}/>
      {!detail?<Card><p role={error?'alert':'status'}>{error?'Matchup details unavailable. Reload to retrieve the latest snapshot.':'Loading matchup details…'}</p></Card>:<>
        <DailyComparison detail={oriented.detail} match={oriented.match}/>
        <ScoringBreakdown detail={oriented.detail} teams={oriented.match.teams}/>
        {error&&<p className="source-note" role="status">Refresh failed. Showing the last complete matchup snapshot; updates will retry automatically.</p>}
      </>}
    </>}
  </div>;
}
