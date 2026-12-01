(function (root) {
  "use strict";
  const repository = "https://github.com/xingxinglawo/";
  const projects = [
    {id:"fleet",title:"设备灰度发布门禁",group:"Java 后端",repo:repository+"fleet-rollout-gate",
     skills:["java","spring","kafka","redis","sql","http","test"],
     action:"用 SQL 事务记录待投递事件，Kafka 确认消息，Redis 去重。全量发布前检查采样规模和错误率。",
     evidence:"本地样例实测错误率 3% 时拦截，补样本到 2% 后发布并撤销。联调验证重复消息只记录首次消费。"},
    {id:"stock",title:"多仓库存预占服务",group:"Java 后端",repo:repository+"stock-hold-service",
     skills:["java","spring","sql","http","concurrency","test"],
     action:"实现单仓优先、跨仓拆分、预约到期释放和订单重复提交的幂等处理。",
     evidence:"12 件库存下两个订单各抢 8 件，测试得到一个成功、一个冲突。样例还验证了取消和超时回收。"},
    {id:"policy",title:"制度变更影响工作台",group:"AI 应用全栈",repo:repository+"policy-impact-workbench",
     skills:["python","fastapi","js","mcp","rag","http","test"],
     action:"按日期检索原文，比对制度版本和责任团队。MCP 不可用时整批改用本地证据。",
     evidence:"浏览器实测变更、新增、失效和无证据四种场景，并验证 Markdown 下载。"},
    {id:"budget",title:"AI 调用预算与模型切换",group:"AI 应用后端",repo:repository+"ai-budget-router",
     skills:["python","fastapi","sql","http","concurrency","test"],
     action:"通过 SQLite 事务预留额度，按模拟用量结算。主模型不符合预算或不可用时切换候选。",
     evidence:"本地 HTTP 测试涵盖预算不足、故障切换和拒绝。重放第一笔调用前后累计扣费均为 128 个模拟单位。"},
    {id:"labels",title:"标注质量交付台",group:"Python 后端",repo:repository+"annotation-release-studio",
     skills:["python","fastapi","sql","http","test"],
     action:"冻结已通过审核的标注任务，按标注人抽检，比较两版快照，并生成完整性摘要。",
     evidence:"实测未审核任务无法交付，同名同请求可重试，离线核验能发现快照内容改动。"},
    {id:"web",title:"Web 整改复验",group:"安全运营",repo:repository+"web-remediation-evidence",
     skills:["python","websec","http","test"],
     action:"在离线证据中核对授权资产及时间，找出修复和回退，留存报告及摘要。",
     evidence:"本地样例的关键保护回退会阻断，补回保护后复验通过。"},
    {id:"sbom",title:"软件依赖发布审查",group:"供应链安全",repo:repository+"sbom-release-review",
     skills:["python","sbom","test"],
     action:"在依赖清单中区分直接依赖和间接依赖，复核许可、版本和批准到期日。",
     evidence:"样例批准过期会阻断，替换依赖后通过。测试也覆盖依赖环和未知引用。"},
    {id:"patrol",title:"安全设备巡检与 Linux 抓包",group:"网络安全运维",
     repo:repository+"resume-projects-01-40/tree/main/"+encodeURIComponent("简历35"),
     skills:["python","linux","tcp","k8s","prom","http","test"],
     action:"使用 ss、tcpdump 和 curl 验证本地服务恢复。提供 K3s 部署清单，将巡检样例转换为监控指标。",
     evidence:"Linux 本地实抓了恢复前后流量。Prometheus 在本机验证覆盖率告警与恢复采集。"}
  ];
  const skills = [
    ["java","Java",["java"]],["spring","Spring Boot",["spring boot","springboot","spring-boot"]],
    ["kafka","Kafka",["kafka"]],["redis","Redis",["redis"]],
    ["sql","SQL",["sql","mysql","sqlite","h2","数据库"]],["pg","PostgreSQL",["postgresql","postgres"]],
    ["http","HTTP / API",["http","api","restful","rest api","接口开发"]],
    ["concurrency","并发",["并发","多线程","concurrency"]],["python","Python",["python"]],
    ["fastapi","FastAPI",["fastapi","fast api"]],["js","JavaScript",["javascript","js","es6"]],
    ["react","React",["react","react.js"]],["mcp","MCP",["mcp","model context protocol"]],
    ["rag","检索增强（RAG）",["rag","检索增强","知识库检索"]],
    ["websec","Web 安全",["web 安全","web安全","响应头","安全复验"]],
    ["linux","Linux",["linux","ubuntu","centos"]],["tcp","TCP/IP 与抓包",["tcp/ip","tcpdump","wireshark","抓包"]],
    ["k8s","Kubernetes",["kubernetes","k8s","k3s"]],["prom","Prometheus",["prometheus"]],
    ["sbom","SBOM / 软件供应链",["sbom","软件供应链","cyclonedx"]],
    ["test","自动化测试",["自动化测试","回归测试","单元测试","接口测试","mockmvc","pytest"]]
  ];
  const presets = {
    java: {title:"Java 后端实习生",
      jd:"岗位要求\n具备 Java 和 Spring Boot 接口开发基础，会用 SQL、Redis，能处理并发。\n加分项\n了解 Kafka，有自动化测试习惯。"},
    ai: {title:"AI 应用开发实习生",
      jd:"岗位要求\n使用 Python、FastAPI 开发接口，理解 MCP 和 RAG，有 JavaScript 页面联调经验。\n加分项\n掌握 SQL 和自动化测试，有 React 使用经验。"},
    ops: {title:"网络安全运维实习生",
      jd:"岗位要求\n使用 Linux 排障，理解 TCP/IP，能用 tcpdump 抓包并完成 Web 安全复验。\n加分项\n接触过 Kubernetes、Prometheus，了解 SBOM。"}
  };
  const result = {projects,skills,presets};
  if (typeof module === "object" && module.exports) module.exports = result;
  else root.ResumeCatalog = result;
})(globalThis);
