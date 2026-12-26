export type Money = { amount:number; currency:string }
export type CostRule = Money & ({kind:'monthly'|'yearly'; anchor:string}|{kind:'recharge';threshold:number})
export type CostEvent = Money & { id:string;date:string;dateBasis:'document'|'received';kind:'review'|'paid'|'invoice'|'refund'|'upcoming' }
export type Forecast = {
  today:string;detail:boolean;label:string;reason:string;balance?:Money|null;current?:Money|null;estimate?:Money|null
  events:CostEvent[];mailSync?:{at:string;ok:boolean}|null;settlement?:string|null;due?:string|null
  date?:string;amount?:number;currency?:string;days?:number|null
}
export type CostRow = {
  id:string;name:string;enabled:boolean;status:string;directImport?:boolean;mailConfigured?:boolean
  connection?:{state:string;label:string;detail:string};billing?:{connectable:boolean}
  forecast?:Forecast;costRule?:CostRule|null;lastFailureReason?:string|null
}
