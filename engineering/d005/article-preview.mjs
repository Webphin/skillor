// Development-only, offline editorial preview. No database writes or remote assets.
import {readFileSync,writeFileSync} from 'node:fs'
import {validate} from './publish.mjs'
import {referenceBlocks,inlineTokens} from '../../shared/site/reference-markdown.ts'
import {validateArticleEditorialMarkdown} from '../../shared/site/article-editorial.ts'
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const inline=s=>inlineTokens(s).map(t=>{
 const value=escape(t.text)
 if(t.kind==='strong')return '<strong>'+value+'</strong>'
 if(t.kind==='emphasis')return '<em>'+value+'</em>'
 if(t.kind==='code')return '<code>'+value+'</code>'
 if(t.kind==='link')return '<a href="'+escape(t.url)+'" rel="noopener noreferrer">'+value+'</a>'
 if(t.kind==='equation')return '<code>'+value+'</code>'
 return value
}).join('')
export function renderArticlePreview(record){
 if(record?.type!=='article')throw Error('Article preview requires an article')
 const warnings=validateArticleEditorialMarkdown(record.markdown)
 const blocks=referenceBlocks(record.markdown)
 let heading=0
 const body=blocks.map(b=>{
  if(b.kind==='heading'){const id='section-'+(++heading);return '<h'+b.level+' id="'+id+'">'+escape(b.text)+'</h'+b.level+'>'}
  if(b.kind==='paragraph')return '<p>'+inline(b.text)+'</p>'
  if(b.kind==='callout')return '<blockquote>'+inline(b.text)+'</blockquote>'
  if(b.kind==='equation')return '<pre><code>'+escape(b.text)+'</code></pre>'
  if(b.kind==='code')return '<figure><figcaption>'+escape(b.language||'Code example')+'</figcaption><pre><code>'+escape(b.text)+'</code></pre></figure>'
  if(b.kind==='image')return '<figure><img loading="lazy" alt="'+escape(b.alt)+'" src="'+escape(b.src)+'">'+(b.caption?'<figcaption>'+escape(b.caption)+'</figcaption>':'')+'</figure>'
  if(b.kind==='list')return '<'+(b.ordered?'ol':'ul')+'>'+b.items.map(x=>'<li>'+inline(x)+'</li>').join('')+'</'+(b.ordered?'ol':'ul')+'>'
  if(b.kind==='table')return '<div class="table-scroll"><table><thead><tr>'+b.headers.map(x=>'<th scope="col">'+inline(x)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.map(row=>'<tr>'+row.map(x=>'<td>'+inline(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
  return ''
 }).join('\n')
 const notice=warnings.length?'<aside role="alert"><h2>Editorial issues</h2><ul>'+warnings.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ul></aside>':'<p role="status">No Markdown editorial errors detected.</p>'
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src https: data:; base-uri \'none\'; form-action \'none\'"><title>'+escape(record.title)+' — development preview</title><style>body{font:17px/1.7 system-ui,sans-serif;max-width:760px;margin:3rem auto;padding:0 1.25rem;color:#202936}h1,h2,h3{line-height:1.2}h1{font-size:2.5rem}h2{margin-top:2.5rem}a{color:#174d8c}img{max-width:100%;height:auto}figure{margin:2rem 0}figcaption,small{color:#586574}blockquote{border-left:3px solid #66788e;padding-left:1rem}pre{padding:1rem;overflow:auto;background:#edf1f5}.table-scroll{overflow:auto}table{border-collapse:collapse}td,th{padding:.5rem;border:1px solid #9ca6b1}aside{border:1px solid #9ca6b1;padding:1rem}</style></head><body><small>Unpublished development-only preview · '+escape(record.publication)+'</small><h1>'+escape(record.title)+'</h1><p>'+escape(record.summary)+'</p><p><small>'+record.classification.map(escape).join(' · ')+'</small></p>'+notice+'<main>'+body+'</main></body></html>'
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const [,file,id,out]=process.argv.slice(2)
 if(!file||!id||!out||!out.endsWith('.html'))throw Error('Usage: node engineering/d005/article-preview.mjs -- <package.json> <article-public-id> <output.html>')
 const pkg=validate(JSON.parse(readFileSync(file,'utf8')))
 const article=pkg.articles.find(r=>r.publicId===id)
 if(!article)throw Error('Unknown article')
 writeFileSync(out,renderArticlePreview(article),'utf8')
 console.log('Created offline editorial preview: '+out)
}
