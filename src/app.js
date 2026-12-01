(function(){
  "use strict";
  const {projects,skills,presets}=ResumeCatalog;
  const {requirementParser,coverage,recommend,resumeModel,matchReport}=ResumeCore;
  const extract=requirementParser(skills);
  const $=id=>document.getElementById(id);
  const byId=new Map(projects.map(project=>[project.id,project]));
  const key="resume-project-workbench/v1";
  const preset=presets.ai;
  const defaults={role:preset.title,jd:preset.jd,extra:"",name:"",contact:"",education:"",
    selected:recommend(projects,extract(preset.jd)).map(project=>project.id)};
  const limits={role:60,jd:8000,extra:300,name:35,contact:80,education:92};
  let state=load();
  let photo=null, revision=0, readingPhoto=false, hideTimer=0;
  const cards=new Map();

  function load(){
    const draft={...defaults};
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if (saved && typeof saved==="object"){
        for (const [field,max] of Object.entries(limits)){
          if (typeof saved[field]==="string") draft[field]=saved[field].slice(0,max);
        }
        if (Array.isArray(saved.selected)) draft.selected=[...new Set(saved.selected)].filter(id=>byId.has(id)).slice(0,2);
      }
    }catch{}
    return draft;
  }

  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
  }

  function say(message){
    clearTimeout(hideTimer);
    $("status").hidden=false;
    $("status").textContent=message;
    hideTimer=setTimeout(()=>$("status").hidden=true,3500);
  }

  function node(tag,text="",className=""){
    const el=document.createElement(tag);
    el.textContent=text;
    if (className) el.className=className;
    return el;
  }

  function repoLink(project){
    const link=node("a","项目源码与运行说明");
    link.href=project.repo;
    link.target="_blank";
    link.rel="noopener noreferrer";
    return link;
  }

  function requirements(){
    return extract(state.jd,state.extra);
  }

  function selection(){
    return state.selected.map(id=>byId.get(id));
  }

  function setFields(){
    for (const field of Object.keys(limits)) $(field).value=state[field];
  }

  function updateProjects(){
    for (const [id,{card,input}] of cards){
      input.checked=state.selected.includes(id);
      input.disabled=!input.checked && state.selected.length>=2;
      card.dataset.selected=String(input.checked);
    }
    $("selection-hint").textContent="已选 "+state.selected.length+" / 2";
  }

  function updateCoverage(result){
    $("required").textContent=result.requiredMatched+" / "+result.required;
    $("bonus").textContent=result.bonusMatched+" / "+result.bonus;
    const entries=result.rows.map(row=>{
      const entry=node("li");
      const title=node("div");
      title.append(node("strong",row.label),node("small"," · "+(row.weight===3 ? "必需":"加分")));
      entry.append(title,node("p",row.matched.length ? row.matched.join("、") : "缺少项目证据",row.matched.length ? "" : "missing"));
      return entry;
    });
    $("coverage").replaceChildren(...entries);
    if (!entries.length) $("coverage").append(node("li","在招聘描述或手动补充中加入具体技能。"));
  }

  function model(){
    return resumeModel(state,state.role,selection(),skills);
  }

  function updatePreview(){
    const record=model();
    const head=node("div","","person");
    const lead=node("div");
    lead.append(node("strong",record.name),node("p",record.position),node("p",record.contact));
    head.append(lead);
    if (photo){
      const img=document.createElement("img");
      img.src=photo.url;
      img.alt="所选简历照片";
      head.append(img);
    }
    const sections=[head,node("h3","教育背景"),node("p",record.education),
      node("h3","项目涉及技能"),node("p",record.skills.join("、") || "先选择可用于简历的项目。"),
      node("h3","项目经历")];
    for (const item of record.projects){
      const work=node("article","","work");
      work.append(node("h4",item.title),node("p",item.action),node("p",item.evidence),repoLink(item));
      sections.push(work);
    }
    $("preview").replaceChildren(...sections);
    $("remove-photo").hidden=!photo;
    $("download-word").disabled=readingPhoto;
  }

  function update(){
    save();
    updateProjects();
    updateCoverage(coverage(selection(),requirements()));
    updatePreview();
  }

  function selectRecommended(){
    state.selected=recommend(projects,requirements()).map(project=>project.id);
    update();
    say(state.selected.length ? "已选出 "+state.selected.length+" 个有对应证据的项目。" : "目前没有匹配的项目。");
  }

  for (const project of projects){
    const card=node("article","","project");
    const label=node("label");
    const input=document.createElement("input");
    input.type="checkbox";
    input.value=project.id;
    label.append(input,node("strong",project.title));
    card.append(label,node("p",project.group),node("p",project.evidence),repoLink(project));
    $("project-list").append(card);
    cards.set(project.id,{card,input});
    input.addEventListener("change",()=>{
      if (input.checked && state.selected.length<2) state.selected.push(project.id);
      if (!input.checked) state.selected=state.selected.filter(id=>id!==project.id);
      update();
    });
  }

  for (const field of Object.keys(limits)) {
    $(field).addEventListener("input",()=>{state[field]=$(field).value;update();});
  }
  for (const button of document.querySelectorAll("[data-preset]")) button.addEventListener("click",()=>{
    const choice=presets[button.dataset.preset];
    state.role=choice.title; state.jd=choice.jd; state.extra="";
    setFields();
    selectRecommended();
  });
  $("recommend").addEventListener("click",selectRecommended);

  async function crop(file){
    if (!["image/jpeg","image/png"].includes(file.type) || file.size>8*1024*1024) {
      throw new Error("请选择 8 MB 以内的 JPG 或 PNG 图片。");
    }
    const source=URL.createObjectURL(file);
    try{
      const img=new Image();
      img.src=source;
      await img.decode();
      if (!img.naturalHeight || img.naturalHeight*img.naturalWidth>32000000) {
        throw new Error("图片像素过大，请缩小后重试。");
      }
      const page=document.createElement("canvas");
      page.width=300; page.height=400;
      const ctx=page.getContext("2d",{alpha:false});
      const factor=Math.max(page.width/img.naturalWidth,page.height/img.naturalHeight);
      const w=img.naturalWidth*factor, h=img.naturalHeight*factor;
      ctx.fillStyle="#fff"; ctx.fillRect(0,0,page.width,page.height);
      ctx.drawImage(img,(page.width-w)/2,(page.height-h)/2,w,h);
      const blob=await new Promise(resolve=>page.toBlob(resolve,"image/jpeg",.88));
      if (!blob) throw new Error("无法读取这张图片。");
      return blob;
    }finally{URL.revokeObjectURL(source);}
  }

  function clearPhoto(){
    if (photo) URL.revokeObjectURL(photo.url);
    photo=null;
  }

  $("photo").addEventListener("change",async()=>{
    const file=$("photo").files[0];
    if (!file) return;
    const current=++revision;
    readingPhoto=true;
    updatePreview();
    try{
      const blob=await crop(file);
      const bytes=new Uint8Array(await blob.arrayBuffer());
      if (current!==revision) return;
      clearPhoto();
      photo={bytes,url:URL.createObjectURL(blob)};
      say("照片已加入当前预览。");
    }catch(error){
      if (current===revision) say(error.message || "无法读取这张照片。");
    }finally{
      if (current===revision){
        readingPhoto=false;
        updatePreview();
      }
    }
  });
  $("remove-photo").addEventListener("click",()=>{
    ++revision;
    readingPhoto=false;
    $("photo").value="";
    clearPhoto();updatePreview();say("照片已移除。");
  });

  function download(data,mime,name){
    const url=URL.createObjectURL(new Blob([data],{type:mime}));
    const link=document.createElement("a");
    link.href=url; link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function documentName(position,extension){
    const stem=position.replace(/[<>:"/\\|?*\x00-\x1f]/g,"-").replace(/[. ]+$/,"").slice(0,55);
    return (stem || "岗位") + extension;
  }

  $("download-word").addEventListener("click",()=>{
    const record=model();
    download(ResumeWord.write(record,photo?.bytes),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      documentName(record.position,"-简历.docx"));
    say("已生成 Word。");
  });
  $("download-match").addEventListener("click",()=>{
    const result=coverage(selection(),requirements());
    download(matchReport(state.role,selection(),result),"text/markdown;charset=utf-8",
      documentName(state.role,"-匹配记录.md"));
    say("已生成匹配记录。");
  });
  setFields();
  update();
})();
