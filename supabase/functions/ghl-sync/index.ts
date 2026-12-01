// Edge Function: sincroniza o pipeline do app com o GHL (LeadConnector) nos dois sentidos.
//  POST { person_ids: string[] }          → app → GHL (upsert de contato + oportunidade na etapa espelhada)
//  POST { pull: true, event_id: string }  → GHL → app (traz/atualiza oportunidades dos pipelines espelhados)
// Secrets necessários: GHL_TOKEN (Private Integration Token da location Roga Village), GHL_LOCATION_ID
import { createClient } from 'npm:@supabase/supabase-js@2'

const GHL = 'https://services.leadconnectorhq.com'
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const TOKEN = Deno.env.get('GHL_TOKEN') ?? ''
const LOCATION = Deno.env.get('GHL_LOCATION_ID') ?? ''

async function ghl(path: string, init: RequestInit = {}) {
  const r = await fetch(GHL + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, Version: '2021-07-28', 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers ?? {}) },
  })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`GHL ${r.status} ${path}: ${JSON.stringify(body).slice(0, 300)}`)
  return body
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!TOKEN || !LOCATION) return json({ error: 'Configure os secrets GHL_TOKEN e GHL_LOCATION_ID na função.' }, 500)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { db: { schema: 'roga' } })
  // só membros com permissão de edição podem sincronizar
  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data: u } = await admin.auth.getUser(jwt)
  const email = u.user?.email?.toLowerCase()
  const { data: member } = await admin.from('members').select('role').ilike('email', email ?? '-').maybeSingle()
  if (!member || member.role === 'leitor') return json({ error: 'Sem permissão' }, 403)

  const body = await req.json().catch(() => ({}))
  const { data: stages } = await admin.from('pipeline_stages').select('*')
  const stageById = new Map((stages ?? []).map((s) => [s.id, s]))

  try {
    if (body.pull) {
      const eventId = body.event_id as string
      const pipelines = [...new Set((stages ?? []).filter((s) => s.ghl_pipeline_id).map((s) => `${s.type}|${s.ghl_pipeline_id}`))]
      let updated = 0, created = 0
      for (const key of pipelines) {
        const [type, pipelineId] = key.split('|')
        let page = 1
        while (page < 50) {
          const res = await ghl(`/opportunities/search?location_id=${LOCATION}&pipeline_id=${pipelineId}&limit=100&page=${page}`)
          const opps = (res.opportunities ?? []) as Record<string, any>[]
          for (const o of opps) {
            const stage = (stages ?? []).find((s) => s.ghl_stage_id === o.pipelineStageId)
            const { data: existing } = await admin.from('people').select('id, stage_id').eq('ghl_opportunity_id', o.id).eq('event_id', eventId).maybeSingle()
            if (existing) {
              if (stage && existing.stage_id !== stage.id) { await admin.from('people').update({ stage_id: stage.id, ghl_synced_at: new Date().toISOString() }).eq('id', existing.id); updated++ }
            } else {
              await admin.from('people').insert({
                event_id: eventId, type, name: o.contact?.name || o.name || 'Sem nome', email: o.contact?.email ?? null, phone: o.contact?.phone ?? null,
                stage_id: stage?.id ?? null, value: o.monetaryValue ?? null, ghl_contact_id: o.contactId ?? o.contact?.id ?? null, ghl_opportunity_id: o.id,
                ghl_synced_at: new Date().toISOString(), notes: 'Importado do GHL',
              })
              created++
            }
          }
          if (opps.length < 100) break
          page++
        }
      }
      return json({ updated, created })
    }

    const ids = (body.person_ids ?? []) as string[]
    const { data: people } = await admin.from('people').select('*, events(name, edition)').in('id', ids)
    let synced = 0
    for (const p of people ?? []) {
      const stage = stageById.get(p.stage_id)
      if (!stage?.ghl_pipeline_id || !stage.ghl_stage_id) continue // etapa sem espelho no GHL
      let contactId = p.ghl_contact_id
      if (!contactId) {
        const c = await ghl('/contacts/upsert', {
          method: 'POST',
          body: JSON.stringify({ locationId: LOCATION, name: p.name, email: p.email ?? undefined, phone: p.phone ?? undefined, tags: ['roga-wellness', p.type, `${p.events?.name} ${p.events?.edition}`.trim()] }),
        })
        contactId = c.contact?.id
      }
      const opp = {
        pipelineId: stage.ghl_pipeline_id, pipelineStageId: stage.ghl_stage_id, name: `${p.name} · ${p.events?.edition ?? 'Roga Wellness'}`,
        status: stage.is_lost ? 'lost' : stage.is_won ? 'won' : 'open', monetaryValue: p.value ?? undefined,
      }
      let oppId = p.ghl_opportunity_id
      if (oppId) await ghl(`/opportunities/${oppId}`, { method: 'PUT', body: JSON.stringify(opp) })
      else oppId = (await ghl('/opportunities/', { method: 'POST', body: JSON.stringify({ ...opp, locationId: LOCATION, contactId }) })).opportunity?.id
      await admin.from('people').update({ ghl_contact_id: contactId, ghl_opportunity_id: oppId, ghl_synced_at: new Date().toISOString() }).eq('id', p.id)
      synced++
    }
    return json({ synced })
  } catch (e) {
    return json({ error: (e as Error).message }, 502)
  }
})
