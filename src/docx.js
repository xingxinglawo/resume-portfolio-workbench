(function (root) {
  "use strict";
  const utf8=new TextEncoder();
  const word="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const relations="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const packageRels="http://schemas.openxmlformats.org/package/2006/relationships";
  const docType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
  const namespaceDrawing="http://schemas.openxmlformats.org/drawingml/2006/";

  function xml(value) {
    return String(value ?? "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,"")
      .replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));
  }

  function paragraph(text, style="Normal") {
    return "<w:p><w:pPr><w:pStyle w:val=\""+style+"\"/></w:pPr><w:r><w:t xml:space=\"preserve\">"+
      xml(text)+"</w:t></w:r></w:p>";
  }

  function linkParagraph(label, id) {
    return '<w:p><w:pPr><w:pStyle w:val="Link"/></w:pPr><w:hyperlink r:id="'+id+
      '"><w:r><w:t>'+xml(label)+'</w:t></w:r></w:hyperlink></w:p>';
  }

  function imageParagraph() {
    return '<w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'+
      '<wp:extent cx="840000" cy="1120000"/><wp:docPr id="1" name="证件照片"/>'+
      '<a:graphic><a:graphicData uri="'+namespaceDrawing+'picture"><pic:pic>'+
      '<pic:nvPicPr><pic:cNvPr id="0" name="photo.jpg"/><pic:cNvPicPr/></pic:nvPicPr>'+
      '<pic:blipFill><a:blip r:embed="rIdPhoto"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="840000" cy="1120000"/></a:xfrm>'+
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'+
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }

  function top(model, photo) {
    const name=paragraph(model.name,"Title")+paragraph(model.position,"Subtitle")+paragraph(model.contact,"Meta");
    if (!photo) return name;
    return '<w:tbl><w:tblPr><w:tblW w:w="9720" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr>'+
      '<w:tblGrid><w:gridCol w:w="7780"/><w:gridCol w:w="1940"/></w:tblGrid><w:tr>'+
      '<w:tc><w:tcPr><w:tcW w:w="7780" w:type="dxa"/></w:tcPr>'+name+'</w:tc>'+
      '<w:tc><w:tcPr><w:tcW w:w="1940" w:type="dxa"/></w:tcPr>'+imageParagraph()+'</w:tc></w:tr></w:tbl>';
  }

  function style(name, id, size, color, bold=false, space=80) {
    return '<w:style w:type="paragraph" w:styleId="'+id+'"><w:name w:val="'+name+'"/>'+
      (id==="Normal" ? '<w:qFormat/>' : '<w:basedOn w:val="Normal"/><w:qFormat/>')+
      '<w:pPr><w:spacing w:after="'+space+'"/></w:pPr><w:rPr>'+
      '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="等线"/>'+
      (bold ? '<w:b/><w:bCs/>' : '')+'<w:color w:val="'+color+'"/>'+
      '<w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/></w:rPr></w:style>';
  }

  const styles='<w:styles xmlns:w="'+word+'">'+
    style("Normal","Normal",21,"263743")+style("Name","Title",49,"143E38",true,40)+
    style("Position","Subtitle",25,"174B45",true,65)+style("Metadata","Meta",19,"3C5957",false,145)+
    style("Section","Heading1",26,"16594D",true,120)+style("Project","Heading2",22,"233C46",true,85)+
    style("Work link","Link",18,"146753",false,135)+'</w:styles>';

  function packageFiles(model, photo) {
    const image=photo instanceof Uint8Array && photo.length>2;
    const projects=model.projects.map((project,index)=>
      paragraph(project.title,"Heading2")+paragraph(project.action)+paragraph(project.evidence)+
      linkParagraph("项目与运行说明","rIdWork"+(index+1))).join("");
    const content=top(model,image)+paragraph("教育背景","Heading1")+paragraph(model.education)+
      paragraph("项目涉及技能","Heading1")+paragraph(model.skills.join("、") || "[请按实际项目补充]")+
      paragraph("项目经历","Heading1")+(projects || paragraph("[项目名称及本人贡献]"))+
      paragraph("项目验证使用本地样例。","Meta");
    const document='<w:document xmlns:w="'+word+'" xmlns:r="'+relations+'" xmlns:wp="'+
      namespaceDrawing+'wordprocessingDrawing" xmlns:a="'+namespaceDrawing+'main" xmlns:pic="'+namespaceDrawing+
      'picture"><w:body>'+content+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'+
      '<w:pgMar w:top="930" w:right="1090" w:bottom="930" w:left="1090" w:header="510" w:footer="510" w:gutter="0"/>'+
      '</w:sectPr></w:body></w:document>';
    const typeName="http://schemas.openxmlformats.org/package/2006/content-types";
    const types='<Types xmlns="'+typeName+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
      '<Default Extension="xml" ContentType="application/xml"/>'+
      (image ? '<Default Extension="jpg" ContentType="image/jpeg"/>' : '')+
      '<Override PartName="/word/document.xml" ContentType="'+docType+'"/>'+
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
    const documentRelations='<Relationships xmlns="'+packageRels+'"><Relationship Id="rIdStyles" Type="'+relations+
      '/styles" Target="styles.xml"/>'+
      (image ? '<Relationship Id="rIdPhoto" Type="'+relations+'/image" Target="media/photo.jpg"/>' : '')+
      model.projects.map((project,index)=>'<Relationship Id="rIdWork'+(index+1)+'" Type="'+
        relations+'/hyperlink" Target="'+xml(project.repo)+'" TargetMode="External"/>').join("")+'</Relationships>';
    const files=[
      ["[Content_Types].xml",types],
      ["_rels/.rels",'<Relationships xmlns="'+packageRels+'"><Relationship Id="rId1" Type="'+relations+
        '/officeDocument" Target="word/document.xml"/></Relationships>'],
      ["word/document.xml",document],["word/styles.xml",styles],["word/_rels/document.xml.rels",documentRelations]
    ];
    if (image) files.push(["word/media/photo.jpg",photo]);
    return files;
  }

  const crcTable=Uint32Array.from({length:256},(_,index)=>{
    let value=index;
    for (let bit=0;bit<8;bit++) value=value&1 ? 0xedb88320^(value>>>1) : value>>>1;
    return value>>>0;
  });

  function crc32(bytes) {
    let sum=0xffffffff;
    for (const char of bytes) sum=crcTable[(sum^char)&255]^(sum>>>8);
    return (sum^0xffffffff)>>>0;
  }

  function headers(length) {
    const bytes=new Uint8Array(length);
    const view=new DataView(bytes.buffer);
    return {
      bytes,
      short:(offset,value)=>view.setUint16(offset,value,true),
      int:(offset,value)=>view.setUint32(offset,value,true)
    };
  }

  function zip(files) {
    const chunks=[], table=[];
    let localSize=0, tableSize=0;
    for (const [key,data] of files) {
      const name=utf8.encode(key);
      const bytes=typeof data==="string" ? utf8.encode(data) : data;
      const crc=crc32(bytes);
      const local=headers(30);
      local.int(0,0x04034b50); local.short(4,20); local.short(6,0x800);
      local.short(12,33); local.int(14,crc); local.int(18,bytes.length); local.int(22,bytes.length);
      local.short(26,name.length);
      const entry=headers(46);
      entry.int(0,0x02014b50); entry.short(4,20); entry.short(6,20); entry.short(8,0x800);
      entry.short(14,33); entry.int(16,crc); entry.int(20,bytes.length); entry.int(24,bytes.length);
      entry.short(28,name.length); entry.int(42,localSize);
      chunks.push(local.bytes,name,bytes);
      table.push(entry.bytes,name);
      localSize+=30+name.length+bytes.length;
      tableSize+=46+name.length;
    }
    const end=headers(22);
    end.int(0,0x06054b50); end.short(8,files.length); end.short(10,files.length);
    end.int(12,tableSize); end.int(16,localSize);
    const all=new Uint8Array(localSize+tableSize+22);
    let pos=0;
    for (const part of [...chunks,...table,end.bytes]) {
      all.set(part,pos);
      pos+=part.length;
    }
    return all;
  }

  const methods={write:(model,photo)=>zip(packageFiles(model,photo)),crc32};
  if (typeof module === "object" && module.exports) module.exports=methods;
  else root.ResumeWord=methods;
})(globalThis);
