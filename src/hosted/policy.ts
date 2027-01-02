export type HostedRole="viewer"|"analyst"|"admin";
export type Principal={tenantId:string;accountId:string;actorId:string;roles:HostedRole[];sources:string[]};
type ToolPolicy={sources:string[];minimumRole:HostedRole};

const viewer=(sources:string[]=[]):ToolPolicy=>({sources,minimumRole:"viewer"});
const analyst=(sources:string[]=[]):ToolPolicy=>({sources,minimumRole:"analyst"});
const admin=(sources:string[]=[]):ToolPolicy=>({sources,minimumRole:"admin"});

/** New tools fail closed until their sources and minimum role are reviewed. */
export const hostedToolPolicies:Record<string,ToolPolicy>={
 marketing_intelligence_router:viewer(),marketing_tool_catalog:viewer(),retrieve_marketing_precedents:viewer(),
 growth_snapshot:viewer(["gsc","ga4"]),find_seo_opportunities:viewer(["gsc","ga4"]),audit_paid_search:viewer(["paid_media_csv"]),opportunity_radar:viewer(["gsc","ga4"]),weekly_growth_brief:viewer(["gsc","ga4"]),paid_performance_review:viewer(["paid_media_csv"]),budget_allocator:viewer(["paid_media_csv"]),design_paid_experiment:viewer(["paid_media_csv"]),ad_strategy_review:viewer(["paid_media_csv"]),paid_media_diagnostics:viewer(["paid_media_csv"]),paid_media_csv_report:viewer(["paid_media_csv"]),
 content_strategy:viewer(),create_campaign_asset:viewer(),build_growth_bet:viewer(["gsc","ga4"]),derive_growth_strategy:viewer(["gsc","ga4"]),derive_marketing_strategy:viewer(["gsc","ga4"]),build_paid_campaign_plan:viewer(),build_email_campaign_plan:viewer(),
 connection_status:viewer(),diagnose_setup:viewer(),connector_catalog:viewer(),google_search_console_report:viewer(["gsc"]),ga4_acquisition_report:viewer(["ga4"]),live_opportunity_radar:viewer(["gsc","ga4"]),google_ads_report:viewer(["google_ads"]),meta_ads_report:viewer(["meta_ads"]),linkedin_ads_report:viewer(["linkedin_ads"]),google_ads_strategy_review:viewer(["google_ads"]),hubspot_funnel_report:viewer(["hubspot"]),salesforce_funnel_report:viewer(["salesforce"]),generic_crm_csv_report:viewer(["crm_csv"]),generic_crm_api_report:viewer(["crm_api"]),
 executive_growth_review:viewer(["gsc","ga4"]),channel_health_scorecard:viewer(["gsc","ga4"]),landing_page_opportunity_report:viewer(["gsc","ga4"]),brand_vs_nonbrand_search:viewer(["gsc"]),content_decay_monitor:viewer(["snapshots"]),campaign_to_pipeline_report:viewer(["google_ads","crm"]),measurement_quality_audit:viewer(),experiment_review:viewer(),recommend_next_growth_bet:viewer(),keyword_opportunity_research:viewer(["gsc"]),build_dashboard_chart:viewer(),build_dashboard:viewer(),inspect_account_learning:viewer(["decisions"]),snapshot_history:viewer(["snapshots"]),monitoring_status:viewer(["monitoring"]),monitoring_alerts:viewer(["monitoring"]),action_permission_status:viewer(["actions"]),action_audit_history:viewer(["actions"]),
 create_marketing_decision:analyst(["decisions"]),record_marketing_outcome:analyst(["decisions"]),save_evidence_snapshot:analyst(["gsc","ga4"]),run_monitoring_cycle:analyst(["gsc","ga4","google_ads","crm","monitoring"]),preview_hubspot_task_draft:analyst(["actions","hubspot"]),preview_marketing_action:analyst(["actions"]),revoke_action_approval:analyst(["actions"]),
 approve_marketing_action:admin(["actions"]),execute_approved_action:admin(["actions"])
};

const roleRank:Record<HostedRole,number>={viewer:1,analyst:2,admin:3};
const crmSources=["hubspot","salesforce","crm_csv","crm_api"];
export function authorizeTool(principal:Principal,tool:string,tenantSources:string[]){
 const policy=hostedToolPolicies[tool];
 if(!policy)throw new Error(`Tool '${tool}' is not approved for hosted execution`);
 const highest=principal.roles.reduce((rank,role)=>Math.max(rank,roleRank[role]??0),0);
 if(highest<roleRank[policy.minimumRole])throw new Error(`${policy.minimumRole[0].toUpperCase()+policy.minimumRole.slice(1)} role required`);
 const effective=new Set(principal.sources.filter(source=>tenantSources.includes(source)));
 for(const source of policy.sources){const allowed=source==="crm"?crmSources.some(value=>effective.has(value)):effective.has(source);if(!allowed)throw new Error(`Source permission '${source}' is required`);}
 return policy.sources;
}

const credentialSources:Record<string,string[]>={GSC_SITE_URL:["gsc"],GA4_PROPERTY_ID:["ga4"],GOOGLE_SERVICE_ACCOUNT_JSON:["gsc","ga4"],GOOGLE_APPLICATION_CREDENTIALS:["gsc","ga4"],GOOGLE_ADS_CUSTOMER_ID:["google_ads"],GOOGLE_ADS_DEVELOPER_TOKEN:["google_ads"],GOOGLE_ADS_CLIENT_ID:["google_ads"],GOOGLE_ADS_CLIENT_SECRET:["google_ads"],GOOGLE_ADS_REFRESH_TOKEN:["google_ads"],GOOGLE_ADS_LOGIN_CUSTOMER_ID:["google_ads"],META_AD_ACCOUNT_ID:["meta_ads"],META_ACCESS_TOKEN:["meta_ads"],META_API_VERSION:["meta_ads"],META_CONVERSION_ACTION:["meta_ads"],LINKEDIN_AD_ACCOUNT_ID:["linkedin_ads"],LINKEDIN_ACCESS_TOKEN:["linkedin_ads"],LINKEDIN_API_VERSION:["linkedin_ads"],HUBSPOT_ACCESS_TOKEN:["hubspot"],SALESFORCE_INSTANCE_URL:["salesforce"],SALESFORCE_ACCESS_TOKEN:["salesforce"],GENERIC_CRM_CSV:["crm_csv"],GENERIC_CRM_API_CONFIG:["crm_api"],GENERIC_CRM_API_TOKEN:["crm_api"],PAID_MEDIA_CSV:["paid_media_csv"],MCP_ACCESS_MODE:["actions"]};
const safeShared=new Set(["CRM_PROVIDER","CURRENCY_CODE","NUMBER_LOCALE","AI_PROVIDER","OPENAI_API_KEY","OPENAI_MODEL"]);
export function credentialsForSources(credentials:Record<string,string>,sources:string[]){const allowed=new Set(sources);return Object.fromEntries(Object.entries(credentials).filter(([key])=>safeShared.has(key)||(credentialSources[key]?.some(source=>allowed.has(source))??false)));}
export function scopedCredentialKeys() {
  return [...Object.keys(credentialSources), ...safeShared];
}
