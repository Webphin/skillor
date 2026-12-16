export type ReferenceBlock =
 | {kind:'heading';text:string;id:string}
 | {kind:'paragraph';text:string}
 | {kind:'list';items:string[];ordered?:boolean}
 | {kind:'code';text:string;language:string}
 | {kind:'callout';text:string}
 | {kind:'equation';text:string}
 | {kind:'table';headers:string[];rows:string[][]}
// D004 development package dialect: headings, paragraphs, unordered lists,
// and pipe tables. HTML and component syntax remain inert text.
export function referenceBlocks(source:string):ReferenceBlock[]{
 const lines=source.slice(0,200000).replace(/\r\n?/g,'\n').split('\n')
 const blocks:ReferenceBlock[]=[];let i=0
 const cells=(v:string)=>v.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim())
 while(i<lines.length){
  const line=lines[i]!.trim();if(!line){i++;continue}
  if(line.startsWith('```')){const language=line.slice(3).trim();const body:string[]=[];i++;while(i<lines.length&&!lines[i]!.trim().startsWith('```'))body.push(lines[i++]!);if(i<lines.length)i++;blocks.push({kind:'code',text:body.join('\n'),language});continue}
  if(line.startsWith('> ')){const body:string[]=[];while(i<lines.length&&lines[i]!.trim().startsWith('> '))body.push(lines[i++]!.trim().slice(2));blocks.push({kind:'callout',text:body.join(' ')});continue}
  if(line.startsWith('$$')&&line.endsWith('$$')&&line.length>4){blocks.push({kind:'equation',text:line.slice(2,-2)});i++;continue}
  if(/^#{1,3}\s+/.test(line)){blocks.push({kind:'heading',text:line.replace(/^#{1,3}\s+/,''),id:'reference-section-'+(blocks.length+1)});i++;continue}
  if(line.startsWith('|')&&lines[i+1]?.trim().startsWith('|')&&cells(lines[i+1]!).every(s=>/^:?-{3,}:?$/.test(s))){
   const headers=cells(line);const rows:string[][]=[];i+=2
   while(i<lines.length&&lines[i]!.trim().startsWith('|')){const row=cells(lines[i++]!);if(row.length===headers.length)rows.push(row)}
   blocks.push({kind:'table',headers,rows});continue
  }
  if(/^\d+\.\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^\d+\.\s+/.test(lines[i]!.trim()))items.push(lines[i++]!.trim().replace(/^\d+\.\s+/,''));blocks.push({kind:'list',ordered:true,items});continue}
  if(/^[-*]\s+/.test(line)){const items:string[]=[];while(i<lines.length&&/^[-*]\s+/.test(lines[i]!.trim()))items.push(lines[i++]!.trim().replace(/^[-*]\s+/,''));blocks.push({kind:'list',items});continue}
  const paragraph=[line];i++
  while(i<lines.length&&lines[i]!.trim()&&!/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\||```|> |\$\$)/.test(lines[i]!.trim()))paragraph.push(lines[i++]!.trim())
  blocks.push({kind:'paragraph',text:paragraph.join(' ')})
 }
 return blocks
}

export type InlineToken={kind:'text'|'strong'|'emphasis'|'code'|'link'|'equation';text:string;url?:string}
export function inlineTokens(text:string):InlineToken[]{
 const tokens:InlineToken[]=[];let at=0
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)|\$([^$\n]+)\$/g
 for(const m of text.matchAll(pattern)){const index=m.index??0;if(index>at)tokens.push({kind:'text',text:text.slice(at,index)});if(m[1])tokens.push({kind:'strong',text:m[1]});else if(m[2])tokens.push({kind:'emphasis',text:m[2]});else if(m[3])tokens.push({kind:'code',text:m[3]});else if(m[4]&&m[5]){const url=m[5];if(/^https:\/\/[^\s]+$/.test(url)||/^\/(?!\/)[a-zA-Z0-9/._?=&%#-]+$/.test(url))tokens.push({kind:'link',text:m[4],url});else tokens.push({kind:'text',text:m[4]})}else if(m[6])tokens.push({kind:'equation',text:m[6]});at=index+m[0].length}
 if(at<text.length)tokens.push({kind:'text',text:text.slice(at)});return tokens
}
