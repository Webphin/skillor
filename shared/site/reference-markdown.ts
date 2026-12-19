import type { ReferenceBlock, InlineToken } from '../../types/markdown.ts'
// D004 development package dialect: headings, paragraphs, unordered lists,
// and pipe tables. HTML and component syntax remain inert text.
export function referenceBlocks(source:string):ReferenceBlock[]{
 const lines=source.slice(0,200000).replace(/\r\n?/g,'\n').split('\n')
 const blocks:ReferenceBlock[]=[];let i=0
 const at=(index:number)=>lines[index]??''
 const cells=(v:string)=>v.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim())
 while(i<lines.length){
  const line=at(i).trim();if(!line){i++;continue}
  const image=/^!\[([^\]\n]*)\]\(([^\s)]+)\)(?:\s+\*([^*\n]+)\*)?$/.exec(line)
  if(image){
   const src=image[2]??''
   const safeLocal=/^\/(?!\/)[a-zA-Z0-9/._?=&%#-]+$/.test(src)
   let safeExternal=false
   if(/^https:\/\//i.test(src)){try{const url=new URL(src);safeExternal=url.protocol==='https:'&&!!url.hostname&&!url.username&&!url.password}catch{safeExternal=false}}
   const safe=safeLocal||safeExternal
   if(safe)blocks.push({kind:'image',alt:image[1]??'',src,caption:image[3]})
   else blocks.push({kind:'paragraph',text:image[1]??''})
   i++;continue
  }
  const fence=/^(`{3,}|~{3,})(.*)$/.exec(line)
  if(fence){
   const marker=fence[1]??'```',language=(fence[2]??'').trim(),body:string[]=[]
   i++
   while(i<lines.length){
    const candidate=at(i).trim()
    if(candidate.length>=marker.length && candidate.split('').every(c=>c===marker[0]))break
    body.push(at(i++))
   }
   if(i<lines.length)i++
   blocks.push({kind:'code',text:body.join('\n'),language});continue
  }
  if(line.startsWith('> ')){const body:string[]=[];while(i<lines.length&&at(i).trim().startsWith('> '))body.push(at(i++).trim().slice(2));blocks.push({kind:'callout',text:body.join(' ')});continue}
  if(line.startsWith('$$')&&line.endsWith('$$')&&line.length>4){blocks.push({kind:'equation',text:line.slice(2,-2)});i++;continue}
  if(/^#{1,3}\s+/.test(line)){blocks.push({kind:'heading',text:line.replace(/^#{1,3}\s+/,''),id:'reference-section-'+(blocks.length+1),level:line.startsWith('###')?3:2});i++;continue}
  if(line.startsWith('|')&&lines[i+1]?.trim().startsWith('|')&&cells(at(i+1)).every(s=>/^:?-{3,}:?$/.test(s))){
   const headers=cells(line);const rows:string[][]=[];i+=2
   while(i<lines.length&&at(i).trim().startsWith('|')){const row=cells(at(i++));if(row.length===headers.length)rows.push(row)}
   blocks.push({kind:'table',headers,rows});continue
  }
  if(/^\d+\.\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^\d+\.\s+/.test(at(i).trim()))items.push(at(i++).trim().replace(/^\d+\.\s+/,''));blocks.push({kind:'list',ordered:true,items});continue}
  if(/^[-*]\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^[-*]\s+/.test(at(i).trim()))items.push(at(i++).trim().replace(/^[-*]\s+/,''));blocks.push({kind:'list',items});continue}
  const paragraph=[line];i++
  while(i<lines.length&&at(i).trim()&&!/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\||`{3,}|~{3,}|!\[|> |\$\$)/.test(at(i).trim()))paragraph.push(at(i++).trim())
  blocks.push({kind:'paragraph',text:paragraph.join(' ')})
 }
 return blocks
}

export function inlineTokens(text:string):InlineToken[]{
 const tokens:InlineToken[]=[];let at=0
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)|\$([^$\n]+)\$/g
 for(const m of text.matchAll(pattern)){const index=m.index??0;if(index>at)tokens.push({kind:'text',text:text.slice(at,index)});if(m[1])tokens.push({kind:'strong',text:m[1]});else if(m[2])tokens.push({kind:'emphasis',text:m[2]});else if(m[3])tokens.push({kind:'code',text:m[3]});else if(m[4]&&m[5]){const url=m[5];if(/^https:\/\/[^\s]+$/.test(url)||/^\/(?!\/)[a-zA-Z0-9/._?=&%#-]+$/.test(url))tokens.push({kind:'link',text:m[4],url});else tokens.push({kind:'text',text:m[4]})}else if(m[6])tokens.push({kind:'equation',text:m[6]});at=index+m[0].length}
 if(at<text.length)tokens.push({kind:'text',text:text.slice(at)});return tokens
}
).test(candidate))break
    body.push(at(i++))
   }
   if(i<lines.length)i++
   blocks.push({kind:'code',text:body.join('\n'),language});continue
  }
  if(line.startsWith('> ')){const body:string[]=[];while(i<lines.length&&at(i).trim().startsWith('> '))body.push(at(i++).trim().slice(2));blocks.push({kind:'callout',text:body.join(' ')});continue}
  if(line.startsWith('$$')&&line.endsWith('$$')&&line.length>4){blocks.push({kind:'equation',text:line.slice(2,-2)});i++;continue}
  if(/^#{1,3}\s+/.test(line)){blocks.push({kind:'heading',text:line.replace(/^#{1,3}\s+/,''),id:'reference-section-'+(blocks.length+1),level:line.startsWith('###')?3:2});i++;continue}
  if(line.startsWith('|')&&lines[i+1]?.trim().startsWith('|')&&cells(at(i+1)).every(s=>/^:?-{3,}:?$/.test(s))){
   const headers=cells(line);const rows:string[][]=[];i+=2
   while(i<lines.length&&at(i).trim().startsWith('|')){const row=cells(at(i++));if(row.length===headers.length)rows.push(row)}
   blocks.push({kind:'table',headers,rows});continue
  }
  if(/^\d+\.\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^\d+\.\s+/.test(at(i).trim()))items.push(at(i++).trim().replace(/^\d+\.\s+/,''));blocks.push({kind:'list',ordered:true,items});continue}
  if(/^[-*]\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^[-*]\s+/.test(at(i).trim()))items.push(at(i++).trim().replace(/^[-*]\s+/,''));blocks.push({kind:'list',items});continue}
  const paragraph=[line];i++
  while(i<lines.length&&at(i).trim()&&!/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\||```|> |\$\$)/.test(at(i).trim()))paragraph.push(at(i++).trim())
  blocks.push({kind:'paragraph',text:paragraph.join(' ')})
 }
 return blocks
}

export function inlineTokens(text:string):InlineToken[]{
 const tokens:InlineToken[]=[];let at=0
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)|\$([^$\n]+)\$/g
 for(const m of text.matchAll(pattern)){const index=m.index??0;if(index>at)tokens.push({kind:'text',text:text.slice(at,index)});if(m[1])tokens.push({kind:'strong',text:m[1]});else if(m[2])tokens.push({kind:'emphasis',text:m[2]});else if(m[3])tokens.push({kind:'code',text:m[3]});else if(m[4]&&m[5]){const url=m[5];if(/^https:\/\/[^\s]+$/.test(url)||/^\/(?!\/)[a-zA-Z0-9/._?=&%#-]+$/.test(url))tokens.push({kind:'link',text:m[4],url});else tokens.push({kind:'text',text:m[4]})}else if(m[6])tokens.push({kind:'equation',text:m[6]});at=index+m[0].length}
 if(at<text.length)tokens.push({kind:'text',text:text.slice(at)});return tokens
}
