# Roga Wellness

## 📋 Organizador de eventos (`app/`)

App web para organizar cada edição do Roga Wellness Day em um só lugar:

| Módulo | O que faz |
|---|---|
| **Visão geral** | Contagem regressiva, progresso dos checklists, radar de riscos (atrasos, itens sem dono, A&B sem horário, falta de hidratação…), próximos 7 dias, próximos conteúdos. |
| **Checklists** | Tarefas em **blocos** (Estratégia, Infra, Programação, A&B, Patrocínio, Influenciadores, Comunicação, Ingressos, Operação, Pós). Visões por bloco, por prazo e por pessoa. Itens 💡 vêm das lições do piloto. |
| **Tempo & movimento** | Grade minuto a minuto: roteiro, visão por espaço (detecta choque de espaço/pessoa) e modo **Ao vivo** para o dia do evento. Imprime e exporta CSV. |
| **A&B** | Cardápio por momento do dia, fornecedor, quantidades, horário combinado com a cozinha, custo total e por participante. |
| **Patrocínios & ativações** | Cada marca, cota, valor e **o que vamos fazer com cada ativação** (onde, quando, dono, entregáveis, materiais, KPI). |
| **Pipeline de pessoas** | Kanban de influenciadores, patrocinadores, professores e convidados. Influenciadores e convidados espelham os pipelines **Influencers** e **Wellness** do GHL (Roga Village). |
| **Gantt de entregas** | Linha do tempo das entregas de cada pessoa/marca; arraste para mover datas; roteiro padrão por tipo com um clique. |
| **Conteúdos** | Calendário pré / dia / pós em lista, calendário mensal e kanban de status. |
| **Feedbacks & lições** | 36 lições do piloto (ata de 29/09/2026, ClickUp). Cada uma vira tarefa da edição atual com um clique. Rodada de feedback em lote. |
| **Edições** | Cria a próxima edição a partir dos modelos (ou duplicando outra), com prazos calculados pela data do evento. |

Atalhos: `Ctrl/⌘ K` busca e cria qualquer coisa · `g` + letra navega (`g c` checklists, `g t` tempo & movimento, `g i` pipeline…).

### Rodar localmente
```bash
cd app
npm install
npm run dev
```
Sem configurar nada, o app roda em **modo demonstração** (dados ficam no navegador) — bom para testar.

### Nuvem (Supabase) — equipe junta, com login e tempo real
O organizador vive no projeto **hyakgroup**, isolado no schema **`roga`** (não mexe nas tabelas do `public`).
Schema, segurança e histórico já foram aplicados (`supabase/migrations/20261201000000_roga_organizer.sql` + `supabase/seed.sql`).
1. **Expor o schema:** Supabase → *Project Settings → Data API → Exposed schemas* → adicionar `roga` → salvar.
2. Admins/equipe ficam em `roga.members`: `insert into roga.members (email, name, role) values ('voce@empresa.com.br', 'Seu nome', 'editor');`
   O login é o mesmo Auth do hyakgroup, mas só quem está em `roga.members` vê os dados; o link mágico não cria usuários novos
   (crie a pessoa em *Authentication → Users → Invite* se ela ainda não tiver conta).
   Os demais você adiciona pela tela **Edições → Equipe com acesso**. Só e-mails cadastrados entram.
3. Em *Authentication → URL Configuration*, coloque a URL onde o app vai ficar (ex.: `https://rogavillage.com.br/organizador/`).
4. `app/.env.example` já aponta para o hyakgroup / schema `roga` — copie para `app/.env.local`.

### Sincronização com o GHL
```bash
supabase functions deploy ghl-sync
supabase functions deploy ghl-webhook --no-verify-jwt
supabase secrets set GHL_TOKEN=<private integration token> GHL_LOCATION_ID=uqZMP3rxrdHqMHPQYRAp GHL_WEBHOOK_SECRET=<um segredo qualquer>
```
- **App → GHL:** botão *Sincronizar GHL* no Pipeline (e ao arrastar um card já vinculado) cria/atualiza contato + oportunidade na etapa espelhada.
- **GHL → app:** o mesmo botão puxa as oportunidades dos pipelines *Influencers* e *Wellness*. Para tempo real, crie no GHL um Workflow
  *Opportunity Stage Changed → Webhook* apontando para `https://<projeto>.supabase.co/functions/v1/ghl-webhook?secret=<GHL_WEBHOOK_SECRET>`.
- Patrocinadores e professores têm funil próprio só no app (não existe pipeline equivalente no GHL hoje).

### Publicar na HostGator
`npm run build` gera `app/dist/` — é só subir o conteúdo para uma pasta do `public_html` (funciona em subpasta).
Automático: o workflow `.github/workflows/deploy-hostgator.yml` publica a cada push na `main`. Configure em *Settings → Secrets* do GitHub:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_SERVER_DIR` (ex.: `public_html/organizador/`).

### Dados históricos
`data/clickup_roga_history.json` foi extraído do ClickUp (espaço Roga Village). Para regenerar os dados iniciais:
```bash
python3 scripts/gen_history.py data/clickup_roga_history.json app/src/lib/history.ts
npx --prefix app esbuild scripts/seed-sql.ts --bundle --platform=node --outfile=/tmp/seed.cjs && node /tmp/seed.cjs > supabase/seed.sql
```

---

## 🔎 Raspagem de influencers
Ver [`apify/README.md`](apify/README.md).
