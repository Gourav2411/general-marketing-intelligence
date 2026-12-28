import type {CandidateStrategy} from "../decisions/types.js";
import {deterministicEvaluators,INSUFFICIENT_EVIDENCE} from "./deterministic.js";
import type {EvaluationContext,EvaluationSynthesis,StrategyEvaluation} from "./types.js";
/** Lenses that rank on the same supplied score are not separate opinions, so each score and option pair counts once. */
export function synthesizeEvaluations(options:CandidateStrategy[],context:EvaluationContext,evaluations:StrategyEvaluation[]=deterministicEvaluators().map(x=>x.evaluate(options,context))):EvaluationSynthesis{
 const counted=new Map(evaluations.filter(row=>row.preferredOption!==INSUFFICIENT_EVIDENCE).map(row=>[`${row.scoreBasis??row.evaluator}\u0000${row.preferredOption}`,row])),votes=new Map<string,number>();
 for(const row of counted.values())votes.set(row.preferredOption,(votes.get(row.preferredOption)??0)+1);
 const ordered=[...votes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 if(!ordered.length)return {evaluations,agreements:[],disagreements:[],unresolvedTensions:["No option scores were supplied, so the options cannot be ranked"],dominantConstraints:context.constraints,finalRecommendation:INSUFFICIENT_EVIDENCE,whatWouldChangeRecommendation:["Evidence-based scores for every option"]};
 const winner=ordered[0][0],unanimous=ordered.length===1,tied=!unanimous&&ordered[0][1]===ordered[1][1];
 return {evaluations,agreements:unanimous?[`Every supplied score favors ${winner}`]:[],disagreements:unanimous?[]:ordered.map(([id,count])=>`${count} supplied score(s) favor ${id}`),unresolvedTensions:[...(unanimous?[]:["Growth upside versus financial, causal or reputation risk remains unresolved"]),...(tied?["The leading options are tied; the recommendation is only an alphabetical tie-break"]:[])],dominantConstraints:context.constraints,finalRecommendation:winner,whatWouldChangeRecommendation:evaluations.filter(x=>x.preferredOption===winner).flatMap(x=>x.invalidatingEvidence).filter((x,i,a)=>a.indexOf(x)===i)};
}
