"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {projects,skills,presets}=require("./catalog");
const {requirementParser,coverage,recommend,resumeModel,matchReport}=require("./src/core");
const {write,crc32}=require("./src/docx");
const extract=requirementParser(skills);

test("learns term aliases without reading Java inside JavaScript",()=>{
  const rows=extract("会 JAVASCRIPT，熟悉 SpringBoot 和 SQL。\n加分项\n会 K8s");
  const result=new Map(rows.map(item=>[item.id,item.weight]));
  assert.equal(result.get("js"),3);
  assert(!result.has("java"));
  assert.equal(result.get("spring"),3);
  assert.equal(result.get("sql"),3);
  assert.equal(result.get("k8s"),1);
});

test("deduplicates and reports manual skills with no evidence",()=>{
  const requirements=extract("岗位要求\nJava，Redis\n加分项\nRedis，Kafka","PostgreSQL，Redis，必需：跨部门培训");
  const rows=coverage([projects.find(p=>p.id==="fleet")],requirements);
  assert.equal(rows.rows.filter(item=>item.id==="redis").length,1);
  assert.equal(rows.rows.find(item=>item.id==="redis").weight,3);
  assert.equal(rows.rows.find(item=>item.id==="pg").matched.length,0);
  assert.equal(rows.rows.find(item=>item.id==="manual:跨部门培训").matched.length,0);
});

test("recommends complementary pairs and covers required qualifications first",()=>{
  const java=recommend(projects,extract(presets.java.jd)).map(item=>item.id);
  assert.deepEqual(java,["fleet","stock"]);
  const ai=recommend(projects,extract(presets.ai.jd)).map(item=>item.id);
  assert.deepEqual(ai,["budget","policy"]);
  assert.deepEqual(recommend(projects,extract("","未知硬件")),[]);
  const optional=Array.from({length:6},(_,i)=>({id:"bonus"+i,weight:1}));
  const custom=[{id:"necessary",skills:["must"]},{id:"extras",skills:optional.map(row=>row.id)}];
  assert(recommend(custom,[{id:"must",weight:3},...optional]).some(p=>p.id==="necessary"));
});

test("creates an editable DOCX package without adding false profile details",()=>{
  const example=resumeModel({name:"示例 <甲>"},"Java 实习",[projects[0]],skills);
  assert.equal(example.contact,"[手机 / 邮箱]");
  const bytes=write(example);
  assert.deepEqual([...bytes.slice(0,4)],[80,75,3,4]);
  assert.equal(crc32(new TextEncoder().encode("123456789")),0xcbf43926);
  const plain=Buffer.from(bytes).toString("utf8");
  assert(plain.includes("示例 &lt;甲&gt;"));
  assert(plain.includes("word/document.xml"));
  assert(plain.includes("TargetMode=\"External\""));
  assert(!plain.includes("word/media/photo.jpg"));
});

test("exports unmatched evidence and links in the review note",()=>{
  const req=extract("Java & Redis; PostgreSQL");
  const picked=[projects[0]];
  const output=matchReport("后端实习",picked,coverage(picked,req));
  assert(output.includes("PostgreSQL · 缺少对应项目证据"));
  assert(output.includes(picked[0].repo));
});
