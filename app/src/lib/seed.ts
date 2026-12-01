import { STAGES_TEMPLATE } from './templates'
import { FEEDBACK_SEED, PAST_CONTENTS, PAST_EVENTS, PAST_PEOPLE, PAST_RUN } from './history'

export const stageRows = () =>
  STAGES_TEMPLATE.map((s, i) => ({
    id: `st-${s.type}-${i}`, type: s.type, name: s.name, color: s.color, is_won: !!s.won, is_lost: !!s.lost,
    ghl_pipeline_id: s.ghlP ?? null, ghl_stage_id: s.ghlS ?? null, position: i,
  }))

/** Dados iniciais do modo demonstração (no Supabase o mesmo conteúdo vem de supabase/seed.sql). */
export function buildSeed() {
  return {
    events: PAST_EVENTS,
    pipeline_stages: stageRows(),
    feedbacks: FEEDBACK_SEED,
    members: [],
    blocks: [], checklist_items: [], ab_items: [], activations: [], deliverables: [],
    run_of_show: PAST_RUN,
    contents: PAST_CONTENTS,
    people: PAST_PEOPLE,
  }
}
