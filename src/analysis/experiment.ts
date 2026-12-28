export interface ExperimentInput {name:string;baselineSpend?:number;currentSpend?:number;baselineConversions?:number;currentConversions?:number;baselinePipeline?:number;currentPipeline?:number;successThreshold?:number}
const pct=(value:number)=>`${(value*100).toFixed(1)}%`,known=(value:number|undefined)=>value===undefined?"N/A":value.toFixed(2);
const lift=(baseline:number|undefined,current:number|undefined)=>baseline!==undefined&&baseline>0&&current!==undefined?current/baseline-1:null;
const per=(value:number|undefined,spend:number|undefined)=>value!==undefined&&spend!==undefined&&spend>0?value/spend:undefined;
const MINIMUM_CONVERSIONS=10;
/** Compares conversions per unit of spend with a 95% interval on the ratio of two counts. Below ten conversions in either period that approximation is unreliable, so no verdict is given. */
export function experimentReview(input:ExperimentInput):string {
 const {baselineSpend,currentSpend,baselineConversions,currentConversions,baselinePipeline,currentPipeline}=input,threshold=input.successThreshold??.1;
 const baseRate=per(baselineConversions,baselineSpend),currentRate=per(currentConversions,currentSpend),conversionLift=lift(baseRate,currentRate),pipelineLift=lift(per(baselinePipeline,baselineSpend),per(currentPipeline,currentSpend));
 const enough=conversionLift!==null&&Math.min(baselineConversions!,currentConversions!)>=MINIMUM_CONVERSIONS,margin=enough?1.96*Math.sqrt(1/baselineConversions!+1/currentConversions!):0;
 const interval=enough?[(1+conversionLift)*Math.exp(-margin)-1,(1+conversionLift)*Math.exp(margin)-1]:undefined;
 let decision="INSUFFICIENT EVIDENCE",why:string;
 if(!interval)why=conversionLift===null?"Spend and conversions are needed for both periods, with at least one baseline conversion.":`At least ${MINIMUM_CONVERSIONS} conversions are needed in each period; this has ${baselineConversions} and ${currentConversions}.`;
 else if(interval[1]<threshold){decision="ITERATE OR STOP";why=`Even the top of the plausible range is below the ${pct(threshold)} threshold.`}
 else if(interval[0]<=0||conversionLift!<threshold)why="The plausible range is too wide to separate a real improvement from noise.";
 else if(pipelineLift!==null&&pipelineLift<threshold)why="Conversion efficiency improved, but pipeline per unit of spend did not reach the threshold. Check lead quality and whether pipeline has matured.";
 else {decision="SCALE CONTROLLED";why=`Conversion efficiency improved beyond noise and met the threshold${pipelineLift===null?". Pipeline was not supplied, so confirm lead quality first":", and pipeline per unit of spend agrees"}.`}
 const change=(value:number|null)=>value===null?"N/A":pct(value),rate=(value:number|undefined)=>value===undefined?"N/A":value.toFixed(4);
 return `# Experiment Review — ${input.name}\n\n| Metric | Baseline | Current | Change |\n|---|---:|---:|---:|\n| Spend | ${known(baselineSpend)} | ${known(currentSpend)} | ${change(lift(baselineSpend,currentSpend))} |\n| Conversions | ${baselineConversions??"N/A"} | ${currentConversions??"N/A"} | ${change(lift(baselineConversions,currentConversions))} |\n| Conversions / spend | ${rate(baseRate)} | ${rate(currentRate)} | ${change(conversionLift)} |\n| Pipeline | ${known(baselinePipeline)} | ${known(currentPipeline)} | ${change(lift(baselinePipeline,currentPipeline))} |\n| Pipeline / spend | ${rate(per(baselinePipeline,baselineSpend))} | ${rate(per(currentPipeline,currentSpend))} | ${change(pipelineLift)} |\n\n**Decision:** ${decision}  \n**Why:** ${why}  \n**Threshold:** ${pct(threshold)}  \n**95% range for conversion efficiency change:** ${interval?`${pct(interval[0])} to ${pct(interval[1])}`:"Not calculated"}\n\nA before/after comparison cannot rule out seasonality or other changes. Only a randomized or holdout test supports a causal claim.`;
}
