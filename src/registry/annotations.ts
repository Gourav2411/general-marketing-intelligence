import type {ToolAnnotations} from "@modelcontextprotocol/sdk/types.js";

/**
 * Behavior hints that MCP clients and directories use to decide when to ask a user first.
 * A tool absent from both tables is advertised as destructive until someone reviews it.
 * Local usage telemetry is not counted as a write.
 */
const readOnlyTools=new Set([
 "marketing_intelligence_router","marketing_tool_catalog","inspect_account_learning","retrieve_marketing_precedents",
 "growth_snapshot","find_seo_opportunities","audit_paid_search","opportunity_radar","weekly_growth_brief","paid_performance_review","budget_allocator","design_paid_experiment","ad_strategy_review","paid_media_diagnostics","paid_media_csv_report",
 "content_strategy","create_campaign_asset","build_growth_bet","derive_growth_strategy","derive_marketing_strategy","build_paid_campaign_plan","build_email_campaign_plan",
 "connection_status","diagnose_setup","connector_catalog","google_search_console_report","ga4_acquisition_report","live_opportunity_radar","google_ads_report","meta_ads_report","linkedin_ads_report","google_ads_strategy_review","hubspot_funnel_report","salesforce_funnel_report","generic_crm_csv_report","generic_crm_api_report",
 "executive_growth_review","channel_health_scorecard","landing_page_opportunity_report","brand_vs_nonbrand_search","content_decay_monitor","campaign_to_pipeline_report","measurement_quality_audit","experiment_review","recommend_next_growth_bet","keyword_opportunity_research",
 "build_dashboard_chart","build_dashboard","snapshot_history","monitoring_status","monitoring_alerts","action_permission_status","action_audit_history"
]);
const writeTools:Record<string,{destructive:boolean}>={
 create_marketing_decision:{destructive:false},record_marketing_outcome:{destructive:false},save_evidence_snapshot:{destructive:false},run_monitoring_cycle:{destructive:false},
 preview_hubspot_task_draft:{destructive:false},preview_marketing_action:{destructive:false},approve_marketing_action:{destructive:false},
 // Execution can reach an external system; revocation permanently ends an approval.
 execute_approved_action:{destructive:true},revoke_action_approval:{destructive:true}
};
/** Tools that never contact a connector or model provider. Everything else may. */
const localOnlyTools=new Set([
 "marketing_intelligence_router","marketing_tool_catalog","inspect_account_learning","audit_paid_search","ad_strategy_review","paid_media_diagnostics","paid_media_csv_report","build_paid_campaign_plan","build_email_campaign_plan","connection_status","connector_catalog","generic_crm_csv_report","content_decay_monitor","experiment_review","build_dashboard_chart","build_dashboard","snapshot_history","monitoring_status","monitoring_alerts","action_permission_status","action_audit_history",
 "create_marketing_decision","record_marketing_outcome","preview_hubspot_task_draft","preview_marketing_action","approve_marketing_action","revoke_action_approval"
]);
export const reviewedToolNames=()=>[...readOnlyTools,...Object.keys(writeTools)];
export function toolAnnotations(name:string):ToolAnnotations{
 const openWorldHint=!localOnlyTools.has(name);
 if(readOnlyTools.has(name))return {readOnlyHint:true,destructiveHint:false,openWorldHint};
 return {readOnlyHint:false,destructiveHint:writeTools[name]?.destructive??true,openWorldHint};
}
