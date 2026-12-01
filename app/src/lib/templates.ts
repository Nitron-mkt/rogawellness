// Modelos padrão aplicados ao criar uma nova edição. Edite à vontade: é só texto.
// offset = dias em relação ao dia do evento (negativo = antes, positivo = depois)

import type { Phase, Priority, PersonType } from './types'

export interface TplItem { t: string; offset: number; p?: Priority; phase?: Phase }
export interface TplBlock { name: string; color: string; description: string; items: TplItem[] }

export const CHECKLIST_TEMPLATE: TplBlock[] = [
  {
    name: 'Estratégia & Financeiro', color: 'neutral', description: 'Orçamento, metas, contratos e políticas',
    items: [
      { t: 'Definir data, capacidade e meta de ingressos', offset: -90, p: 'critica' },
      { t: 'Orçamento aprovado (receitas x custos por bloco)', offset: -80, p: 'critica' },
      { t: 'Precificação e virada de lotes definida', offset: -75, p: 'alta' },
      { t: 'Política de troca, transferência e cancelamento publicada', offset: -60, p: 'alta' },
      { t: 'Seguro do evento contratado', offset: -30, p: 'alta' },
      { t: 'Fluxo de caixa: datas de pagamento de fornecedores e professores', offset: -21 },
    ],
  },
  {
    name: 'Local & Infraestrutura', color: 'teal', description: 'Espaço, estrutura, segurança e plano B',
    items: [
      { t: 'Vistoria técnica no Roga com mapa de áreas (aulas, A&B, ativações, palco)', offset: -60, p: 'alta' },
      { t: 'Plano de chuva / calor (tendas, sombra, áreas cobertas)', offset: -45, p: 'critica' },
      { t: 'Som, microfones e energia (gerador / pontos de tomada)', offset: -30, p: 'alta' },
      { t: 'Banheiros e vestiários dimensionados para a capacidade', offset: -30, p: 'alta' },
      { t: 'Segurança na água: salva-vidas e regras de uso', offset: -21, p: 'critica' },
      { t: 'Ambulância / brigada e kit de primeiros socorros', offset: -21, p: 'critica' },
      { t: 'Sinalização: como chegar, estacionamento, mapa do dia', offset: -14 },
      { t: 'Estacionamento e fluxo de chegada (Waze "Roga Village")', offset: -14 },
      { t: 'Limpeza, coleta seletiva e sustentabilidade', offset: -10 },
      { t: 'Montagem concluída e checada (D-1)', offset: -1, p: 'critica' },
    ],
  },
  {
    name: 'Programação & Professores', color: 'green', description: 'Grade de aulas, contratação e briefing',
    items: [
      { t: 'Grade de programação fechada', offset: -60, p: 'critica' },
      { t: 'Professores contratados com contrato e cachê', offset: -45, p: 'alta' },
      { t: 'Briefing enviado a cada professor (horário, local, duração, público)', offset: -14 },
      { t: 'Equipamentos por aula (tapetes, banheira de gelo, som, sauna)', offset: -10, p: 'alta' },
      { t: 'Camarim / área de apoio dos professores', offset: -3 },
      { t: 'Pagamento dos professores', offset: 5, phase: 'pos' },
    ],
  },
  {
    name: 'A&B', color: 'amber', description: 'Cardápio, fornecedores, hidratação e restrições',
    items: [
      { t: 'Cardápio por momento do dia aprovado', offset: -30, p: 'alta' },
      { t: 'Fornecedores cotados e fechados', offset: -21, p: 'alta' },
      { t: 'Mapeamento de restrições alimentares dos inscritos', offset: -7 },
      { t: 'Hidratação contínua (pontos de água, gelo, copos reutilizáveis)', offset: -7, p: 'critica' },
      { t: 'Degustação / validação final do cardápio', offset: -10 },
      { t: 'Escala de reposição durante o dia', offset: -2 },
    ],
  },
  {
    name: 'Patrocínio & Ativações', color: 'violet', description: 'Cotas, contratos e manual de ativação',
    items: [
      { t: 'Deck de patrocínio com cotas e contrapartidas', offset: -90, p: 'alta' },
      { t: 'Contratos de patrocínio assinados', offset: -45, p: 'critica' },
      { t: 'Manual de ativação por marca (espaço, horário, entregáveis)', offset: -30, p: 'alta' },
      { t: 'Aprovação das peças com logos das marcas', offset: -21 },
      { t: 'Montagem das ativações conferida', offset: -1, p: 'alta' },
      { t: 'Relatório de entrega para cada patrocinador', offset: 10, phase: 'pos', p: 'alta' },
    ],
  },
  {
    name: 'Influenciadores & Convidados', color: 'clay', description: 'Lista, convites, guia e acompanhamento',
    items: [
      { t: 'Lista de influenciadores ranqueada e aprovada', offset: -45, p: 'alta' },
      { t: 'Convites enviados e acompanhados no pipeline', offset: -35 },
      { t: 'Guia do convidado (o que levar, horários, regras)', offset: -10 },
      { t: 'Lista de credenciamento VIP fechada', offset: -3, p: 'alta' },
      { t: 'Kits / brindes montados', offset: -2 },
      { t: 'Acompanhar postagens e repostar', offset: 3, phase: 'pos' },
    ],
  },
  {
    name: 'Comunicação & Conteúdo', color: 'blue', description: 'LP, calendário, captação e cobertura',
    items: [
      { t: 'Landing page revisada (preço, FAQ, política, mapa)', offset: -60, p: 'alta' },
      { t: 'Calendário de conteúdo pré-evento aprovado', offset: -50 },
      { t: 'Fotógrafo e videomaker contratados', offset: -30, p: 'alta' },
      { t: 'Roteiro de captação do dia (shot list)', offset: -5 },
      { t: 'Aftermovie e álbum de fotos publicados', offset: 3, phase: 'pos' },
    ],
  },
  {
    name: 'Ingressos & Experiência', color: 'red', description: 'Venda, comunicação com inscritos e credenciamento',
    items: [
      { t: 'Plataforma de ingressos configurada e testada', offset: -60, p: 'critica' },
      { t: 'E-mail / WhatsApp de confirmação automático', offset: -55 },
      { t: 'Guia do participante enviado aos inscritos', offset: -3, p: 'alta' },
      { t: 'Credenciamento: lista, pulseiras e fila rápida', offset: -1, p: 'critica' },
      { t: 'Pesquisa NPS enviada', offset: 1, phase: 'pos', p: 'alta' },
    ],
  },
  {
    name: 'Operação do dia', color: 'neutral', description: 'Equipe, comunicação interna e contingência',
    items: [
      { t: 'Escala da equipe com funções e horários', offset: -7, p: 'alta' },
      { t: 'Rádios / grupo de WhatsApp da operação', offset: -2 },
      { t: 'Briefing geral da equipe', offset: 0, p: 'critica', phase: 'dia' },
      { t: 'Achados e perdidos e ponto de informação', offset: 0, phase: 'dia' },
      { t: 'Desmontagem e devolução de equipamentos', offset: 0, phase: 'dia' },
    ],
  },
  {
    name: 'Pós-evento', color: 'teal', description: 'Fechamento, feedback e aprendizado',
    items: [
      { t: 'Reunião de feedback com a equipe (registrar no módulo Feedbacks)', offset: 3, p: 'alta', phase: 'pos' },
      { t: 'Prestação de contas (orçado x realizado)', offset: 10, p: 'alta', phase: 'pos' },
      { t: 'Agradecimentos a parceiros, professores e influenciadores', offset: 4, phase: 'pos' },
      { t: 'Save the date da próxima edição', offset: 14, phase: 'pos' },
    ],
  },
]

export const RUN_TEMPLATE: { s: string; e: string; t: string; loc: string; k: string; d?: string }[] = [
  { s: '05:30', e: '06:30', t: 'Montagem final e checagem de áreas', loc: 'Geral', k: 'operacao' },
  { s: '06:30', e: '06:50', t: 'Briefing geral da equipe', loc: 'Base operação', k: 'operacao' },
  { s: '07:00', e: '08:00', t: 'Credenciamento + welcome drink', loc: 'Recepção', k: 'refeicao' },
  { s: '07:45', e: '08:00', t: 'Boas-vindas e abertura', loc: 'Palco', k: 'palco' },
  { s: '08:00', e: '09:00', t: 'Aula de abertura (yoga)', loc: 'Deck principal', k: 'aula' },
  { s: '09:00', e: '09:45', t: 'Café da manhã', loc: 'Área A&B', k: 'refeicao' },
  { s: '09:45', e: '10:30', t: 'Breathwork', loc: 'Deck principal', k: 'aula' },
  { s: '10:30', e: '11:30', t: 'Banho de gelo / recovery', loc: 'Área recovery', k: 'aula' },
  { s: '11:30', e: '12:30', t: 'Talk / painel', loc: 'Palco', k: 'palco' },
  { s: '12:30', e: '14:00', t: 'Almoço', loc: 'Área A&B', k: 'refeicao' },
  { s: '14:00', e: '15:00', t: 'Sound healing', loc: 'Deck principal', k: 'aula' },
  { s: '15:00', e: '16:00', t: 'Aula funcional / movimento', loc: 'Gramado', k: 'aula' },
  { s: '16:00', e: '16:45', t: 'Ativação de patrocinadores + coffee', loc: 'Vila das marcas', k: 'ativacao' },
  { s: '17:00', e: '17:45', t: 'Meditação do pôr do sol', loc: 'Deck principal', k: 'aula' },
  { s: '17:45', e: '18:00', t: 'Encerramento e foto oficial', loc: 'Palco', k: 'palco' },
  { s: '18:00', e: '20:00', t: 'Desmontagem', loc: 'Geral', k: 'operacao' },
]

export const AB_TEMPLATE: { m: string; i: string; dietary?: string }[] = [
  { m: 'Recepção / welcome drink', i: 'Suco detox / água saborizada' },
  { m: 'Recepção / welcome drink', i: 'Shot de gengibre', dietary: 'vegano' },
  { m: 'Café da manhã', i: 'Frutas da estação', dietary: 'vegano, sem glúten' },
  { m: 'Café da manhã', i: 'Pães e bolos funcionais' },
  { m: 'Café da manhã', i: 'Opção sem glúten / sem lactose', dietary: 'sem glúten, sem lactose' },
  { m: 'Hidratação contínua', i: 'Água mineral / pontos de refil' },
  { m: 'Hidratação contínua', i: 'Água de coco' },
  { m: 'Hidratação contínua', i: 'Gelo (bebidas + recovery)' },
  { m: 'Pós-aula / recovery', i: 'Isotônico / eletrólitos' },
  { m: 'Almoço', i: 'Prato principal + opção vegana', dietary: 'opção vegana' },
  { m: 'Almoço', i: 'Saladas e acompanhamentos' },
  { m: 'Coffee break', i: 'Snacks saudáveis / barrinhas' },
  { m: 'Sunset / encerramento', i: 'Bebida de encerramento (kombucha / drink sem álcool)' },
  { m: 'Equipe e staff', i: 'Refeição da equipe' },
  { m: 'Camarim professores', i: 'Frutas, água e snacks' },
]

export const CONTENT_TEMPLATE: { off: number; ch: string; t: string; ph: Phase }[] = [
  { off: -60, ch: 'Instagram Feed', t: 'Anúncio oficial da edição + save the date', ph: 'pre' },
  { off: -50, ch: 'WhatsApp', t: 'Aviso de pré-venda para a base', ph: 'pre' },
  { off: -45, ch: 'Instagram Reels', t: 'Abertura de vendas (1º lote)', ph: 'pre' },
  { off: -35, ch: 'Instagram Feed', t: 'Line-up de professores (carrossel)', ph: 'pre' },
  { off: -28, ch: 'Instagram Reels', t: 'Collab com influenciador', ph: 'pre' },
  { off: -21, ch: 'Instagram Stories', t: 'Virada de lote / urgência', ph: 'pre' },
  { off: -14, ch: 'Instagram Feed', t: 'FAQ carrossel: o que levar, segurança na água', ph: 'pre' },
  { off: -10, ch: 'Instagram Feed', t: 'Depoimentos da edição anterior', ph: 'pre' },
  { off: -7, ch: 'Instagram Stories', t: 'Como chegar: busque Roga Village no Waze', ph: 'pre' },
  { off: -3, ch: 'WhatsApp', t: 'Guia do participante para inscritos', ph: 'pre' },
  { off: -1, ch: 'Instagram Stories', t: 'Contagem regressiva + bastidores da montagem', ph: 'pre' },
  { off: 0, ch: 'Instagram Stories', t: 'Cobertura ao vivo (stories a cada bloco)', ph: 'dia' },
  { off: 0, ch: 'Instagram Reels', t: 'Reels dos momentos-chave (gelo, sunset)', ph: 'dia' },
  { off: 0, ch: 'Instagram Stories', t: 'Marcações dos patrocinadores nas ativações', ph: 'dia' },
  { off: 1, ch: 'Instagram Feed', t: 'Agradecimento + primeiras fotos', ph: 'pos' },
  { off: 3, ch: 'Instagram Reels', t: 'Aftermovie oficial', ph: 'pos' },
  { off: 4, ch: 'E-mail', t: 'Álbum de fotos + pesquisa NPS', ph: 'pos' },
  { off: 7, ch: 'Instagram Feed', t: 'Depoimentos dos participantes', ph: 'pos' },
  { off: 14, ch: 'Instagram Feed', t: 'Save the date da próxima edição', ph: 'pos' },
]

// Etapas do pipeline. Influenciadores e convidados espelham os pipelines "Influencers" e
// "Wellness" do GHL (Roga Village); os ids permitem a sincronização nos dois sentidos.
export const STAGES_TEMPLATE: { type: PersonType; name: string; color: string; won?: boolean; lost?: boolean; ghlP?: string; ghlS?: string }[] = [
  { type: 'influenciador', name: 'Prospectando', color: 'neutral', ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: '9b093e7e-9f0f-4702-b1bd-25cb632b4521' },
  { type: 'influenciador', name: 'Respondeu', color: 'blue', ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: 'faf2abfd-28d0-4b8c-bc6e-b8468ff986ce' },
  { type: 'influenciador', name: 'Paulinho apresentou', color: 'violet', ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: '36b46919-0678-462b-9e67-96d44d66f9ba' },
  { type: 'influenciador', name: 'Convite aceito', color: 'teal', ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: '0f95db3e-33d3-4735-9996-cb93b750e362' },
  { type: 'influenciador', name: 'Desenhando o evento', color: 'amber', ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: 'a946d7c4-fb86-4042-b19d-e16c56404182' },
  { type: 'influenciador', name: 'Evento fechado', color: 'green', won: true, ghlP: 'nGm4BSkKBkQ13lG8ajSk', ghlS: 'cb7503e8-da88-458f-b94c-354ad3cb0883' },

  { type: 'convidado', name: 'Lead', color: 'neutral', ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: '8b223d1b-9f09-4fdf-90d8-23368aced120' },
  { type: 'convidado', name: 'Em conversa', color: 'blue', ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: 'c1a28fd7-e8e3-476e-9a00-2064727d1c6e' },
  { type: 'convidado', name: 'Link enviado', color: 'violet', ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: 'b173c5a8-a879-4412-b3d4-1f8c60e9b0ff' },
  { type: 'convidado', name: 'Inscrito', color: 'teal', ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: '3cdd9e6e-3c46-43a1-9bfb-a5d5cc7bce01' },
  { type: 'convidado', name: 'Guia enviado', color: 'amber', ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: '99d5df67-f9f7-4ba4-a18a-622cc40c4780' },
  { type: 'convidado', name: 'Compareceu', color: 'green', won: true, ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: 'd0b683dc-be96-411f-9124-c282f6417295' },
  { type: 'convidado', name: 'Perdido', color: 'red', lost: true, ghlP: 'H3NfwMM97vCrBPL4AWYr', ghlS: '71ad871e-96e0-4b3f-8b19-8b908e3bb006' },

  { type: 'patrocinador', name: 'Mapeado', color: 'neutral' },
  { type: 'patrocinador', name: 'Contato feito', color: 'blue' },
  { type: 'patrocinador', name: 'Deck enviado', color: 'violet' },
  { type: 'patrocinador', name: 'Negociação', color: 'amber' },
  { type: 'patrocinador', name: 'Contrato assinado', color: 'green', won: true },
  { type: 'patrocinador', name: 'Ativação entregue', color: 'teal', won: true },
  { type: 'patrocinador', name: 'Perdido', color: 'red', lost: true },

  { type: 'professor', name: 'Mapeado', color: 'neutral' },
  { type: 'professor', name: 'Contato feito', color: 'blue' },
  { type: 'professor', name: 'Proposta / cachê', color: 'amber' },
  { type: 'professor', name: 'Confirmado', color: 'teal' },
  { type: 'professor', name: 'Contrato assinado', color: 'green', won: true },
  { type: 'professor', name: 'Aula realizada / pago', color: 'violet', won: true },
  { type: 'professor', name: 'Não vai participar', color: 'red', lost: true },
]
