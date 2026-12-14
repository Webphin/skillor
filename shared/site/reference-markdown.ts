export type ReferenceBlock =
 | {kind:'heading';text:string;id:string;level:number}
 | {kind:'paragraph';text:string}
 | {kind:'list'|'ordered';items:string[]}
 | {kind:'table';headers:string[];rows:string[][]}
 | {kind:'code';text:string;language:string}
 | {kind:'callout'|'math';text:string}
 | {kind:'image';key:string;alt:string}
export type InlineToken={kind:'text'|'strong'|'emphasis'|'code';text:string}|{kind:'link';text:string;href:string}
export function safeMarkdownLink(raw:string){
 if(/[\u0000-\u0020\u007f\\]/.test(raw)||raw.length>1500)return null
 if(raw.startsWith('/')&&!raw.startsWith('//')&&!/%(?:2f|5c|00|0a|0d)/i.test(raw))return raw
 if(/^#[a-zA-Z0-9_-]+$/.test(raw))return raw
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
export function inlineTokens(text:string):InlineToken[]{
 const tokens:InlineToken[]=[];let at=0
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)/g
 for(const match of text.matchAll(pattern)){const i=match.index!;if(i>at)tokens.push({kind:'text',text:text.slice(at,i)})
  if(match[1])tokens.push({kind:'strong',text:match[1]})
  else if(match[2])tokens.push({kind:'emphasis',text:match[2]})
  else if(match[3])tokens.push({kind:'code',text:match[3]})
  else {const href=safeMarkdownLink(match[5]!);tokens.push(href?{kind:'link',text:match[4]!,href}:{kind:'text',text:match[0]})}
  at=i+match[0].length
 }
 if(at<text.length)tokens.push({kind:'text',text:text.slice(at)})
 return tokens
}
// Conservative shared reference dialect. No raw HTML or executable components.
export function referenceBlocks(source:string):ReferenceBlock[]{
 const lines=source.slice(0,200000).replace(/\r\n?/g,'\n').split('\n')
 const blocks:ReferenceBlock[]=[];let i=0
 const cells=(v:string)=>v.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim())
 const boundary=(s:string)=>/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\||>|```|\$\$|!\[)/.test(s)
 while(i<lines.length){
  const line=lines[i]!.trim();if(!line){i++;continue}
  const heading=line.match(/^(#{1,3})\s+(.+)$/);if(heading){blocks.push({kind:'heading',text:heading[2]!,level:heading[1]!.length===3?3:2,id:'reference-section-'+(blocks.length+1)});i++;continue}
  const image=line.match(/^!\[([^\]\n]+)\]\(asset:([a-z0-9][a-z0-9-]{0,63})\)$/);if(image){blocks.push({kind:'image',alt:image[1]!,key:image[2]!});i++;continue}
  if(line.startsWith('```')){const language=line.slice(3).trim().slice(0,24);const code:string[]=[];i++;while(i<lines.length&&!lines[i]!.trim().startsWith('```'))code.push(lines[i++]!);if(i<lines.length)i++;blocks.push({kind:'code',language,text:code.join('\n')});continue}
  if(line==='$$'){const math:string[]=[];i++;while(i<lines.length&&lines[i]!.trim()!=='$$')math.push(lines[i++]!);if(i<lines.length)i++;blocks.push({kind:'math',text:math.join('\n')});continue}
  if(line.startsWith('>')){const quote:string[]=[];while(i<lines.length&&lines[i]!.trim().startsWith('>'))quote.push(lines[i++]!.trim().replace(/^>\s?/,''));blocks.push({kind:'callout',text:quote.join(' ')});continue}
  if(line.startsWith('|')&&lines[i+1]?.trim().startsWith('|')&&cells(lines[i+1]!).every(s=>/^:?-{3,}:?$/.test(s))){
   const headers=cells(line);const rows:string[][]=[];i+=2
   while(i<lines.length&&lines[i]!.trim().startsWith('|')){const row=cells(lines[i++]!);if(row.length===headers.length)rows.push(row)}
   blocks.push({kind:'table',headers,rows});continue
  }
  if(/^[-*]\s+/.test(line)||/^\d+\.\s+/.test(line)){const ordered=/^\d+\.\s+/.test(line),re=ordered?/^\d+\.\s+/:/^[-*]\s+/;const items:string[]=[];while(i<lines.length&&re.test(lines[i]!.trim()))items.push(lines[i++]!.trim().replace(re,''));blocks.push({kind:ordered?'ordered':'list',items});continue}
  const paragraph=[line];i++
  while(i<lines.length&&lines[i]!.trim()&&!boundary(lines[i]!.trim()))paragraph.push(lines[i++]!.trim())
  blocks.push({kind:'paragraph',text:paragraph.join(' ')})
 }
 return blocks
}
