import React from 'react';
import { Team, TeamLink } from './Standings';
import { Match } from './Recaps';
import { Card, Section } from './Layout';
export default function Playoffs({ bracket }) {
  if (!bracket?.rounds?.length) return null;
  return <Section className="bracket-section" title="Playoff Bracket" achievement={bracket.champion && <>Champion · <TeamLink team={bracket.champion}/></>}>
    <Card><div className="bracket">{bracket.rounds.map((round,i)=><div className={`round ${round.status}`} key={round.week}>
      <h3>{round.title}<span>{round.status==='active'?'Active':round.status==='upcoming'?'Upcoming':`Week ${round.week} · Final`}</span></h3>
      {round.matches.map((match,j)=><div className={i===bracket.rounds.length-1 && bracket.champion?'championship-match':''} key={j}><Match match={match} completed={round.status==='completed'} linkTeams/>{round.status==='completed' && match.winnerId && <p className="advances"><TeamLink team={match.teams.find(t=>t.teamId===match.winnerId)}/> {i===bracket.rounds.length-1?'wins the championship':'advances →'}</p>}</div>)}
      {round.byes.map(team=><div className="bye" key={team.teamId}><Team team={team} link/><span>Bye to semifinals</span></div>)}
      {round.status==='upcoming' && <p className="pending-round">{i===1?'First-round':'Semifinal'} winners</p>}
    </div>)}</div></Card>
  </Section>;
}
