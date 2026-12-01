(function (root) {
  "use strict";
  function normalize(input) {
    return String(input ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
  }

  function aliasPattern(alias) {
    const value=normalize(alias);
    const term=value.replace(/[|\\{}()[\]^$+*?.]/g,"\\$&");
    return new RegExp((/^[a-z0-9]/.test(value) ? "(?:^|[^a-z0-9])" : "") + term +
                      (/[a-z0-9]$/.test(value) ? "(?:$|[^a-z0-9])" : ""));
  }

  function requirementParser(dictionary) {
    const entries=dictionary.map(([id,label,aliases])=>({id,label,terms:aliases.map(aliasPattern)}));
    return function extract(text, manual="") {
      const seen=new Map();
      function record(entry, weight) {
        const previous=seen.get(entry.id);
        if (!previous || weight>previous.weight) seen.set(entry.id,{id:entry.id,label:entry.label,weight});
      }
      let section=3;
      for (const raw of String(text).split(/\r?\n/)) {
        const line=normalize(raw);
        if (!line) continue;
        const bonusHeading=/^(?:加分项|优先项|nice to have|bonus)(?:\s*[:：]|$)/i.test(line);
        const mustHeading=/^(?:岗位要求|职位要求|任职要求|岗位职责|必需|required)(?:\s*[:：]|$)/i.test(line);
        if (bonusHeading) section=1;
        if (mustHeading) section=3;
        const weight=/优先|加分|nice to have/i.test(line) && !mustHeading ? 1 : section;
        for (const entry of entries) {
          if (entry.terms.some(pattern=>pattern.test(line))) record(entry,weight);
        }
      }
      for (const row of String(manual).split(/[\r\n,，;；]+/)) {
        const value=row.trim();
        const bonus=/^(?:加分|选填)\s*[:：]\s*/.test(value);
        const raw=value.replace(/^(?:加分|选填|必需)\s*[:：]\s*/,"").trim();
        const term=normalize(raw);
        if (!term) continue;
        const entry=entries.find(item=>normalize(item.label)===term || item.terms.some(pattern=>pattern.test(term)));
        record(entry ?? {id:"manual:"+term,label:raw.slice(0,56)},bonus ? 1 : 3);
      }
      return [...seen.values()].sort((a,b)=>b.weight-a.weight);
    };
  }

  function coverage(projects, requirements) {
    const rows=requirements.map(item=>({
      ...item, matched:projects.filter(project=>project.skills.includes(item.id)).map(project=>project.title)
    }));
    const covered=rows.filter(row=>row.matched.length);
    return {
      rows, required:rows.filter(row=>row.weight===3).length,
      requiredMatched:covered.filter(row=>row.weight===3).length,
      bonus:rows.filter(row=>row.weight===1).length,
      bonusMatched:covered.filter(row=>row.weight===1).length
    };
  }

  function recommend(projects, requirements) {
    // At most two projects. Required coverage wins before bonus coverage.
    const pool=projects.slice().sort((a,b)=>a.id.localeCompare(b.id));
    let best={projects:[],score:[0,0,0,0]};
    function consider(items) {
      const result=coverage(items,requirements);
      const fit=result.rows.filter(row=>row.weight===3).reduce((sum,row)=>sum+row.matched.length,0);
      const score=[result.requiredMatched,result.bonusMatched,-items.length,fit];
      const differing=score.findIndex((value,index)=>value!==best.score[index]);
      if (differing>=0 && score[differing]>best.score[differing]) best={projects:items,score};
    }
    for (let i=0;i<pool.length;i++) {
      consider([pool[i]]);
      for (let j=i+1;j<pool.length;j++) consider([pool[i],pool[j]]);
    }
    return best.projects;
  }

  function profileText(input, fallback) {
    return String(input ?? "").trim().replace(/\s+/g," ") || fallback;
  }

  function resumeModel(profile, position, projects, skills) {
    const labels=new Map(skills.map(([id,label])=>[id,label]));
    const selected=[...new Set(projects.flatMap(project=>project.skills))].map(id=>labels.get(id)).filter(Boolean);
    return {
      name:profileText(profile.name,"[姓名]"),
      education:profileText(profile.education,"[学校 / 专业 / 毕业时间]"),
      contact:profileText(profile.contact,"[手机 / 邮箱]"),
      position:profileText(position,"[目标岗位]"),
      skills:selected,projects
    };
  }

  function matchReport(position, projects, result) {
    const lines=["# 岗位匹配记录","",profileText(position,"[目标岗位]"),"","## 选中的项目",""];
    for (const project of projects) lines.push("- ["+project.title+"]("+project.repo+") · "+project.evidence);
    lines.push("","## 需求与证据","");
    for (const row of result.rows) {
      lines.push("- "+(row.weight===3 ? "必需" : "加分")+" · "+row.label+" · "+
                 (row.matched.length ? row.matched.join("、") : "缺少对应项目证据"));
    }
    lines.push("","项目内容来自本地样例与仓库测试。依据实际贡献修改后再用于投递。","");
    return lines.join("\n");
  }
  const methods={requirementParser,coverage,recommend,resumeModel,matchReport,normalize};
  if (typeof module === "object" && module.exports) module.exports=methods;
  else root.ResumeCore=methods;
})(globalThis);
