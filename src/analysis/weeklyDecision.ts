import type { AdsRow } from "../types.js";
import { money, sum } from "./metrics.js";
import { semAudit, type SemDecision } from "./sem.js";

export interface DecisionOptions {maxCostPerSql?:number;maturityDays?:number}
export interface BudgetPlan {scale:{campaign:SemDecision;amount:number}[];deployed:number;reserve?:number}
const DEPLOYABLE_SHARE=.85,TRANCHES=4;

/** Every report takes its paid call from semAudit, so they cannot disagree about a campaign. Each scale test is bounded by the audit's suggested increase on observed spend: past pipeline/spend says nothing about how much more a campaign can absorb. */
export function planBudget(ads:AdsRow[],budget?:number):BudgetPlan {
 const limits=semAudit(ads).filter(row=>row.change>0).map(campaign=>({campaign,limit:campaign.spend*campaign.change/100})),total=limits.reduce((value,row)=>value+row.limit,0);
 const share=budget===undefined||!total?1:Math.min(1,budget*DEPLOYABLE_SHARE/total),scale=limits.map(({campaign,limit})=>({campaign,amount:Math.floor(limit*share)})),deployed=scale.reduce((value,row)=>value+row.amount,0);
 return {scale,deployed,reserve:budget===undefined?undefined:budget-deployed};
}

export function renderWeeklyDecision(plan:BudgetPlan,options:DecisionOptions={}):string {
 const {scale,deployed}=plan;
 if(!scale.length||deployed<=0)return "## This week's paid decision\n\n**Decision:** do not add paid budget. No campaign here meets the scale-test threshold (at least 3 SQLs, lead→SQL of 15% and 30x estimated pipeline/spend).  \n**Next:** fix qualification or tracking, then review again with new data.";
 const campaigns=scale.map(row=>row.campaign),spend=sum(campaigns,"spend"),sqls=sum(campaigns,"sqls"),baseline=spend/sqls,tranche=Math.floor(deployed/TRANCHES),{maxCostPerSql,maturityDays}=options;
 return `## This week's paid decision

**Decision:** run a controlled scale test on ${campaigns.map(row=>row.campaign).join(", ")}.  
**Baseline:** ${money(baseline)} per SQL (${sqls} SQLs from ${money(spend)} spend).  
**Cap:** ${money(deployed)} in total, at most ${Math.max(...campaigns.map(row=>row.change))}% above observed spend. This is a limit, not a forecast.  
**First tranche:** ${money(tranche)}, one of ${TRANCHES} equal releases. The data does not say what period the observed spend covers, so set the pace against your normal spend rate. At the baseline rate it would produce about ${(tranche/baseline).toFixed(1)} SQLs, and the full cap about ${(deployed/baseline).toFixed(1)}, so treat early results as directional.  
**Stop rule:** ${maxCostPerSql===undefined?"not set. Supply \`max_cost_per_sql\`, the most you can afford per SQL, before spending.":`stop releasing budget if matured cost per SQL is above ${money(maxCostPerSql)}.${baseline>maxCostPerSql?" **The baseline already breaches this, so do not release the first tranche.**":""}`}  
**Scale rule:** release the next tranche only after the previous one has matured and stayed within the stop rule.  
**Review date:** ${maturityDays===undefined?"not set. Supply \`maturity_days\`, the usual number of days from click to SQL.":`${maturityDays} days after the first tranche is fully spent, so its leads have time to mature.`}

Past pipeline/spend does not prove that extra spend will return the same. Human approval is required before any budget change.`;
}
