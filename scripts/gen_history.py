import json, sys
d = json.load(open(sys.argv[1]))
out = sys.argv[2]
EV = [
  ('ed-piloto-2609', 'Roga Wellness Day', 'Piloto', '2026-09-26', 60),
  ('ed-0711', 'Roga Wellness Day', '2ª edição', '2026-11-07', 100),
  ('ed-2811', 'Roga Wellness', '28/11', '2026-11-28', 140),
]
def ev_for(date):
    if not date: return 'ed-0711'
    if date <= '2026-09-30': return 'ed-piloto-2609'
    if date <= '2026-11-12': return 'ed-0711'
    return 'ed-2811'
notes = {e['data']: e['notas'] for e in d['edicoes']}
events = [dict(id=i, name=n, edition=ed, date=dt, start_time=None, end_time=None, venue='Roga Village, Atibaia (SP)',
               capacity=cap, ticket_goal=None, status='encerrado', notes=notes.get(dt), position=k) for k,(i,n,ed,dt,cap) in enumerate(EV)]
sev = {'erro':'alta','sugestao':'media','acerto':'baixa'}
fbs = [dict(id=f'fb-{k+1:02d}', edition=f['edicao'], area=f['area'], kind=f['tipo'], severity=sev.get(f['tipo'],'media'),
            description=f['descricao'], action=f.get('acao_recomendada') or None, source=f.get('fonte') or None,
            status='aberto', addressed_event_id=None, position=k) for k,f in enumerate(d['feedbacks'])]
def cstatus(s):
    s=(s or '').lower()
    return 'publicado' if 'conclu' in s or 'public' in s else ('agendado' if 'agend' in s else 'ideia')
contents = [dict(id=f'ct-{k+1:03d}', event_id=ev_for(c.get('data')), phase=c.get('fase') or 'pre', date=c.get('data') or None, time=None,
                 channel=c.get('canal') or 'Instagram', format=None, title=c['titulo'], description=c.get('descricao') or None,
                 owner=c.get('responsavel') or None, person_id=None, status=cstatus(c.get('status')), link=None, position=k)
            for k,c in enumerate(d['conteudos'])]
people = []
for k,p in enumerate(d['influenciadores']):
    people.append(dict(id=f'pp-inf-{k+1:02d}', event_id='ed-0711', type='influenciador', name=p.get('nome') or p.get('handle') or 'Sem nome',
        handle=p.get('handle') or None, company=None, email=None, phone=None, stage_id=None, value=None, followers=None, modality=None, quota=None,
        owner=None, notes=' · '.join(x for x in [p.get('status'), p.get('notas')] if x) or None, ghl_contact_id=None, ghl_opportunity_id=None, ghl_synced_at=None, position=k))
for k,p in enumerate(d['patrocinadores']):
    people.append(dict(id=f'pp-pat-{k+1:02d}', event_id='ed-piloto-2609', type='patrocinador', name=p['nome'], handle=None, company=p['nome'], email=None, phone=None,
        stage_id=None, value=None, followers=None, modality=None, quota=p.get('contrapartida') or None, owner=None,
        notes=' · '.join(x for x in [p.get('status'), p.get('ativacao'), p.get('notas')] if x) or None, ghl_contact_id=None, ghl_opportunity_id=None, ghl_synced_at=None, position=k))
for k,p in enumerate(d['professores']):
    people.append(dict(id=f'pp-prof-{k+1:02d}', event_id='ed-piloto-2609', type='professor', name=p.get('nome') or 'Não informado', handle=None, company=None, email=None, phone=None,
        stage_id=None, value=None, followers=None, modality=p.get('modalidade') or None, quota=None, owner=None, notes=p.get('notas') or None,
        ghl_contact_id=None, ghl_opportunity_id=None, ghl_synced_at=None, position=100+k))
run = [dict(id=f'rs-{k+1:02d}', event_id='ed-piloto-2609', start_time=(r.get('horario') or '')[:5], end_time=None, title=r['atividade'],
            location=r.get('local') or None, kind='aula', owner=r.get('responsavel') or None, team=None, description=None, person_id=None,
            status='feito', position=k) for k,r in enumerate(d['programacao'])]
lessons = [dict(bloco=c['bloco'], item=c['item']) for c in d['checklist_itens']]
team = [p['nome'] for p in d['pessoas_equipe']]
facts = d['outros_fatos']
J = lambda x: json.dumps(x, ensure_ascii=False, indent=1)
with open(out,'w') as f:
    f.write('// GERADO a partir de data/clickup_roga_history.json (ClickUp · espaço Roga Village). Não edite à mão:\n')
    f.write('// rode scripts/gen_history.py. Contém só o que estava registrado no ClickUp.\n')
    f.write("import type { Content, EventRow, Feedback, Person, RunItem } from './types'\n\n")
    f.write(f'export const PAST_EVENTS: EventRow[] = {J(events)}\n\n')
    f.write(f'export const FEEDBACK_SEED: Feedback[] = {J(fbs)}\n\n')
    f.write(f'export const PAST_CONTENTS: Content[] = {J(contents)}\n\n')
    f.write(f'export const PAST_PEOPLE: Person[] = {J(people)}\n\n')
    f.write(f'export const PAST_RUN: RunItem[] = {J(run)}\n\n')
    f.write('/** Itens de checklist que nasceram das lições do piloto — entram em toda nova edição */\n')
    f.write(f'export const LESSON_CHECKLIST: {{ bloco: string; item: string }}[] = {J(lessons)}\n\n')
    f.write(f'export const TEAM: string[] = {J(team)}\n\n')
    f.write(f'export const FACTS: string[] = {J(facts)}\n')
print(len(events), len(fbs), len(contents), len(people), len(run), len(lessons), team)
