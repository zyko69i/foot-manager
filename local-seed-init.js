(function(){
  try {
    var seed=window.FM_LOCAL_SEED;
    if(!seed) return;
    var marker=localStorage.getItem("fm-local-seed-version");
    var progress=localStorage.getItem("fm-local-seed-in-progress")==="1";
    if(marker!=="2"||progress){
      localStorage.setItem("fm-local-seed-in-progress","1");
      var merged={};
      Object.keys(seed.categories||{}).forEach(function(cat){
        Object.entries(seed.categories[cat]||{}).forEach(function(pair){
          var k=pair[0],v=pair[1];
          if(Array.isArray(v)) merged[k]=(merged[k]||[]).concat(v);
          else if(v&&typeof v==="object") merged[k]=Object.assign(merged[k]||{},v);
        });
      });
      Object.assign(merged,seed.global||{},window.FM_LOCAL_EXTRAS||{});
      merged.club=merged.club||"MIMOUNI Soccer Stats";
      function identity(v){
        if(!v||typeof v!=="object") return String(v);
        if(v.id!==undefined&&v.id!==null) return "id:"+v.id;
        if(v.season) return "season:"+v.season;
        if(v.date&&v.cat&&v.team) return "date:"+v.date+"|"+v.cat+"|"+v.team+"|"+(v.time||"");
        return "json:"+JSON.stringify(v);
      }
      function mergeValue(current,incoming){
        if(Array.isArray(incoming)){
          var out=Array.isArray(current)?current.slice():[];
          var seen=new Set(out.map(identity));
          incoming.forEach(function(item){var key=identity(item);if(!seen.has(key)){seen.add(key);out.push(item);}});
          return out;
        }
        if(incoming&&typeof incoming==="object"){
          var out=current&&typeof current==="object"&&!Array.isArray(current)?Object.assign({},current):{};
          Object.keys(incoming).forEach(function(k){
            out[k]=Object.prototype.hasOwnProperty.call(out,k)?mergeValue(out[k],incoming[k]):incoming[k];
          });
          return out;
        }
        return current===undefined||current===null?incoming:current;
      }
      var protectedKeys=["contacts","club","presCat","presTeam"];
      var failed=[];
      Object.entries(merged).forEach(function(pair){
        var key=pair[0],incoming=pair[1];
        try{
          var raw=localStorage.getItem(key);
          if(protectedKeys.indexOf(key)>=0&&raw!==null) return;
          var current=raw===null?undefined:JSON.parse(raw);
          var value=mergeValue(current,incoming);
          var encoded=JSON.stringify(value);
          if(raw!==encoded) localStorage.setItem(key,encoded);
        }catch(e){failed.push(key);}
      });
      if(failed.length===0){
        localStorage.setItem("fm-local-seed-version","2");
        localStorage.removeItem("fm-local-seed-in-progress");
      }else{
        window.FM_LOCAL_SEED_STATUS={complete:false,failedKeys:failed};
      }
    }
    if(seed.global&&Array.isArray(seed.global.seasonHistory)&&localStorage.getItem("seasonHistory")===null){
      localStorage.setItem("seasonHistory",JSON.stringify(seed.global.seasonHistory));
    }
    var remove=[];
    for(var i=0;i<localStorage.length;i++){
      var key=localStorage.key(i);
      if(key&&key.indexOf("sb-")===0) remove.push(key);
    }
    ["fm-cloud-role","fm-cloud-categories","fm-cloud-club","fm-cloud-rendered-role","fm-pending-club-setup"].forEach(function(k){
      if(localStorage.getItem(k)!==null) remove.push(k);
    });
    remove.forEach(function(k){localStorage.removeItem(k);});
    if(!window.FM_LOCAL_SEED_STATUS) window.FM_LOCAL_SEED_STATUS={complete:true,version:localStorage.getItem("fm-local-seed-version")};
  }catch(e){window.FM_LOCAL_SEED_ERROR=String(e&&e.name||"storage");}
})();