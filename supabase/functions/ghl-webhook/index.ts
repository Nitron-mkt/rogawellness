// Edge Function: recebe o webhook de um Workflow do GHL ("Opportunity Stage Changed" → Webhook)
// e atualiza a etapa da pessoa no app em tempo real.
// URL: https://<projeto>.supabase.co/functions/v1/ghl-webhook?secret=<GHL_WEBHOOK_SECRET>
// Deploy com --no-verify-jwt (o GHL não manda JWT; a proteção é o secret na URL).
import { createClient } from 'npm:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const url = new URL(req.url)
  if (url.searchParams.get('secret') !== Deno.env.get('GHL_WEBHOOK_SECRET')) return new Response('forbidden', { status: 403 })
  const b = await req.json().catch(() => ({})) as Record<string, any>
  // o GHL manda nomes diferentes conforme o tipo de gatilho; aceitamos os mais comuns
  const oppId = b.opportunity_id ?? b.opportunityId ?? b.id ?? b.opportunity?.id
  const stageId = b.pipeline_stage_id ?? b.pipelineStageId ?? b.pipleline_stage_id ?? b.opportunity?.pipelineStageId
  if (!oppId || !stageId) return new Response(JSON.stringify({ ignored: true }), { status: 200 })

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { db: { schema: 'roga' } })
  const { data: stage } = await admin.from('pipeline_stages').select('id').eq('ghl_stage_id', stageId).maybeSingle()
  if (!stage) return new Response(JSON.stringify({ ignored: 'etapa não espelhada' }), { status: 200 })
  const { data, error } = await admin.from('people').update({ stage_id: stage.id, ghl_synced_at: new Date().toISOString() }).eq('ghl_opportunity_id', oppId).select('id')
  return new Response(JSON.stringify({ updated: data?.length ?? 0, error: error?.message }), { status: 200, headers: { 'Content-Type': 'application/json' } })
})
