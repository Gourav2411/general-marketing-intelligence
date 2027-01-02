import type {CommercialBundle} from "../evidence/commercial.js";
import type {CandidateStrategy} from "../decisions/types.js";
import {INSUFFICIENT_EVIDENCE} from "./deterministic.js";
import type {EvaluationSynthesis} from "./types.js";
const sum=(bundle:CommercialBundle,key:"spend"|"pipeline"|"revenue"|"keyEvents")=>bundle.evidence.reduce((total,row)=>total+Number(row.metrics[key]??0),0);
/** Options carry no scores: connected totals cannot measure brand, customer or finance fit. */
export const executiveCandidates=():CandidateStrategy[]=>[
 {id:"scale_controlled",name:"Controlled scale",summary:"Increase investment only in commercially evidenced segments.",expectedUpside:"More qualified pipeline without an unbounded commitment",downside:"Higher spend and saturation risk",assumptions:["Observed demand is incremental","CRM attribution is materially correct"],riskLevel:"medium",reversibility:"medium"},
 {id:"validate_first",name:"Validate before scaling",summary:"Run a bounded holdout or funnel-quality experiment.",expectedUpside:"Causal and downstream-quality clarity",downside:"Slower near-term volume",assumptions:["A valid comparison can be constructed","The review window covers conversion lag"],riskLevel:"low",reversibility:"high"},
 {id:"hold",name:"Hold current allocation",summary:"Make no material allocation change while repairing evidence gaps.",expectedUpside:"Avoids scaling noise or broken measurement",downside:"May delay a real opportunity",assumptions:["Evidence gaps are decision material"],riskLevel:"low",reversibility:"high"}
];
export function evaluateExecutiveBundle(bundle:CommercialBundle){
 const spend=sum(bundle,"spend"),commercial=sum(bundle,"pipeline")+sum(bundle,"revenue"),events=sum(bundle,"keyEvents");
 const [recommendation,reason,nextEvidence]=commercial>0?["validate_first",`CRM pipeline or revenue is present${spend>0?" alongside paid spend":", but no paid spend is connected"}. Totals alone do not show that more spend would cause more pipeline.`,"A matured scale test or holdout with CRM outcomes"]:events>0?["validate_first","Key events are present without CRM pipeline or revenue, so commercial quality is unknown.","CRM opportunities and revenue"]:["hold","No commercial outcome evidence is connected.","CRM opportunities, revenue or verified key events"];
 return {options:executiveCandidates(),recommendation,reason,nextEvidence};
}
export const renderExecutiveCheck=(result:ReturnType<typeof evaluateExecutiveBundle>)=>`## Decision check\n\n**Recommendation:** ${result.recommendation}  \n**Why:** ${result.reason}  \n**What would change it:** ${result.nextEvidence}\n\nThis is a fixed rule applied to the connected totals, not an independent review. Use \`create_marketing_decision\` to compare options with your own scores.`;
export function renderEvaluationSynthesis(synthesis:EvaluationSynthesis){
 const scored=synthesis.evaluations.filter(row=>row.preferredOption!==INSUFFICIENT_EVIDENCE),bases=new Set(scored.map(row=>row.scoreBasis));
 return `## Rule-based score comparison\n\n**Recommendation:** ${synthesis.finalRecommendation}  \n**Basis:** ${bases.size} supplied score(s) read by ${scored.length} of ${synthesis.evaluations.length} lenses. The lenses are formulas, not independent reviewers.  \n**Disagreement:** ${synthesis.disagreements.join("; ")||"None between supplied scores"}  \n**Unresolved tensions:** ${synthesis.unresolvedTensions.join("; ")||"None recorded"}  \n**What would change it:** ${synthesis.whatWouldChangeRecommendation.join("; ")}\n\n${synthesis.evaluations.map(row=>`- **${row.evaluator}:** ${row.preferredOption} (${row.confidence}); ${row.reasoning}`).join("\n")}`;
}
