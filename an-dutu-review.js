(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.SoninkeAnDutuReview=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const HISTORY_KEY="soninkegpt.anDutu.review.history.v1";
  const COMMENTS_KEY="soninkegpt.anDutu.review.comments.v1";
  const STATUS_KEY="soninkegpt.anDutu.review.status.v1";
  const STATUSES=["a-verifier","en-revue","revue-locale-declaree","validation-lexicale-declaree","validation-historique-declaree"];
  const LABELS={"a-verifier":"À vérifier","en-revue":"Revue en cours","revue-locale-declaree":"Revue locale déclarée","validation-lexicale-declaree":"Validation lexicale humaine déclarée","validation-historique-declaree":"Validation historique humaine déclarée"};
  const MAX_HISTORY=5000,MAX_COMMENTS=3000;
  function read(storage,key){try{const value=storage&&storage.getItem(key);const data=value?JSON.parse(value):[];return Array.isArray(data)?data:[];}catch{return [];}}
  function write(storage,key,value){try{if(!storage)return false;storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
  function cleanText(value,max){return String(value==null?"":value).trim().slice(0,max);}
  function snapshot(record){const fields=["category","title","story","place","period","ingredients","preparation","materials","technique","variants","context"];const out={};for(const key of fields)out[key]=cleanText(record&&record[key],key==="story"?5000:2500);return out;}
  function recordVersion(storage,id,record,actor){
    if(!/^[a-zA-Z0-9_-]{1,80}$/.test(String(id||""))||!record||typeof record!=="object")return {saved:false,error:"Fiche invalide."};
    const all=read(storage,HISTORY_KEY),versions=all.filter(v=>v.recordId===id),content=snapshot(record),last=versions[versions.length-1];
    if(last&&JSON.stringify(last.snapshot)===JSON.stringify(content))return {saved:true,unchanged:true,version:last.version};
    if(all.length>=MAX_HISTORY)return {saved:false,error:"Limite d’historique atteinte."};
    const item={recordId:id,version:versions.length+1,createdAt:new Date().toISOString(),actor:cleanText(actor,40)||"Contributeur local",snapshot:content};
    if(!write(storage,HISTORY_KEY,[...all,item]))return {saved:false,error:"Historique non enregistré : stockage indisponible."};
    return {saved:true,version:item.version};
  }
  function addComment(storage,id,input){
    const value=input&&typeof input==="object"?input:{},category=["correction","precision","question","signalement"].includes(value.category)?value.category:"";
    const text=cleanText(value.text,1200),author=cleanText(value.author,40);
    if(!/^[a-zA-Z0-9_-]{1,80}$/.test(String(id||"")))return {saved:false,error:"Fiche invalide."};
    if(!category)return {saved:false,error:"Choisissez un type de commentaire."};
    if(text.length<5)return {saved:false,error:"Le commentaire doit contenir au moins 5 caractères."};
    const contactText=author+" "+text;
    const hasEmail=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i.test(contactText);
    const hasUrl=/(?:https?:\\/\\/|www\\.)\\S+/i.test(contactText);
    const phones=contactText.match(/(?:\\+?\\d[\\d .()/-]{6,}\\d)/g)||[];
    if(hasEmail||hasUrl||phones.some(candidate=>{const digits=candidate.replace(/\\D/g,"");return digits.length>=8&&digits.length<=15;}))return {saved:false,error:"Évitez les coordonnées privées, numéros et liens dans les commentaires."};
    const all=read(storage,COMMENTS_KEY);if(all.length>=MAX_COMMENTS)return {saved:false,error:"Limite de commentaires atteinte."};
    const item={id:"revue-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),recordId:id,category,text,author,createdAt:new Date().toISOString()};
    if(!write(storage,COMMENTS_KEY,[...all,item]))return {saved:false,error:"Commentaire non enregistré : stockage indisponible."};
    return {saved:true,comment:item};
  }
  function setStatus(storage,id,status,actor,note){
    if(!/^[a-zA-Z0-9_-]{1,80}$/.test(String(id||""))||!STATUSES.includes(status))return {saved:false,error:"État de revue invalide."};
    const all=read(storage,STATUS_KEY),item={recordId:id,status,actor:cleanText(actor,40)||"Relecteur local",note:cleanText(note,500),createdAt:new Date().toISOString()};
    if(!write(storage,STATUS_KEY,[...all,item]))return {saved:false,error:"État non enregistré : stockage indisponible."};
    return {saved:true,status:item};
  }
  function getRecordData(storage,id){
    return {history:read(storage,HISTORY_KEY).filter(v=>v.recordId===id),comments:read(storage,COMMENTS_KEY).filter(v=>v.recordId===id),statuses:read(storage,STATUS_KEY).filter(v=>v.recordId===id)};
  }
  function escape(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function renderPanel(id,storage){
    const data=getRecordData(storage,id),latest=data.statuses[data.statuses.length-1],status=latest?latest.status:"a-verifier";
    const history=data.history.slice(-8).reverse().map(v=>"<li>Version "+v.version+" · "+escape(new Date(v.createdAt).toLocaleString("fr-FR"))+" · "+escape(v.actor)+"</li>").join("");
    const comments=data.comments.slice(-20).reverse().map(c=>"<li><strong>"+escape(c.category)+"</strong> · "+escape(c.author||"Anonyme")+" · "+escape(new Date(c.createdAt).toLocaleString("fr-FR"))+"<p>"+escape(c.text)+"</p></li>").join("");
    return '<section class="an-dutu-review-workspace" data-review-record="'+escape(id)+'"><h5>Revue communautaire locale</h5><p class="setting-info">Historique et commentaires conservés sur cet appareil. Les états sont déclaratifs et ne valent pas certification indépendante.</p><label>Étape de revue complémentaire<select data-review-status="'+escape(id)+'">'+STATUSES.map(s=>'<option value="'+s+'"'+(s===status?" selected":"")+'>'+LABELS[s]+"</option>").join("")+'</select></label><label>Note de revue (facultative)<input type="text" maxlength="500" data-review-note="'+escape(id)+'" placeholder="Précision sur la revue…"></label><button type="button" class="btn-secondary" data-review-status-save="'+escape(id)+'">Enregistrer l’état</button><h6>Historique des versions ('+data.history.length+')</h6><ol>'+ (history||"<li>Aucune version enregistrée.</li>")+'</ol><h6>Commentaires de revue ('+data.comments.length+')</h6><ul>'+ (comments||"<li>Aucun commentaire.</li>")+'</ul><form data-review-comment="'+escape(id)+'"><label>Type<select name="category"><option value="correction">Correction</option><option value="precision">Précision</option><option value="question">Question</option><option value="signalement">Signalement</option></select></label><label>Pseudonyme facultatif, sans coordonnées<input name="author" maxlength="40" autocomplete="off"></label><label>Commentaire<textarea name="text" maxlength="1200" required minlength="5"></textarea></label><button type="submit" class="btn-secondary">Ajouter un commentaire local</button><p role="status" aria-live="polite"></p></form></section>';
  }
  function mount(list,storage){
    if(!list)return;
    list.querySelectorAll("[data-an-dutu-item]").forEach(row=>{
      if(row.querySelector(".an-dutu-review-workspace"))return;
      const panel=list.ownerDocument.createElement("div");panel.innerHTML=renderPanel(row.dataset.anDutuItem,storage);
      row.appendChild(panel.firstElementChild);
    });
  }
  function exportWorkspace(storage){return {history:read(storage,HISTORY_KEY),comments:read(storage,COMMENTS_KEY),statuses:read(storage,STATUS_KEY)};}
  function restoreWorkspace(storage,data,allowedIds){
    if(!data||typeof data!=="object")return {restored:0,skipped:0};
    const allowed=new Set(allowedIds||[]);let skipped=0;
    const valid=(arr,key)=>Array.isArray(arr)?arr.filter(item=>item&&allowed.has(item.recordId)&&typeof item.createdAt==="string"&&Date.parse(item.createdAt)&& (key!=="history"||item.snapshot&&typeof item.snapshot==="object") && (key!=="comments"||["correction","precision","question","signalement"].includes(item.category)&&typeof item.text==="string"&&item.text.length<=1200) && (key!=="statuses"||STATUSES.includes(item.status))).slice(- (key==="history"?MAX_HISTORY:MAX_COMMENTS)):[];
    const h=valid(data.history,"history"),c=valid(data.comments,"comments"),s=valid(data.statuses,"statuses");
    skipped=(Array.isArray(data.history)?data.history.length:0)-h.length+(Array.isArray(data.comments)?data.comments.length:0)-c.length+(Array.isArray(data.statuses)?data.statuses.length:0)-s.length;
    const keys=[HISTORY_KEY,COMMENTS_KEY,STATUS_KEY],before=keys.map(key=>storage&&storage.getItem(key));
    const writes=[[...read(storage,HISTORY_KEY),...h],[...read(storage,COMMENTS_KEY),...c],[...read(storage,STATUS_KEY),...s]];
    for(let i=0;i<keys.length;i++) if(!write(storage,keys[i],writes[i])) {
      for(let j=0;j<keys.length;j++) { try { if(before[j]===null||before[j]===undefined) storage.removeItem(keys[j]); else storage.setItem(keys[j],before[j]); } catch {} }
      return {restored:0,skipped,error:"Restauration impossible ; vérifiez l’espace disponible."};
    }
    return {restored:h.length+c.length+s.length,skipped};
  }
  function deleteRecordData(storage,id){
    const keys=[HISTORY_KEY,COMMENTS_KEY,STATUS_KEY],before=keys.map(key=>storage&&storage.getItem(key));
    const counts=keys.map(key=>read(storage,key).filter(v=>v.recordId===id).length);
    for(let i=0;i<keys.length;i++) if(!write(storage,keys[i],read(storage,keys[i]).filter(v=>v.recordId!==id))) {
      for(let j=0;j<keys.length;j++) { try { if(before[j]===null||before[j]===undefined) storage.removeItem(keys[j]); else storage.setItem(keys[j],before[j]); } catch {} }
      return {deleted:false,counts};
    }
    return {deleted:true,counts};
  }
  return {HISTORY_KEY,COMMENTS_KEY,STATUS_KEY,STATUSES,LABELS,recordVersion,addComment,setStatus,getRecordData,renderPanel,mount,exportWorkspace,restoreWorkspace,deleteRecordData};
});