(function(root){
"use strict";
var KEY="fm_equipment_stock_v1",MOVES="fm_equipment_movements_v1";
function read(key,fallback){try{var v=JSON.parse(root.localStorage.getItem(key)||"null");return v==null?fallback:v;}catch(e){return fallback;}}
function qty(v){var n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0;}
function getReport(){
var items=read(KEY,[]),moves=read(MOVES,[]);
if(!Array.isArray(items))items=[];if(!Array.isArray(moves))moves=[];
var low=items.filter(function(x){return qty(x.minimum)>0&&qty(x.quantity)<=qty(x.minimum);});
var broken=items.filter(function(x){return x.condition==="À réparer"||x.condition==="Hors service";});
var assigned=items.filter(function(x){return !!x.assignedTo;});
var units=items.reduce(function(s,x){return s+qty(x.quantity);},0);
return {
generatedAt:new Date().toISOString(),source:"localStorage:"+KEY,
metrics:{references:items.length,totalUnits:units,belowMinimum:low.length,assignedReferences:assigned.length,damagedReferences:broken.length,movementsRecorded:moves.length},
alerts:low.map(function(x){return {type:"stock-low",itemId:x.id,itemName:x.name,quantity:qty(x.quantity),minimum:qty(x.minimum)};}).concat(broken.map(function(x){return {type:"condition",itemId:x.id,itemName:x.name,condition:x.condition};})),
conclusion:items.length?"Inventaire calculé à partir des références enregistrées localement. Les alertes listent les seuils atteints et les articles à réparer.":"Aucune référence enregistrée : les indicateurs d’inventaire ne sont pas encore disponibles.",
readOnly:true
};
}
root.FootManagerEquipment=Object.freeze({getReport:getReport,getStatus:function(){return {available:true,mode:"local-read-only",source:KEY};}});
})(typeof window!=="undefined"?window:globalThis);