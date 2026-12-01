import { supabase } from './backend'

/** Pipelines que têm espelho no GHL (location Roga Village) */
export const GHL_TYPES = ['influenciador', 'convidado'] as const

/**
 * Envia a pessoa para o GHL (cria/atualiza contato + oportunidade na etapa espelhada).
 * Roda na Edge Function "ghl-sync" do Supabase, onde fica o token do GHL — nunca no navegador.
 */
export async function syncToGHL(personIds: string[]): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'No modo demonstração não há sincronização com o GHL. Conecte o Supabase para ativar.' }
  const { data, error } = await supabase.functions.invoke('ghl-sync', { body: { person_ids: personIds } })
  if (error) return { ok: false, message: error.message }
  const synced = (data as { synced?: number })?.synced ?? 0
  return { ok: true, message: `${synced} registro(s) sincronizado(s) com o GHL` }
}

/** Puxa do GHL as oportunidades dos pipelines espelhados (mudanças feitas lá aparecem aqui) */
export async function pullFromGHL(eventId: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Disponível só com o Supabase conectado.' }
  const { data, error } = await supabase.functions.invoke('ghl-sync', { body: { pull: true, event_id: eventId } })
  if (error) return { ok: false, message: error.message }
  const d = data as { updated?: number; created?: number }
  return { ok: true, message: `GHL → app: ${d.updated ?? 0} atualizados, ${d.created ?? 0} novos` }
}
